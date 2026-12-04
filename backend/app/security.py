import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from fastapi import Cookie, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db

SESSION_COOKIE_NAME = "fixsure_session"


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def normalize_phone(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid 10-digit Indian mobile number.",
        )
    return f"+91{digits}"


def generate_otp_code() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(phone: str, otp_code: str) -> str:
    payload = f"{phone}:{otp_code}:{settings.otp_pepper}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def verify_otp_hash(phone: str, otp_code: str, expected_hash: str) -> bool:
    candidate = hash_otp(phone, otp_code)
    return hmac.compare_digest(candidate, expected_hash)


def create_access_token(user_id: int, role: str, phone: str) -> str:
    now = utcnow()
    payload = {
        "sub": str(user_id),
        "role": role,
        "phone": phone,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=settings.session_ttl_hours)).timestamp()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session.",
        ) from exc


def extract_token(
    authorization: Optional[str] = Header(default=None),
    fixsure_session: Optional[str] = Cookie(default=None),
) -> Optional[str]:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    if fixsure_session:
        return fixsure_session
    return None


def get_current_user_optional(
    token: Optional[str] = Depends(extract_token),
    db: Session = Depends(get_db),
):
    from app.models import User

    if not token:
        return None
    payload = decode_access_token(token)
    user_id = int(payload["sub"])
    user = db.get(User, user_id)
    if not user or not user.is_active:
        return None
    return user


def get_current_user(
    token: Optional[str] = Depends(extract_token),
    db: Session = Depends(get_db),
):
    from app.models import User

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    payload = decode_access_token(token)
    user_id = int(payload["sub"])
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive or missing.",
        )
    return user


def require_roles(*allowed_roles: str):
    def _dependency(user=Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return user

    return _dependency
