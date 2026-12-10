import csv
import html
import io
import re
import secrets
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.email_service import (
    EmailDeliveryError,
    send_appointment_confirmed_email,
    send_booking_cancelled_email,
    send_enquiry_reply_email,
    send_password_changed_email,
    send_password_reset_otp_email,
    send_repair_completed_email,
    send_repair_status_email,
    send_suspicious_admin_login_email,
)
from app.models import (
    Address,
    AdminLoginHistory,
    AdminNotification,
    AdminSecurityProfile,
    AuditLog,
    Booking,
    BookingItem,
    BookingStatusHistory,
    Brand,
    City,
    CustomerDevice,
    DeviceCategory,
    DeviceIssuePrice,
    DeviceModel,
    EmailChallenge,
    Enquiry,
    EnquiryReply,
    MediaAsset,
    PaymentRecord,
    RepairIssue,
    ServiceablePincode,
    SiteSetting,
    TechnicianProfile,
    User,
    WarrantyClaim,
)
from app.security import (
    CSRF_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    create_access_token,
    generate_otp_code,
    hash_otp,
    hash_password,
    normalize_email,
    normalize_phone,
    require_super_admin,
    utcnow,
    validate_password_strength,
    verify_otp_hash,
    verify_password,
)
from app.totp import (
    build_otpauth_uri,
    generate_recovery_codes,
    generate_totp_secret,
    hash_recovery_code,
    verify_totp,
)

router = APIRouter(prefix="/management", tags=["FixSure Control Center"])

_SCRIPT_RE = re.compile(r"<\s*script[^>]*>.*?<\s*/\s*script\s*>", re.IGNORECASE | re.DOTALL)
_EVENT_ATTR_RE = re.compile(r"\bon\w+\s*=", re.IGNORECASE)


def _sanitize_value(val: Any) -> Any:
    if isinstance(val, str):
        cleaned = _SCRIPT_RE.sub("", val)
        cleaned = _EVENT_ATTR_RE.sub("data-removed=", cleaned)
        return cleaned
    if isinstance(val, list):
        return [_sanitize_value(v) for v in val]
    if isinstance(val, dict):
        return {k: _sanitize_value(v) for k, v in val.items()}
    return val


def _log_audit(
    db: Session,
    actor: User,
    action: str,
    entity_type: str,
    entity_id: str | int,
    details: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_user_id=actor.id,
            actor_role=actor.role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            details_json=details or {},
        )
    )


def _client_meta(request: Request) -> tuple[str, str]:
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = (forwarded.split(",")[0].strip() if forwarded else None) or (request.client.host if request.client else "unknown")
    ua = (request.headers.get("user-agent") or "unknown")[:250]
    return ip[:64], ua


# ---------------------------------------------------------------------------
# 1. Super Admin Authentication, TOTP 2FA, Recovery & Session Control
# ---------------------------------------------------------------------------


class AdminLoginIn(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=1, max_length=128)
    totp_code: Optional[str] = Field(default=None, max_length=12)
    recovery_code: Optional[str] = Field(default=None, max_length=24)


@router.post("/login")
def super_admin_login(
    payload: AdminLoginIn,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = normalize_email(payload.email)
    now = utcnow()
    ip, ua = _client_meta(request)

    user = db.scalar(select(User).where(User.email == email, User.role == "super_admin"))
    if not user or not user.password_hash:
        db.add(
            AdminLoginHistory(
                user_id=None,
                email_attempted=email,
                ip_address=ip,
                user_agent=ua,
                success=False,
                failure_reason="Invalid credentials",
                is_suspicious=True,
            )
        )
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid administrator credentials.")

    if user.locked_until and user.locked_until > now:
        db.add(
            AdminLoginHistory(
                user_id=user.id,
                email_attempted=email,
                ip_address=ip,
                user_agent=ua,
                success=False,
                failure_reason="Account locked",
                is_suspicious=True,
            )
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Administrator login temporarily locked due to failed attempts. Try again later.",
        )

    if not verify_password(payload.password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= settings.login_max_attempts:
            user.locked_until = now + timedelta(seconds=settings.login_lockout_seconds)
        db.add(
            AdminLoginHistory(
                user_id=user.id,
                email_attempted=email,
                ip_address=ip,
                user_agent=ua,
                success=False,
                failure_reason="Wrong password",
                is_suspicious=True,
            )
        )
        db.add(
            AdminNotification(
                category="suspicious_admin_login",
                title="Failed Control Center Login Attempt",
                message=f"Invalid password attempt from IP {ip}.",
                entity_type="user",
                entity_id=str(user.id),
            )
        )
        db.commit()
        if user.email:
            send_suspicious_admin_login_email(
                user.email,
                "A failed password sign-in attempt was detected on FixSure Control Center.",
                ip,
                ua,
            )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid administrator credentials.")

    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == user.id))
    if not sec:
        sec = AdminSecurityProfile(
            user_id=user.id,
            totp_secret=generate_totp_secret(),
            totp_enabled=False,
            recovery_codes_hashes=[],
        )
        db.add(sec)
        db.flush()

    if sec.totp_enabled:
        if not payload.totp_code and not payload.recovery_code:
            return {"requires_totp": True, "message": "Enter your 6-digit authenticator code or a recovery code."}

        verified_2fa = False
        used_totp_replay_key: Optional[str] = None
        if payload.totp_code and verify_totp(sec.totp_secret, payload.totp_code):
            import hashlib as _hashlib
            import time as _time

            step_now = int(_time.time()) // 30
            replay_key = _hashlib.sha256(f"{sec.totp_secret}:{step_now}".encode("utf-8")).hexdigest()[:16]
            recent_logins = db.scalars(
                select(AuditLog)
                .where(
                    AuditLog.actor_user_id == user.id,
                    AuditLog.action == "super_admin_login",
                    AuditLog.created_at >= now - timedelta(seconds=90),
                )
            ).all()
            replayed = any(
                isinstance(a.details_json, dict) and a.details_json.get("totp_replay_key") == replay_key
                for a in recent_logins
            )
            if not replayed:
                verified_2fa = True
                used_totp_replay_key = replay_key
        elif payload.recovery_code:
            candidate_hash = hash_recovery_code(payload.recovery_code, settings.otp_pepper)
            hashes = list(sec.recovery_codes_hashes or [])
            if candidate_hash in hashes:
                hashes.remove(candidate_hash)
                sec.recovery_codes_hashes = hashes
                verified_2fa = True

        if not verified_2fa:
            db.add(
                AdminLoginHistory(
                    user_id=user.id,
                    email_attempted=email,
                    ip_address=ip,
                    user_agent=ua,
                    success=False,
                    failure_reason="Invalid 2FA code",
                    is_suspicious=True,
                )
            )
            db.commit()
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid two-factor authentication code.")

    is_new_ip = bool(sec.last_login_ip and sec.last_login_ip != ip)
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    sec.last_login_ip = ip
    sec.last_login_ua = ua

    db.add(
        AdminLoginHistory(
            user_id=user.id,
            email_attempted=email,
            ip_address=ip,
            user_agent=ua,
            success=True,
            is_suspicious=is_new_ip,
        )
    )
    _log_audit(db, user, "super_admin_login", "user", user.id, {"ip": ip, **({"totp_replay_key": used_totp_replay_key} if sec.totp_enabled and used_totp_replay_key is not None else {})})
    db.commit()
    db.refresh(user)

    if is_new_ip and user.email:
        send_suspicious_admin_login_email(
            user.email,
            "New sign-in to FixSure Control Center from a new IP address.",
            ip,
            ua,
        )

    token = create_access_token(
        user.id,
        user.role,
        user.phone,
        session_version=user.session_version,
        ttl_hours=12,
        mfa_verified=bool(sec.totp_enabled),
    )
    csrf_token = secrets.token_urlsafe(24)

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=12 * 3600,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        samesite="lax",
        secure=settings.is_production,
        max_age=12 * 3600,
    )
    return {
        "requires_totp": False,
        "totp_enabled": sec.totp_enabled,
        "totp_setup_required": not sec.totp_enabled,
        "csrf_token": csrf_token,
        "access_token": token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role,
            "last_login_at": user.last_login_at,
        },
    }


@router.get("/security/status")
def security_status(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == admin.id))
    return {
        "totp_enabled": bool(sec and sec.totp_enabled),
        "remaining_recovery_codes": len(sec.recovery_codes_hashes or []) if sec else 0,
        "last_login_ip": sec.last_login_ip if sec else None,
        "last_login_at": admin.last_login_at,
    }


@router.post("/totp/setup")
def totp_setup(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == admin.id))
    if not sec:
        sec = AdminSecurityProfile(user_id=admin.id, totp_secret=generate_totp_secret(), totp_enabled=False)
        db.add(sec)
        db.commit()
        db.refresh(sec)
    elif not sec.totp_enabled:
        sec.totp_secret = generate_totp_secret()
        db.commit()
    return {
        "secret": sec.totp_secret,
        "otpauth_uri": build_otpauth_uri(sec.totp_secret, admin.email or admin.phone),
        "totp_enabled": sec.totp_enabled,
    }


class TotpEnableIn(BaseModel):
    code: str = Field(..., min_length=6, max_length=8)


@router.post("/totp/enable")
def totp_enable(
    payload: TotpEnableIn,
    response: Response,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == admin.id))
    if not sec or not verify_totp(sec.totp_secret, payload.code):
        raise HTTPException(status_code=400, detail="Invalid 6-digit authenticator code.")

    codes = generate_recovery_codes(8)
    sec.totp_enabled = True
    sec.recovery_codes_hashes = [hash_recovery_code(c, settings.otp_pepper) for c in codes]
    _log_audit(db, admin, "enable_totp", "admin_security", admin.id)
    db.commit()

    mfa_token = create_access_token(
        admin.id,
        admin.role,
        admin.phone,
        session_version=admin.session_version,
        ttl_hours=12,
        mfa_verified=True,
    )
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=mfa_token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=12 * 3600,
    )
    return {"totp_enabled": True, "recovery_codes": codes, "access_token": mfa_token}


class ReauthIn(BaseModel):
    password: Optional[str] = None
    totp_code: Optional[str] = None


@router.post("/reauth")
def reauthenticate_admin(payload: ReauthIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    if payload.password and admin.password_hash and verify_password(payload.password, admin.password_hash):
        return {"verified": True}
    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == admin.id))
    if payload.totp_code and sec and verify_totp(sec.totp_secret, payload.totp_code):
        return {"verified": True}
    raise HTTPException(status_code=401, detail="Reauthentication failed.")


@router.post("/sessions/revoke-all")
def revoke_all_sessions(
    response: Response,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    admin.session_version += 1
    _log_audit(db, admin, "revoke_all_sessions", "user", admin.id)
    db.commit()
    response.delete_cookie(SESSION_COOKIE_NAME)
    response.delete_cookie(CSRF_COOKIE_NAME)
    return {"message": "All administrator sessions revoked."}


@router.get("/login-history")
def get_login_history(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(AdminLoginHistory).order_by(desc(AdminLoginHistory.created_at)).limit(50)).all()


class AdminForgotIn(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)


@router.post("/password/forgot")
def admin_forgot_password(payload: AdminForgotIn, db: Session = Depends(get_db)):
    email = normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email, User.role == "super_admin"))
    if user:
        now = utcnow()
        otp_code = generate_otp_code()
        db.add(
            EmailChallenge(
                email=email,
                purpose="admin_reset",
                otp_hash=hash_otp(f"admin_reset:{email}", otp_code),
                expires_at=now + timedelta(minutes=5),
            )
        )
        db.flush()
        try:
            send_password_reset_otp_email(email, user.name or "Administrator", otp_code)
            db.commit()
        except EmailDeliveryError as exc:
            db.rollback()
            raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"message": "If the administrator email matches, a recovery OTP has been sent."}


class AdminResetIn(BaseModel):
    email: str
    otp: str = Field(..., min_length=6, max_length=6)
    totp_or_recovery: Optional[str] = None
    new_password: str = Field(..., min_length=8, max_length=128)


@router.post("/password/reset")
def admin_reset_password(payload: AdminResetIn, db: Session = Depends(get_db)):
    validate_password_strength(payload.new_password)
    email = normalize_email(payload.email)
    now = utcnow()
    user = db.scalar(select(User).where(User.email == email, User.role == "super_admin"))
    if not user:
        raise HTTPException(status_code=400, detail="Invalid recovery request.")

    challenge = db.scalar(
        select(EmailChallenge)
        .where(
            EmailChallenge.email == email,
            EmailChallenge.purpose == "admin_reset",
            EmailChallenge.consumed_at.is_(None),
        )
        .order_by(desc(EmailChallenge.created_at))
        .limit(1)
    )
    if not challenge or challenge.expires_at < now or not verify_otp_hash(f"admin_reset:{email}", payload.otp, challenge.otp_hash):
        raise HTTPException(status_code=400, detail="Invalid or expired email recovery OTP.")

    sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == user.id))
    if sec and sec.totp_enabled:
        if not payload.totp_or_recovery:
            raise HTTPException(status_code=400, detail="Authenticator 2FA or recovery code is required.")
        ok = verify_totp(sec.totp_secret, payload.totp_or_recovery)
        if not ok:
            h = hash_recovery_code(payload.totp_or_recovery, settings.otp_pepper)
            hashes = list(sec.recovery_codes_hashes or [])
            if h in hashes:
                hashes.remove(h)
                sec.recovery_codes_hashes = hashes
                ok = True
        if not ok:
            raise HTTPException(status_code=400, detail="Invalid 2FA or recovery code.")

    challenge.consumed_at = now
    user.password_hash = hash_password(payload.new_password)
    user.session_version += 1
    user.failed_login_attempts = 0
    user.locked_until = None
    _log_audit(db, user, "admin_password_reset", "user", user.id)
    db.commit()
    send_password_changed_email(email, user.name or "Administrator")
    return {"message": "Administrator password updated and all sessions invalidated."}


# ---------------------------------------------------------------------------
# 2. Overview Metrics & Business Analytics
# ---------------------------------------------------------------------------


@router.get("/overview")
def management_overview(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    today = date.today()
    total_customers = db.scalar(select(func.count(User.id)).where(User.role == "customer")) or 0
    total_bookings = db.scalar(select(func.count(Booking.id))) or 0
    todays_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.repair_date == today)) or 0
    pending_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.status == "pending")) or 0
    confirmed_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.status == "confirmed")) or 0
    active_repairs = db.scalar(
        select(func.count(Booking.id)).where(Booking.status.in_(["assigned", "on_the_way", "in_progress", "rescheduled"]))
    ) or 0
    completed_repairs = db.scalar(select(func.count(Booking.id)).where(Booking.status == "completed")) or 0
    cancelled_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.status == "cancelled")) or 0

    new_enquiries = db.scalar(select(func.count(Enquiry.id)).where(Enquiry.status == "new")) or 0
    unread_enquiries = db.scalar(select(func.count(Enquiry.id)).where(Enquiry.is_read.is_(False))) or 0
    unread_notifications = db.scalar(
        select(func.count(AdminNotification.id)).where(AdminNotification.is_read.is_(False))
    ) or 0

    estimated_value = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(Booking.status != "cancelled")
    ) or Decimal("0.00")
    recorded_revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(
            or_(Booking.payment_status == "paid", Booking.status == "completed")
        )
    ) or Decimal("0.00")
    outstanding_payments = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(
            Booking.status != "cancelled",
            Booking.payment_status != "paid",
        )
    ) or Decimal("0.00")

    pop_devices_rows = db.execute(
        select(DeviceModel.name, func.count(Booking.id).label("cnt"))
        .join(Booking, Booking.device_model_id == DeviceModel.id)
        .group_by(DeviceModel.name)
        .order_by(desc("cnt"))
        .limit(5)
    ).all()
    pop_services_rows = db.execute(
        select(BookingItem.issue_name_snapshot, func.count(BookingItem.id).label("cnt"))
        .group_by(BookingItem.issue_name_snapshot)
        .order_by(desc("cnt"))
        .limit(5)
    ).all()

    recent_audit = db.scalars(select(AuditLog).order_by(desc(AuditLog.created_at)).limit(10)).all()

    return {
        "total_customers": total_customers,
        "total_bookings": total_bookings,
        "todays_bookings": todays_bookings,
        "pending_bookings": pending_bookings,
        "confirmed_bookings": confirmed_bookings,
        "active_repairs": active_repairs,
        "completed_repairs": completed_repairs,
        "cancelled_bookings": cancelled_bookings,
        "new_enquiries": new_enquiries,
        "unread_enquiries": unread_enquiries,
        "unread_notifications": unread_notifications,
        "recorded_revenue_inr": float(recorded_revenue),
        "estimated_booking_value_inr": float(estimated_value),
        "outstanding_payments_inr": float(outstanding_payments),
        "popular_devices": [{"name": r[0], "bookings": r[1]} for r in pop_devices_rows],
        "popular_services": [{"name": r[0], "count": r[1]} for r in pop_services_rows],
        "recent_activity": [
            {
                "id": a.id,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "created_at": a.created_at,
            }
            for a in recent_audit
        ],
    }


@router.get("/analytics")
def management_analytics(days: int = 30, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    since = utcnow() - timedelta(days=max(1, min(days, 365)))
    bookings = db.scalars(select(Booking).where(Booking.created_at >= since).order_by(Booking.created_at)).all()
    enquiries = db.scalars(select(Enquiry).where(Enquiry.created_at >= since)).all()
    customers_new = db.scalar(select(func.count(User.id)).where(User.role == "customer", User.created_at >= since)) or 0

    daily_map: dict[str, dict[str, Any]] = {}
    for b in bookings:
        key = b.created_at.strftime("%Y-%m-%d")
        bucket = daily_map.setdefault(key, {"date": key, "bookings": 0, "completed": 0, "estimated_inr": 0.0, "collected_inr": 0.0})
        bucket["bookings"] += 1
        if b.status != "cancelled":
            bucket["estimated_inr"] += float(b.total_inr)
        if b.status == "completed" or b.payment_status == "paid":
            bucket["completed"] += 1
            bucket["collected_inr"] += float(b.total_inr)

    total_b = len(bookings)
    cancelled_b = sum(1 for b in bookings if b.status == "cancelled")
    corp_total = sum(1 for e in enquiries if e.is_corporate)
    corp_converted = sum(1 for e in enquiries if e.is_corporate and e.lead_stage == "converted")

    techs = db.scalars(select(TechnicianProfile).options(joinedload(TechnicianProfile.user))).all()
    tech_perf = [
        {
            "name": t.user.name if t.user else t.employee_code,
            "employee_code": t.employee_code,
            "completed_jobs": t.completed_jobs_count,
            "is_available": t.is_available,
        }
        for t in techs
    ]

    return {
        "period_days": days,
        "new_customers": customers_new,
        "total_bookings": total_b,
        "cancellation_rate_pct": round((cancelled_b / total_b * 100), 1) if total_b else 0.0,
        "total_enquiries": len(enquiries),
        "corporate_leads": corp_total,
        "corporate_converted": corp_converted,
        "daily_series": list(daily_map.values()),
        "technician_performance": tech_perf,
    }


@router.get("/analytics/export")
def export_analytics_csv(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    bookings = db.scalars(select(Booking).order_by(desc(Booking.created_at)).limit(500)).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Booking Code", "Status", "Payment Status", "Repair Date", "Total INR", "Service Mode", "Created At"])
    for b in bookings:
        writer.writerow([b.booking_code, b.status, b.payment_status, str(b.repair_date), str(b.total_inr), b.service_mode, b.created_at.isoformat()])
    _log_audit(db, admin, "export_analytics_csv", "analytics", "bookings")
    db.commit()
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fixsure-analytics.csv"},
    )


# ---------------------------------------------------------------------------
# 3. Complete Device Catalog, Media Upload, Services & Pricing
# ---------------------------------------------------------------------------


class CategoryUpsertIn(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str = "smartphone"
    sort_order: int = 0
    is_active: bool = True


@router.get("/categories")
def admin_list_categories(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(DeviceCategory).order_by(DeviceCategory.sort_order, DeviceCategory.id)).all()


@router.post("/categories", status_code=201)
def admin_create_category(payload: CategoryUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    cat = DeviceCategory(**payload.model_dump())
    db.add(cat)
    _log_audit(db, admin, "create_category", "device_category", payload.slug)
    db.commit()
    db.refresh(cat)
    return cat


@router.patch("/categories/{cat_id}")
def admin_update_category(cat_id: int, payload: CategoryUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    cat = db.get(DeviceCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    for k, v in payload.model_dump().items():
        setattr(cat, k, v)
    _log_audit(db, admin, "update_category", "device_category", cat_id)
    db.commit()
    db.refresh(cat)
    return cat


class BrandUpsertIn(BaseModel):
    name: str
    slug: str
    logo_key: str = "generic"
    logo_url: Optional[str] = None
    description: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True


@router.get("/brands")
def admin_list_brands(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(Brand).order_by(Brand.sort_order, Brand.id)).all()


@router.post("/brands", status_code=201)
def admin_create_brand(payload: BrandUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    b = Brand(**payload.model_dump())
    db.add(b)
    _log_audit(db, admin, "create_brand", "brand", payload.slug)
    db.commit()
    db.refresh(b)
    return b


@router.patch("/brands/{brand_id}")
def admin_update_brand(brand_id: int, payload: BrandUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    b = db.get(Brand, brand_id)
    if not b:
        raise HTTPException(status_code=404, detail="Brand not found.")
    for k, v in payload.model_dump().items():
        setattr(b, k, v)
    _log_audit(db, admin, "update_brand", "brand", brand_id)
    db.commit()
    db.refresh(b)
    return b


class ModelUpsertIn(BaseModel):
    category_id: int
    brand_id: int
    name: str
    slug: str
    series: Optional[str] = None
    model_number: Optional[str] = None
    release_year: Optional[int] = None
    image_url: Optional[str] = None
    gallery_urls: Optional[list[str]] = None
    description: Optional[str] = None
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    is_popular: bool = False
    sort_order: int = 0
    is_active: bool = True


@router.get("/models")
def admin_list_models(
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    brand_id: Optional[int] = None,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    stmt = select(DeviceModel).options(joinedload(DeviceModel.brand), joinedload(DeviceModel.category))
    if category_id:
        stmt = stmt.where(DeviceModel.category_id == category_id)
    if brand_id:
        stmt = stmt.where(DeviceModel.brand_id == brand_id)
    if q:
        stmt = stmt.where(DeviceModel.name.ilike(f"%{q.strip()}%"))
    rows = db.scalars(stmt.order_by(DeviceModel.sort_order, desc(DeviceModel.id)).limit(200)).all()
    return [
        {
            "id": m.id,
            "category_id": m.category_id,
            "brand_id": m.brand_id,
            "brand_name": m.brand.name if m.brand else "",
            "category_name": m.category.name if m.category else "",
            "name": m.name,
            "slug": m.slug,
            "series": m.series,
            "model_number": m.model_number,
            "release_year": m.release_year,
            "image_url": m.image_url,
            "gallery_urls": m.gallery_urls or [],
            "description": m.description,
            "seo_title": m.seo_title,
            "seo_description": m.seo_description,
            "is_popular": m.is_popular,
            "sort_order": m.sort_order,
            "is_active": m.is_active,
        }
        for m in rows
    ]


@router.post("/models", status_code=201)
def admin_create_model(payload: ModelUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    m = DeviceModel(**payload.model_dump())
    db.add(m)
    _log_audit(db, admin, "create_model", "device_model", payload.slug)
    db.commit()
    db.refresh(m)
    return m


@router.patch("/models/{model_id}")
def admin_update_model(model_id: int, payload: ModelUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    m = db.get(DeviceModel, model_id)
    if not m:
        raise HTTPException(status_code=404, detail="Model not found.")
    for k, v in payload.model_dump().items():
        setattr(m, k, v)
    _log_audit(db, admin, "update_model", "device_model", model_id)
    db.commit()
    db.refresh(m)
    return m


class BulkModelStatusIn(BaseModel):
    model_ids: list[int]
    is_active: bool


@router.post("/models/bulk-status")
def admin_bulk_model_status(payload: BulkModelStatusIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    for mid in payload.model_ids:
        m = db.get(DeviceModel, mid)
        if m:
            m.is_active = payload.is_active
    _log_audit(db, admin, "bulk_model_status", "device_model", ",".join(map(str, payload.model_ids)))
    db.commit()
    return {"updated": len(payload.model_ids)}


class MediaUploadIn(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    mime_type: str = Field(..., pattern=r"^image/(png|jpeg|jpg|webp|svg\+xml)$")
    data_base64: str = Field(..., min_length=10)


@router.post("/media/upload", status_code=201)
def upload_media_asset(payload: MediaUploadIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    raw_b64 = payload.data_base64.split(",", 1)[-1].strip()
    approx_bytes = int(len(raw_b64) * 3 / 4)
    if approx_bytes > 2 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image must be under 2 MB.")
    asset = MediaAsset(
        filename=payload.filename,
        mime_type=payload.mime_type,
        size_bytes=approx_bytes,
        data_base64=raw_b64,
        created_by_user_id=admin.id,
    )
    db.add(asset)
    db.flush()
    _log_audit(db, admin, "upload_media", "media_asset", asset.id, {"filename": payload.filename})
    db.commit()
    return {"id": asset.id, "url": f"/api/v1/catalog/media/{asset.id}"}


class RepairIssueUpsertIn(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str = "wrench"
    estimated_duration_mins: int = 60
    warranty_days: int = 90
    parts_quality: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True


@router.get("/issues")
def admin_list_issues(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(RepairIssue).order_by(RepairIssue.sort_order, RepairIssue.id)).all()


@router.post("/issues", status_code=201)
def admin_create_issue(payload: RepairIssueUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    issue = RepairIssue(**payload.model_dump())
    db.add(issue)
    _log_audit(db, admin, "create_repair_issue", "repair_issue", payload.slug)
    db.commit()
    db.refresh(issue)
    return issue


@router.patch("/issues/{issue_id}")
def admin_update_issue(issue_id: int, payload: RepairIssueUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    issue = db.get(RepairIssue, issue_id)
    if not issue:
        raise HTTPException(status_code=404, detail="Repair service not found.")
    for k, v in payload.model_dump().items():
        setattr(issue, k, v)
    _log_audit(db, admin, "update_repair_issue", "repair_issue", issue_id)
    db.commit()
    db.refresh(issue)
    return issue


class PriceUpsertIn(BaseModel):
    device_model_id: int
    repair_issue_id: int
    mrp_inr: Decimal
    sale_price_inr: Decimal
    doorstep_available: bool = True
    pickup_available: bool = False
    is_active: bool = True


@router.get("/prices")
def admin_list_prices(device_model_id: Optional[int] = None, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    stmt = select(DeviceIssuePrice).options(joinedload(DeviceIssuePrice.device_model), joinedload(DeviceIssuePrice.repair_issue))
    if device_model_id:
        stmt = stmt.where(DeviceIssuePrice.device_model_id == device_model_id)
    rows = db.scalars(stmt.limit(300)).all()
    return [
        {
            "id": p.id,
            "device_model_id": p.device_model_id,
            "device_model_name": p.device_model.name if p.device_model else "",
            "repair_issue_id": p.repair_issue_id,
            "repair_issue_name": p.repair_issue.name if p.repair_issue else "",
            "mrp_inr": float(p.mrp_inr),
            "sale_price_inr": float(p.sale_price_inr),
            "doorstep_available": p.doorstep_available,
            "pickup_available": p.pickup_available,
            "is_active": p.is_active,
        }
        for p in rows
    ]


@router.post("/prices")
def admin_upsert_price(payload: PriceUpsertIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    existing = db.scalar(
        select(DeviceIssuePrice).where(
            DeviceIssuePrice.device_model_id == payload.device_model_id,
            DeviceIssuePrice.repair_issue_id == payload.repair_issue_id,
            DeviceIssuePrice.city_id.is_(None),
        )
    )
    if existing:
        for k, v in payload.model_dump().items():
            setattr(existing, k, v)
        row = existing
    else:
        row = DeviceIssuePrice(**payload.model_dump(), city_id=None)
        db.add(row)
    _log_audit(db, admin, "upsert_price", "device_issue_price", f"{payload.device_model_id}:{payload.repair_issue_id}")
    db.commit()
    db.refresh(row)
    return row


# ---------------------------------------------------------------------------
# 4. Booking Management, Invoices, Customers, Technicians & Warranties
# ---------------------------------------------------------------------------


@router.get("/bookings")
def admin_list_bookings(
    q: Optional[str] = None,
    status_filter: Optional[str] = None,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    stmt = select(Booking).options(
        joinedload(Booking.items),
        joinedload(Booking.device_model),
        joinedload(Booking.city),
        joinedload(Booking.technician),
        joinedload(Booking.customer),
    )
    if status_filter:
        stmt = stmt.where(Booking.status == status_filter)
    rows = db.scalars(stmt.order_by(desc(Booking.created_at)).limit(200)).unique().all()

    if q and q.strip():
        needle = q.strip().lower()
        rows = [
            b
            for b in rows
            if needle in b.booking_code.lower()
            or needle in ((b.customer.name or "").lower() if b.customer else "")
            or needle in ((b.customer.email or "").lower() if b.customer else "")
            or needle in ((b.customer.phone or "").lower() if b.customer else "")
        ]

    return [
        {
            "id": b.id,
            "booking_code": b.booking_code,
            "status": b.status,
            "service_mode": b.service_mode,
            "payment_method": b.payment_method,
            "payment_status": b.payment_status,
            "repair_date": str(b.repair_date),
            "repair_time_label": b.repair_time_label,
            "pincode": b.pincode,
            "total_inr": float(b.total_inr),
            "device_model_name": b.device_model.name if b.device_model else None,
            "city_name": b.city.name if b.city else None,
            "technician_id": b.technician_id,
            "technician_name": b.technician.name if b.technician else None,
            "customer_name": (b.address_snapshot or {}).get("customer_name") or (b.customer.name if b.customer else None),
            "customer_email": (b.address_snapshot or {}).get("customer_email") or (b.customer.email if b.customer else None),
            "customer_phone": b.customer.phone if b.customer else None,
            "customer_notes": b.customer_notes,
            "cancellation_reason": b.cancellation_reason,
            "created_at": b.created_at,
        }
        for b in rows
    ]


class AdminBookingUpdateIn(BaseModel):
    status: Optional[str] = None
    technician_user_id: Optional[int] = None
    repair_date: Optional[date] = None
    repair_time_label: Optional[str] = None
    payment_status: Optional[str] = None
    total_inr: Optional[Decimal] = None
    internal_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None


@router.patch("/bookings/{booking_code}")
def admin_update_booking(
    booking_code: str,
    payload: AdminBookingUpdateIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.device_model), joinedload(Booking.customer))
        .where(Booking.booking_code == booking_code.strip().upper())
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    prev_status = booking.status
    if payload.technician_user_id is not None:
        tech = db.get(User, payload.technician_user_id)
        if not tech or tech.role != "technician":
            raise HTTPException(status_code=400, detail="Invalid technician.")
        booking.technician_id = tech.id
        if booking.status == "confirmed" and not payload.status:
            booking.status = "assigned"

    if payload.status:
        booking.status = payload.status
    if payload.repair_date:
        booking.repair_date = payload.repair_date
    if payload.repair_time_label:
        booking.repair_time_label = payload.repair_time_label
    if payload.payment_status:
        booking.payment_status = payload.payment_status
    if payload.total_inr is not None:
        booking.total_inr = payload.total_inr
    if payload.cancellation_reason:
        booking.cancellation_reason = payload.cancellation_reason.strip()

    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=prev_status,
            to_status=booking.status,
            changed_by_user_id=admin.id,
            notes=payload.internal_notes or f"Updated by FixSure Control Center ({booking.status}).",
        )
    )
    _log_audit(db, admin, "update_booking", "booking", booking.booking_code, {"status": booking.status})
    db.commit()
    db.refresh(booking)

    snap = booking.address_snapshot or {}
    recipient = snap.get("customer_email") or (booking.customer.email if booking.customer else None)
    if recipient:
        cname = snap.get("customer_name") or (booking.customer.name if booking.customer else None) or "Customer"
        dname = booking.device_model.name if booking.device_model else "Device"
        if booking.status == "cancelled":
            send_booking_cancelled_email(recipient, cname, booking.booking_code, dname, booking.cancellation_reason)
        elif booking.status == "completed":
            send_repair_completed_email(recipient, cname, booking.booking_code, dname, str(booking.total_inr))
        elif booking.status == "confirmed":
            send_appointment_confirmed_email(
                recipient, cname, booking.booking_code, dname, str(booking.repair_date), booking.repair_time_label
            )
        else:
            send_repair_status_email(recipient, cname, booking.booking_code, dname, booking.status, payload.internal_notes)

    return {"message": "Booking updated.", "booking_code": booking.booking_code, "status": booking.status}


@router.get("/bookings/{booking_code}/invoice")
def admin_booking_invoice(booking_code: str, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    b = db.scalar(
        select(Booking)
        .options(joinedload(Booking.items), joinedload(Booking.device_model), joinedload(Booking.city), joinedload(Booking.customer))
        .where(Booking.booking_code == booking_code.strip().upper())
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    snap = b.address_snapshot or {}
    items_html = "".join(
        f"<tr><td>{html.escape(i.issue_name_snapshot)}</td><td>{i.warranty_days_snapshot} days</td><td style='text-align:right'>INR {i.unit_price_inr_snapshot}</td></tr>"
        for i in b.items
    )
    doc = f"""<!DOCTYPE html><html><head><meta charset='utf-8'><title>FixSure Invoice {html.escape(b.booking_code)}</title></head>
    <body style='font-family:Arial,sans-serif;max-width:720px;margin:32px auto;color:#0B1F3A'>
      <h1>FixSure — Repair Invoice &amp; Warranty Summary</h1>
      <p><strong>Booking Code:</strong> {html.escape(b.booking_code)}<br/>
      <strong>Customer:</strong> {html.escape(str(snap.get('customer_name') or (b.customer.name if b.customer else 'Customer')))}<br/>
      <strong>Device:</strong> {html.escape(b.device_model.name if b.device_model else 'Device')}<br/>
      <strong>Service Date:</strong> {html.escape(str(b.repair_date))} · {html.escape(b.repair_time_label)}<br/>
      <strong>Payment Status:</strong> {html.escape(b.payment_status)}</p>
      <table width='100%' border='1' cellspacing='0' cellpadding='8' style='border-collapse:collapse'>
        <tr><th align='left'>Service</th><th align='left'>Warranty</th><th align='right'>Price</th></tr>
        {items_html}
      </table>
      <p style='text-align:right;font-size:18px'><strong>Total: INR {b.total_inr}</strong></p>
    </body></html>"""
    return Response(content=doc, media_type="text/html")


@router.get("/customers")
def admin_list_customers(q: Optional[str] = None, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    stmt = select(User).where(User.role == "customer").order_by(desc(User.created_at))
    if q and q.strip():
        needle = f"%{q.strip()}%"
        stmt = stmt.where(or_(User.name.ilike(needle), User.email.ilike(needle), User.phone.ilike(needle)))
    users = db.scalars(stmt.limit(200)).all()
    out = []
    for u in users:
        b_count = db.scalar(select(func.count(Booking.id)).where(Booking.customer_id == u.id)) or 0
        d_count = db.scalar(select(func.count(CustomerDevice.id)).where(CustomerDevice.user_id == u.id)) or 0
        a_count = db.scalar(select(func.count(Address.id)).where(Address.user_id == u.id)) or 0
        out.append(
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "phone": u.phone,
                "email_verified": u.email_verified,
                "is_active": u.is_active,
                "bookings_count": b_count,
                "devices_count": d_count,
                "addresses_count": a_count,
                "last_login_at": u.last_login_at,
                "created_at": u.created_at,
            }
        )
    return out


class CustomerStatusIn(BaseModel):
    is_active: bool


@router.patch("/customers/{customer_id}/status")
def admin_toggle_customer(customer_id: int, payload: CustomerStatusIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    cust = db.get(User, customer_id)
    if not cust or cust.role != "customer":
        raise HTTPException(status_code=404, detail="Customer not found.")
    cust.is_active = payload.is_active
    if not payload.is_active:
        cust.session_version += 1
    _log_audit(db, admin, "toggle_customer_status", "user", customer_id, {"is_active": payload.is_active})
    db.commit()
    return {"id": cust.id, "is_active": cust.is_active}


@router.post("/customers/{customer_id}/trigger-password-reset")
def admin_trigger_customer_reset(customer_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    cust = db.get(User, customer_id)
    if not cust or cust.role != "customer" or not cust.email:
        raise HTTPException(status_code=404, detail="Customer with verified email not found.")
    otp_code = generate_otp_code()
    db.add(
        EmailChallenge(
            email=cust.email,
            purpose="password_reset",
            otp_hash=hash_otp(f"password_reset:{cust.email}", otp_code),
            expires_at=utcnow() + timedelta(minutes=5),
        )
    )
    _log_audit(db, admin, "trigger_customer_password_reset", "user", customer_id)
    db.commit()
    try:
        send_password_reset_otp_email(cust.email, cust.name or "Customer", otp_code)
    except EmailDeliveryError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"message": f"Password reset code sent to {cust.email}."}


@router.get("/customers/export")
def admin_export_customers(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    users = db.scalars(select(User).where(User.role == "customer").order_by(desc(User.created_at)).limit(500)).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Name", "Email", "Phone", "Email Verified", "Active", "Created At"])
    for u in users:
        writer.writerow([u.id, u.name or "", u.email or "", u.phone, u.email_verified, u.is_active, u.created_at.isoformat()])
    _log_audit(db, admin, "export_customers_csv", "user", "customers")
    db.commit()
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fixsure-customers.csv"},
    )


class TechnicianCreateIn(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    employee_code: str
    city_id: int
    specialties: str = "Smartphones & Tablets"
    supported_categories: Optional[str] = "Mobile Phone, Tablet"
    service_areas: Optional[str] = None
    is_available: bool = True


@router.get("/technicians")
def admin_list_technicians(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(TechnicianProfile).options(joinedload(TechnicianProfile.user), joinedload(TechnicianProfile.city))
    ).all()
    return [
        {
            "id": t.id,
            "user_id": t.user_id,
            "name": t.user.name if t.user else "",
            "phone": t.user.phone if t.user else "",
            "email": t.user.email if t.user else None,
            "employee_code": t.employee_code,
            "city_id": t.city_id,
            "city_name": t.city.name if t.city else "",
            "specialties": t.specialties,
            "supported_categories": t.supported_categories,
            "service_areas": t.service_areas,
            "is_available": t.is_available,
            "completed_jobs_count": t.completed_jobs_count,
        }
        for t in rows
    ]


@router.post("/technicians", status_code=201)
def admin_create_technician(payload: TechnicianCreateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    phone = normalize_phone(payload.phone)
    if db.scalar(select(User).where(User.phone == phone)):
        raise HTTPException(status_code=409, detail="Mobile number already registered.")
    u = User(
        name=payload.name.strip(),
        phone=phone,
        email=normalize_email(payload.email) if payload.email else None,
        role="technician",
        is_active=True,
        email_verified=True,
    )
    db.add(u)
    db.flush()
    prof = TechnicianProfile(
        user_id=u.id,
        employee_code=payload.employee_code.strip().upper(),
        city_id=payload.city_id,
        specialties=payload.specialties,
        supported_categories=payload.supported_categories,
        service_areas=payload.service_areas,
        is_available=payload.is_available,
    )
    db.add(prof)
    _log_audit(db, admin, "create_technician", "technician", prof.employee_code)
    db.commit()
    db.refresh(prof)
    return {"id": prof.id, "user_id": u.id, "employee_code": prof.employee_code}


@router.get("/warranties")
def admin_list_warranties(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    completed = db.scalars(
        select(Booking)
        .options(joinedload(Booking.items), joinedload(Booking.device_model), joinedload(Booking.customer))
        .where(Booking.status == "completed")
        .order_by(desc(Booking.repair_date))
        .limit(150)
    ).unique().all()
    today = date.today()
    out = []
    for b in completed:
        for item in b.items:
            exp = b.repair_date + timedelta(days=item.warranty_days_snapshot)
            out.append(
                {
                    "booking_code": b.booking_code,
                    "customer_name": b.customer.name if b.customer else "Customer",
                    "device_model_name": b.device_model.name if b.device_model else "Device",
                    "issue_name": item.issue_name_snapshot,
                    "warranty_days": item.warranty_days_snapshot,
                    "service_date": str(b.repair_date),
                    "expires_on": str(exp),
                    "is_active": exp >= today,
                }
            )
    return out


# ---------------------------------------------------------------------------
# 5. Private Enquiry Inbox, B2B Leads, CMS, Pincodes & Notifications
# ---------------------------------------------------------------------------


@router.get("/enquiries")
def admin_list_enquiries(
    status_filter: Optional[str] = None,
    corporate_only: bool = False,
    unread_only: bool = False,
    q: Optional[str] = None,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    stmt = select(Enquiry).options(joinedload(Enquiry.replies)).order_by(desc(Enquiry.created_at))
    if status_filter:
        stmt = stmt.where(Enquiry.status == status_filter)
    if corporate_only:
        stmt = stmt.where(Enquiry.is_corporate.is_(True))
    if unread_only:
        stmt = stmt.where(Enquiry.is_read.is_(False))
    rows = db.scalars(stmt.limit(200)).unique().all()
    if q and q.strip():
        needle = q.strip().lower()
        rows = [
            e
            for e in rows
            if needle in e.reference_code.lower()
            or needle in e.name.lower()
            or needle in e.email.lower()
            or needle in (e.company_name or "").lower()
        ]
    return [
        {
            "id": e.id,
            "reference_code": e.reference_code,
            "name": e.name,
            "email": e.email,
            "phone": e.phone,
            "enquiry_type": e.enquiry_type,
            "company_name": e.company_name,
            "device_count": e.device_count,
            "device_types": e.device_types,
            "service_location": e.service_location,
            "message": e.message,
            "priority": e.priority,
            "status": e.status,
            "is_corporate": e.is_corporate,
            "lead_stage": e.lead_stage,
            "follow_up_date": str(e.follow_up_date) if e.follow_up_date else None,
            "internal_notes": e.internal_notes,
            "is_read": e.is_read,
            "created_at": e.created_at,
            "replies": [
                {
                    "id": r.id,
                    "subject": r.subject,
                    "body": r.body,
                    "delivery_status": r.delivery_status,
                    "error_message": r.error_message,
                    "created_at": r.created_at,
                }
                for r in e.replies
            ],
        }
        for e in rows
    ]


class EnquiryPatchIn(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    lead_stage: Optional[str] = None
    follow_up_date: Optional[date] = None
    internal_notes: Optional[str] = None
    is_read: Optional[bool] = None


@router.patch("/enquiries/{enquiry_id}")
def admin_update_enquiry(
    enquiry_id: int,
    payload: EnquiryPatchIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    enq = db.get(Enquiry, enquiry_id)
    if not enq:
        raise HTTPException(status_code=404, detail="Enquiry not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(enq, k, v)
    _log_audit(db, admin, "update_enquiry", "enquiry", enq.reference_code)
    db.commit()
    return {"message": "Enquiry updated."}


class EnquiryReplyIn(BaseModel):
    subject: str = Field(..., min_length=2, max_length=200)
    body: str = Field(..., min_length=2, max_length=4000)


@router.post("/enquiries/{enquiry_id}/reply")
def admin_reply_enquiry(
    enquiry_id: int,
    payload: EnquiryReplyIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    enq = db.get(Enquiry, enquiry_id)
    if not enq:
        raise HTTPException(status_code=404, detail="Enquiry not found.")

    delivery_status = "sent"
    error_message = None
    try:
        send_enquiry_reply_email(
            to_email=enq.email,
            customer_name=enq.name,
            reference_code=enq.reference_code,
            subject=payload.subject.strip(),
            reply_body=payload.body.strip(),
        )
    except EmailDeliveryError as exc:
        delivery_status = "failed"
        error_message = str(exc)
        db.add(
            AdminNotification(
                category="email_failed",
                title=f"Reply Failed ({enq.reference_code})",
                message=error_message,
                entity_type="enquiry",
                entity_id=str(enq.id),
            )
        )

    reply = EnquiryReply(
        enquiry_id=enq.id,
        sender_user_id=admin.id,
        subject=payload.subject.strip(),
        body=payload.body.strip(),
        delivery_status=delivery_status,
        error_message=error_message,
    )
    db.add(reply)
    enq.is_read = True
    if delivery_status == "sent" and enq.status in ("new", "in_progress"):
        enq.status = "replied"
    _log_audit(db, admin, "reply_enquiry", "enquiry", enq.reference_code, {"delivery_status": delivery_status})
    db.commit()
    if delivery_status == "failed":
        raise HTTPException(status_code=502, detail=f"Reply saved, but email delivery failed: {error_message}")
    return {"message": "Reply sent and logged.", "delivery_status": delivery_status}


@router.get("/cms")
def admin_get_cms(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(SiteSetting)).all()
    return {r.key: r.value_json for r in rows}


class CmsUpdateIn(BaseModel):
    key: str = Field(..., min_length=2, max_length=100)
    value_json: dict[str, Any]


@router.put("/cms")
def admin_update_cms(payload: CmsUpdateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    clean_json = _sanitize_value(payload.value_json)
    if payload.key in ("homepage_media", "interactive_repair", "website_experience"):
        for k, v in list(clean_json.items()):
            if k.endswith("_url") and isinstance(v, str) and v.strip():
                u = v.strip()
                if not (u.startswith("/") or u.startswith("https://")):
                    raise HTTPException(
                        status_code=400,
                        detail=f"Media URL '{k}' must start with '/' or 'https://'.",
                    )
                clean_json[k] = u
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == payload.key))
    if not row:
        row = SiteSetting(key=payload.key, value_json=clean_json, updated_by_user_id=admin.id)
        db.add(row)
    else:
        row.value_json = clean_json
        row.updated_by_user_id = admin.id
    _log_audit(db, admin, "update_cms", "site_setting", payload.key)
    db.commit()
    return {"message": "CMS content published.", "key": payload.key}


@router.get("/notifications")
def admin_notifications(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(AdminNotification).order_by(desc(AdminNotification.created_at)).limit(80)).all()


@router.post("/notifications/{notif_id}/read")
def admin_mark_notification_read(notif_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    n = db.get(AdminNotification, notif_id)
    if n:
        n.is_read = True
        db.commit()
    return {"ok": True}


@router.post("/notifications/read-all")
def admin_mark_all_notifications_read(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    for n in db.scalars(select(AdminNotification).where(AdminNotification.is_read.is_(False))).all():
        n.is_read = True
    db.commit()
    return {"ok": True}


@router.get("/audit-logs")
def admin_audit_logs(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(AuditLog).order_by(desc(AuditLog.created_at)).limit(150)).all()
