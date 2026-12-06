import base64
import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db

SESSION_COOKIE_NAME = "fixsure_session"
CSRF_COOKIE_NAME = "fixsure_csrf"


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


_EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")


def normalize_email(email: str) -> str:
    clean = email.strip().lower()
    if not clean or len(clean) > 180 or not _EMAIL_RE.match(clean):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid email address.",
        )
    return clean


def validate_password_strength(password: str) -> None:
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password must be at least 8 characters long.",
        )
    if not any(c.isupper() for c in password) or not any(c.islower() for c in password) or not any(c.isdigit() for c in password):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password must include at least one uppercase letter, one lowercase letter, and one number.",
        )


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    n, r, p = 16384, 8, 1
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=n, r=r, p=p, dklen=32)
    return f"scrypt${n}${r}${p}${base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash or not stored_hash.startswith("scrypt$"):
        return False
    try:
        _, n_s, r_s, p_s, salt_b64, hash_b64 = stored_hash.split("$", 5)
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(hash_b64)
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=len(expected),
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def generate_otp_code() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(phone: str, otp_code: str) -> str:
    payload = f"{phone}:{otp_code}:{settings.otp_pepper}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def verify_otp_hash(phone: str, otp_code: str, expected_hash: str) -> bool:
    candidate = hash_otp(phone, otp_code)
    return hmac.compare_digest(candidate, expected_hash)


def create_access_token(
    user_id: int,
    role: str,
    phone: str,
    session_version: int = 1,
    ttl_hours: Optional[int] = None,
    mfa_verified: bool = False,
) -> str:
    now = utcnow()
    hours = ttl_hours if ttl_hours is not None else settings.session_ttl_hours
    payload = {
        "sub": str(user_id),
        "role": role,
        "phone": phone,
        "sv": session_version,
        "mfa": mfa_verified,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=hours)).timestamp()),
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
    token_sv = payload.get("sv")
    if token_sv is not None and token_sv != user.session_version:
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
    token_sv = payload.get("sv")
    if token_sv is not None and token_sv != user.session_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalidated. Please sign in again.",
        )
    return user


def require_roles(*allowed_roles: str):
    effective_roles = set(allowed_roles)
    if "admin" in effective_roles:
        effective_roles.add("super_admin")

    def _dependency(user=Depends(get_current_user)):
        if user.role not in effective_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource.",
            )
        return user

    return _dependency


_MFA_ENROLLMENT_ALLOWED_PATHS = {
    "/api/v1/management/security/status",
    "/api/v1/management/totp/setup",
    "/api/v1/management/totp/enable",
    "/api/v1/management/sessions/revoke-all",
}


def enforce_db_rate_limit(db: Session, path_prefix: str, max_requests: int, window_seconds: int = 60) -> None:
    """Serverless-safe DB-backed burst rate limiter using ApiTelemetryLog."""
    from sqlalchemy import func, select
    from app.models import ApiTelemetryLog

    cutoff = utcnow() - timedelta(seconds=window_seconds)
    recent_count = db.scalar(
        select(func.count(ApiTelemetryLog.id)).where(
            ApiTelemetryLog.path == path_prefix,
            ApiTelemetryLog.created_at >= cutoff,
        )
    ) or 0
    if recent_count >= max_requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please try again in a minute.",
        )


def require_super_admin(
    request: Request,
    authorization: Optional[str] = Header(default=None),
    fixsure_session: Optional[str] = Cookie(default=None),
    fixsure_csrf: Optional[str] = Cookie(default=None),
    x_fixsure_csrf: Optional[str] = Header(default=None),
    user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import select
    from app.models import AdminSecurityProfile

    if user.role != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin authorization required.",
        )
    # Enforce CSRF check for cookie-authenticated state-changing requests
    if request.method in ("POST", "PUT", "PATCH", "DELETE") and not (
        authorization and authorization.lower().startswith("bearer ")
    ):
        if not fixsure_csrf or not x_fixsure_csrf or not hmac.compare_digest(fixsure_csrf, x_fixsure_csrf):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF verification failed.",
            )

    raw_token = extract_token(authorization=authorization, fixsure_session=fixsure_session)
    claims = decode_access_token(raw_token) if raw_token else {}
    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == user.id))
    if sec and sec.totp_enabled:
        if claims.get("mfa") is not True:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrator two-factor authentication required.",
            )
    else:
        if request.url.path not in _MFA_ENROLLMENT_ALLOWED_PATHS:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Complete two-factor authentication enrollment before accessing administrative data.",
            )
    return user
