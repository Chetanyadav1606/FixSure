from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import OtpChallenge, User
from app.schemas import OtpRequestIn, OtpVerifyIn, ProfileUpdateIn, UserOut
from app.security import (
    SESSION_COOKIE_NAME,
    create_access_token,
    generate_otp_code,
    get_current_user,
    hash_otp,
    normalize_phone,
    utcnow,
    verify_otp_hash,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/otp/request")
def request_otp(payload: OtpRequestIn, db: Session = Depends(get_db)):
    phone = normalize_phone(payload.phone)
    now = utcnow()

    latest = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.phone == phone)
        .order_by(desc(OtpChallenge.created_at))
        .limit(1)
    )
    if latest and (now - latest.created_at).total_seconds() < settings.otp_rate_limit_seconds:
        wait_secs = int(settings.otp_rate_limit_seconds - (now - latest.created_at).total_seconds())
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {max(wait_secs, 1)} seconds before requesting another OTP.",
        )

    otp_code = generate_otp_code()
    challenge = OtpChallenge(
        phone=phone,
        otp_hash=hash_otp(phone, otp_code),
        expires_at=now + timedelta(seconds=settings.otp_ttl_seconds),
    )
    db.add(challenge)
    db.commit()

    response_data = {
        "message": "OTP sent successfully.",
        "phone": phone,
        "expires_in_seconds": settings.otp_ttl_seconds,
    }
    if settings.allow_dev_otp:
        response_data["dev_otp"] = otp_code
    return response_data


@router.post("/otp/verify")
def verify_otp(payload: OtpVerifyIn, response: Response, db: Session = Depends(get_db)):
    phone = normalize_phone(payload.phone)
    now = utcnow()

    challenge = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.phone == phone, OtpChallenge.consumed_at.is_(None))
        .order_by(desc(OtpChallenge.created_at))
        .limit(1)
    )
    if not challenge:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active OTP found. Please request a new OTP.")
    if challenge.expires_at < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP has expired. Please request a new one.")
    if challenge.attempts >= settings.otp_max_attempts:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Maximum OTP attempts exceeded. Request a new OTP.")

    challenge.attempts += 1
    if not verify_otp_hash(phone, payload.otp.strip(), challenge.otp_hash):
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP code.")

    challenge.consumed_at = now
    user = db.scalar(select(User).where(User.phone == phone))
    if not user:
        user = User(phone=phone, name=payload.name, role="customer", is_active=True)
        db.add(user)
        db.flush()
    elif payload.name and not user.name:
        user.name = payload.name

    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role, user.phone)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=settings.session_ttl_hours * 3600,
    )
    return {
        "user": UserOut.model_validate(user),
        "access_token": token,
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE_NAME)
    return {"message": "Logged out."}


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(payload: ProfileUpdateIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.name is not None:
        user.name = payload.name.strip() or user.name
    if payload.email is not None:
        user.email = payload.email.strip() or None
    db.commit()
    db.refresh(user)
    return user
