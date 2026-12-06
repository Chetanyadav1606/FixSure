import secrets
from datetime import timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.email_service import send_enquiry_customer_ack_email, send_enquiry_owner_notification_email
from app.models import AdminNotification, Enquiry, User
from app.security import enforce_db_rate_limit, get_current_user_optional, normalize_email, utcnow

router = APIRouter(prefix="/enquiries", tags=["Public Enquiries"])


class PublicEnquiryIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    phone: Optional[str] = Field(default=None, max_length=24)
    enquiry_type: str = Field(..., min_length=2, max_length=80)
    company_name: Optional[str] = Field(default=None, max_length=160)
    device_count: Optional[int] = Field(default=None, ge=1, le=100000)
    device_types: Optional[str] = Field(default=None, max_length=255)
    service_location: Optional[str] = Field(default=None, max_length=160)
    message: str = Field(..., min_length=10, max_length=3000)
    privacy_consent: bool = False
    website_url: Optional[str] = Field(default=None, max_length=200)  # honeypot


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_public_enquiry(
    payload: PublicEnquiryIn,
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    # Honeypot spam check
    if payload.website_url and payload.website_url.strip():
        raise HTTPException(status_code=400, detail="Invalid submission.")
    enforce_db_rate_limit(db, "/api/v1/enquiries", max_requests=15, window_seconds=60)
    if not payload.privacy_consent:
        raise HTTPException(status_code=422, detail="Please accept the Privacy Policy consent to submit your enquiry.")

    email = normalize_email(payload.email)
    now = utcnow()

    # Rate limit: max 3 enquiries per email in 10 minutes
    recent_count = db.scalar(
        select(func.count(Enquiry.id)).where(
            Enquiry.email == email,
            Enquiry.created_at >= now - timedelta(minutes=10),
        )
    ) or 0
    if recent_count >= 3:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="You have submitted multiple enquiries recently. Please wait a few minutes before submitting another.",
        )

    is_corp = payload.enquiry_type.lower() in (
        "corporate and bulk repairs",
        "business partnership",
    ) or bool(payload.company_name and payload.company_name.strip())

    ref_code = f"ENQ-{secrets.token_hex(3).upper()}"
    while db.scalar(select(Enquiry.id).where(Enquiry.reference_code == ref_code)):
        ref_code = f"ENQ-{secrets.token_hex(3).upper()}"

    enq = Enquiry(
        reference_code=ref_code,
        user_id=user.id if user else None,
        name=payload.name.strip(),
        email=email,
        phone=payload.phone.strip() if payload.phone else None,
        enquiry_type=payload.enquiry_type.strip(),
        company_name=payload.company_name.strip() if payload.company_name else None,
        device_count=payload.device_count,
        device_types=payload.device_types.strip() if payload.device_types else None,
        service_location=payload.service_location.strip() if payload.service_location else None,
        message=payload.message.strip(),
        priority="high" if is_corp else "normal",
        status="new",
        is_corporate=is_corp,
        lead_stage="new_lead",
        is_read=False,
    )
    db.add(enq)
    db.flush()

    db.add(
        AdminNotification(
            category="corporate_lead" if is_corp else "enquiry_received",
            title=f"{'Corporate Lead' if is_corp else 'New Enquiry'} {ref_code}",
            message=f"{enq.name} ({enq.enquiry_type}): {enq.message[:140]}",
            entity_type="enquiry",
            entity_id=str(enq.id),
        )
    )
    db.commit()
    db.refresh(enq)

    # Notify owner (Super Admin email or configured SMTP user) & send customer acknowledgement
    super_admin = db.scalar(select(User).where(User.role == "super_admin"))
    owner_email = (super_admin.email if super_admin and super_admin.email else None) or settings.smtp_user.strip()
    if owner_email:
        send_enquiry_owner_notification_email(
            to_email=owner_email,
            reference_code=ref_code,
            customer_name=enq.name,
            customer_email=enq.email,
            enquiry_type=enq.enquiry_type,
            message=enq.message,
            company_name=enq.company_name,
        )
    send_enquiry_customer_ack_email(
        to_email=enq.email,
        customer_name=enq.name,
        reference_code=ref_code,
        enquiry_type=enq.enquiry_type,
    )

    return {
        "reference_code": ref_code,
        "status": enq.status,
        "message": "Your enquiry has been received. Our team will get back to you shortly.",
    }
