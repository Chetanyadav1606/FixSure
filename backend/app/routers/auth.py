from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import desc, select, update
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.email_service import (
    EmailDeliveryError,
    send_email_change_otp_email,
    send_password_changed_email,
    send_password_reset_otp_email,
    send_signup_otp_email,
    send_welcome_email,
)
from app.models import AdminNotification, EmailChallenge, OtpChallenge, User
from app.schemas import (
    ChangePasswordIn,
    EmailChangeRequestIn,
    EmailChangeVerifyIn,
    EmailLoginIn,
    EmailOtpResendIn,
    EmailOtpVerifyIn,
    ForgotPasswordIn,
    OtpRequestIn,
    OtpVerifyIn,
    PendingEmailChangeIn,
    ProfileUpdateIn,
    RegisterIn,
    ResetPasswordIn,
    UserOut,
)
from app.security import (
    SESSION_COOKIE_NAME,
    create_access_token,
    generate_otp_code,
    get_current_user,
    get_current_user_optional,
    hash_otp,
    hash_password,
    normalize_email,
    normalize_phone,
    utcnow,
    validate_password_strength,
    verify_otp_hash,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

EMAIL_OTP_TTL_SECONDS = 300  # 5 minutes


def _set_session_cookie(response: Response, token: str, remember_me: bool = True) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=(30 * 24 * 3600) if remember_me else None,
    )


def _issue_email_otp(email: str, purpose: str, db: Session) -> str:
    now = utcnow()
    latest = db.scalar(
        select(EmailChallenge)
        .where(EmailChallenge.email == email, EmailChallenge.purpose == purpose)
        .order_by(desc(EmailChallenge.created_at))
        .limit(1)
    )
    if latest and (now - latest.created_at).total_seconds() < settings.otp_rate_limit_seconds:
        wait_secs = int(settings.otp_rate_limit_seconds - (now - latest.created_at).total_seconds())
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {max(wait_secs, 1)} seconds before requesting another verification code.",
        )

    # Invalidate all previous unconsumed OTPs for this email & purpose
    db.execute(
        update(EmailChallenge)
        .where(
            EmailChallenge.email == email,
            EmailChallenge.purpose == purpose,
            EmailChallenge.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )

    otp_code = generate_otp_code()
    challenge = EmailChallenge(
        email=email,
        purpose=purpose,
        otp_hash=hash_otp(f"{purpose}:{email}", otp_code),
        expires_at=now + timedelta(seconds=EMAIL_OTP_TTL_SECONDS),
    )
    db.add(challenge)
    db.flush()
    return otp_code


def _verify_email_otp(email: str, purpose: str, otp_code: str, db: Session) -> EmailChallenge:
    now = utcnow()
    challenge = db.scalar(
        select(EmailChallenge)
        .where(
            EmailChallenge.email == email,
            EmailChallenge.purpose == purpose,
            EmailChallenge.consumed_at.is_(None),
        )
        .order_by(desc(EmailChallenge.created_at))
        .limit(1)
    )
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active verification code found. Please request a new code.",
        )
    if challenge.expires_at < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code has expired. Please request a new one.",
        )
    if challenge.attempts >= settings.otp_max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum verification attempts exceeded. Please request a new code.",
        )

    challenge.attempts += 1
    if not verify_otp_hash(f"{purpose}:{email}", otp_code.strip(), challenge.otp_hash):
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification code.")

    challenge.consumed_at = now
    return challenge


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterIn, db: Session = Depends(get_db)):
    clean_name = payload.name.strip()
    if len(clean_name) < 2:
        raise HTTPException(status_code=422, detail="Please enter your full name.")
    if not payload.accept_terms:
        raise HTTPException(status_code=422, detail="Please accept the Terms & Conditions and Privacy Policy.")
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=422, detail="Passwords do not match.")

    validate_password_strength(payload.password)
    email = normalize_email(payload.email)
    phone = normalize_phone(payload.phone)
    now = utcnow()

    existing_email_user = db.scalar(select(User).where(User.email == email))
    if existing_email_user and existing_email_user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists. Please sign in.",
        )

    existing_phone_user = db.scalar(select(User).where(User.phone == phone))
    if existing_phone_user and (
        not existing_email_user or existing_phone_user.id != existing_email_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This mobile number is already registered with another FixSure account.",
        )

    if existing_email_user and not existing_email_user.email_verified:
        user = existing_email_user
        user.name = clean_name
        user.phone = phone
        user.password_hash = hash_password(payload.password)
        user.terms_accepted_at = now
    else:
        user = User(
            name=clean_name,
            email=email,
            phone=phone,
            password_hash=hash_password(payload.password),
            email_verified=False,
            role="customer",
            is_active=True,
            terms_accepted_at=now,
        )
        db.add(user)
        db.flush()

    otp_code = _issue_email_otp(email, "signup_verify", db)
    try:
        send_signup_otp_email(email, clean_name, otp_code)
    except EmailDeliveryError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    db.add(
        AdminNotification(
            category="customer_signup",
            title=f"New Customer Registration: {clean_name}",
            message=f"{clean_name} ({email}) registered.",
            entity_type="user",
            entity_id=str(user.id),
        )
    )
    db.commit()
    return {
        "message": "Verification code sent to your email address.",
        "email": email,
        "expires_in_seconds": EMAIL_OTP_TTL_SECONDS,
    }


@router.post("/email/verify")
def verify_signup_email(payload: EmailOtpVerifyIn, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    _verify_email_otp(email, "signup_verify", payload.otp, db)

    user = db.scalar(select(User).where(User.email == email))
    if not user:
        raise HTTPException(status_code=400, detail="Account not found for verification.")

    now = utcnow()
    user.email_verified = True
    user.email_verified_at = now
    db.commit()

    send_welcome_email(email, user.name or "Customer")
    return {
        "message": "Email verified successfully. You can now sign in.",
        "email": email,
    }


@router.post("/email/resend")
def resend_email_otp(payload: EmailOtpResendIn, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email))

    should_send = False
    if payload.purpose == "signup_verify" and user and not user.email_verified:
        should_send = True
    elif payload.purpose == "password_reset" and user and user.email_verified:
        should_send = True

    if should_send and user:
        otp_code = _issue_email_otp(email, payload.purpose, db)
        try:
            if payload.purpose == "signup_verify":
                send_signup_otp_email(email, user.name or "Customer", otp_code)
            else:
                send_password_reset_otp_email(email, user.name or "Customer", otp_code)
        except EmailDeliveryError as exc:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
        db.commit()

    return {
        "message": "If an eligible account exists for this email, a new verification code has been sent.",
        "expires_in_seconds": EMAIL_OTP_TTL_SECONDS,
    }


@router.post("/email/change-pending")
def change_pending_signup_email(payload: PendingEmailChangeIn, db: Session = Depends(get_db)):
    current_email = normalize_email(payload.current_email)
    new_email = normalize_email(payload.new_email)
    if current_email == new_email:
        raise HTTPException(status_code=400, detail="Please enter a different email address.")

    user = db.scalar(select(User).where(User.email == current_email, User.email_verified.is_(False)))
    if not user:
        raise HTTPException(status_code=400, detail="No pending unverified registration found for this email.")

    conflict = db.scalar(select(User).where(User.email == new_email))
    if conflict:
        raise HTTPException(status_code=409, detail="This email address is already associated with an account.")

    now = utcnow()
    db.execute(
        update(EmailChallenge)
        .where(EmailChallenge.email == current_email, EmailChallenge.consumed_at.is_(None))
        .values(consumed_at=now)
    )
    user.email = new_email
    otp_code = _issue_email_otp(new_email, "signup_verify", db)
    try:
        send_signup_otp_email(new_email, user.name or "Customer", otp_code)
    except EmailDeliveryError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    db.commit()
    return {
        "message": "Verification code sent to your updated email address.",
        "email": new_email,
        "expires_in_seconds": EMAIL_OTP_TTL_SECONDS,
    }


@router.post("/login")
def login_with_email(payload: EmailLoginIn, response: Response, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    now = utcnow()
    user = db.scalar(select(User).where(User.email == email))

    if not user or not user.password_hash:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if user.locked_until and user.locked_until > now:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please try again later.",
        )

    if not verify_password(payload.password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= settings.login_max_attempts:
            user.locked_until = now + timedelta(seconds=settings.login_lockout_seconds)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before signing in.",
        )

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is inactive.")

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    ttl_hours = (30 * 24) if payload.remember_me else 24
    token = create_access_token(
        user.id,
        user.role,
        user.phone,
        session_version=user.session_version,
        ttl_hours=ttl_hours,
    )
    _set_session_cookie(response, token, remember_me=payload.remember_me)
    return {
        "user": UserOut.model_validate(user),
        "access_token": token,
    }


@router.post("/password/forgot")
def forgot_password(payload: ForgotPasswordIn, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email, User.email_verified.is_(True)))

    if user:
        otp_code = _issue_email_otp(email, "password_reset", db)
        try:
            send_password_reset_otp_email(email, user.name or "Customer", otp_code)
        except EmailDeliveryError as exc:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
        db.commit()

    return {
        "message": "If an account exists for this email, a password reset code has been sent.",
        "expires_in_seconds": EMAIL_OTP_TTL_SECONDS,
    }


@router.post("/password/reset")
def reset_password(payload: ResetPasswordIn, response: Response, db: Session = Depends(get_db)):
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=422, detail="Passwords do not match.")
    validate_password_strength(payload.new_password)

    email = normalize_email(payload.email)
    _verify_email_otp(email, "password_reset", payload.otp, db)

    user = db.scalar(select(User).where(User.email == email, User.email_verified.is_(True)))
    if not user:
        raise HTTPException(status_code=400, detail="Invalid password reset request.")

    user.password_hash = hash_password(payload.new_password)
    user.session_version += 1
    user.failed_login_attempts = 0
    user.locked_until = None
    db.commit()

    response.delete_cookie(SESSION_COOKIE_NAME)
    send_password_changed_email(email, user.name or "Customer")
    return {"message": "Password reset successfully. Please sign in with your new password."}


@router.post("/password/change")
def change_password(
    payload: ChangePasswordIn,
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user.password_hash or not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=422, detail="New passwords do not match.")
    validate_password_strength(payload.new_password)

    user.password_hash = hash_password(payload.new_password)
    user.session_version += 1
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role, user.phone, session_version=user.session_version)
    _set_session_cookie(response, token, remember_me=True)
    if user.email:
        send_password_changed_email(user.email, user.name or "Customer")
    return {"message": "Password updated successfully.", "access_token": token}


@router.post("/email/request-change")
def request_email_change(
    payload: EmailChangeRequestIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_email = normalize_email(payload.new_email)
    if user.email == new_email:
        raise HTTPException(status_code=400, detail="This is already your registered email address.")
    conflict = db.scalar(select(User).where(User.email == new_email, User.id != user.id))
    if conflict:
        raise HTTPException(status_code=409, detail="This email address is already linked to another FixSure account.")

    otp_code = _issue_email_otp(new_email, "email_change", db)
    try:
        send_email_change_otp_email(new_email, user.name or "Customer", otp_code)
    except EmailDeliveryError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    db.commit()
    return {"message": "Verification code sent to your new email address.", "email": new_email}


@router.post("/email/verify-change")
def verify_email_change(
    payload: EmailChangeVerifyIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_email = normalize_email(payload.new_email)
    conflict = db.scalar(select(User).where(User.email == new_email, User.id != user.id))
    if conflict:
        raise HTTPException(status_code=409, detail="This email address is already linked to another FixSure account.")

    _verify_email_otp(new_email, "email_change", payload.otp, db)
    user.email = new_email
    user.email_verified = True
    user.email_verified_at = utcnow()
    db.commit()
    db.refresh(user)
    return {"user": UserOut.model_validate(user)}


@router.post("/logout")
def logout(
    response: Response,
    user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    if user:
        user.session_version += 1
        db.commit()
    response.delete_cookie(SESSION_COOKIE_NAME)
    return {"message": "Logged out."}


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(payload: ProfileUpdateIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.name is not None:
        clean = payload.name.strip()
        if len(clean) < 2:
            raise HTTPException(status_code=422, detail="Full name must be at least 2 characters.")
        user.name = clean
    if payload.phone is not None:
        new_phone = normalize_phone(payload.phone)
        conflict = db.scalar(select(User).where(User.phone == new_phone, User.id != user.id))
        if conflict:
            raise HTTPException(status_code=409, detail="This mobile number is already linked to another FixSure account.")
        user.phone = new_phone
    if payload.accept_terms and not user.terms_accepted_at:
        user.terms_accepted_at = utcnow()
    db.commit()
    db.refresh(user)
    return user


# Internal / Dev-only staff & test helper (not used by customer UI)
@router.post("/otp/request")
def request_otp(payload: OtpRequestIn, db: Session = Depends(get_db)):
    if settings.is_production:
        raise HTTPException(status_code=404, detail="Not found.")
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
    db.add(
        OtpChallenge(
            phone=phone,
            otp_hash=hash_otp(phone, otp_code),
            expires_at=now + timedelta(seconds=settings.otp_ttl_seconds),
        )
    )
    db.commit()
    res = {"message": "OTP sent.", "phone": phone, "expires_in_seconds": settings.otp_ttl_seconds}
    if settings.allow_dev_otp:
        res["dev_otp"] = otp_code
    return res


@router.post("/otp/verify")
def verify_otp(payload: OtpVerifyIn, response: Response, db: Session = Depends(get_db)):
    if settings.is_production:
        raise HTTPException(status_code=404, detail="Not found.")
    phone = normalize_phone(payload.phone)
    now = utcnow()
    challenge = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.phone == phone, OtpChallenge.consumed_at.is_(None))
        .order_by(desc(OtpChallenge.created_at))
        .limit(1)
    )
    if not challenge or challenge.expires_at < now or not verify_otp_hash(phone, payload.otp.strip(), challenge.otp_hash):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")
    challenge.consumed_at = now

    user = db.scalar(select(User).where(User.phone == phone))
    if not user:
        user = User(phone=phone, role="customer", is_active=True, email_verified=True)
        db.add(user)
    user.last_login_at = now
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role, user.phone, session_version=user.session_version)
    _set_session_cookie(response, token)
    return {"user": UserOut.model_validate(user), "access_token": token}
