import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    AdminNotification,
    Booking,
    BusinessActivityEvent,
    MediaAsset,
    SupportTicket,
    SupportTicketMessage,
    User,
)
from app.security import get_current_user

router = APIRouter(prefix="/support", tags=["Customer Support Tickets"])

TICKET_CATEGORIES = {
    "General support",
    "Booking assistance",
    "Repair status",
    "Warranty claim",
    "Payment issue",
    "Cancellation request",
    "Complaint",
    "Technical issue",
    "Other",
}


class TicketCreateIn(BaseModel):
    category: str = Field(default="General support", max_length=60)
    subject: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=4000)
    booking_code: Optional[str] = Field(default=None, max_length=32)
    priority: str = Field(default="normal", pattern="^(low|normal|high|urgent)$")
    attachment_filename: Optional[str] = Field(default=None, max_length=255)
    attachment_mime: Optional[str] = Field(default=None, max_length=120)
    attachment_base64: Optional[str] = None


class TicketReplyIn(BaseModel):
    body: str = Field(..., min_length=2, max_length=4000)


def _serialize_ticket_for_customer(t: SupportTicket) -> dict:
    visible_messages = [m for m in t.messages if not m.is_internal_note]
    return {
        "id": t.id,
        "ticket_code": t.ticket_code,
        "category": t.category,
        "subject": t.subject,
        "description": t.description,
        "priority": t.priority,
        "status": t.status,
        "booking_id": t.booking_id,
        "created_at": t.created_at,
        "updated_at": t.updated_at,
        "messages": [
            {
                "id": m.id,
                "sender_role": m.sender_role,
                "body": m.body,
                "attachment_url": f"/api/v1/catalog/media/{m.attachment_asset_id}" if m.attachment_asset_id else None,
                "created_at": m.created_at,
            }
            for m in sorted(visible_messages, key=lambda x: x.created_at)
        ],
    }


@router.get("/tickets")
def list_my_tickets(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.scalars(
            select(SupportTicket)
            .options(joinedload(SupportTicket.messages))
            .where(SupportTicket.user_id == user.id)
            .order_by(desc(SupportTicket.updated_at))
        )
        .unique()
        .all()
    )
    return [_serialize_ticket_for_customer(t) for t in rows]


@router.post("/tickets", status_code=status.HTTP_201_CREATED)
def create_ticket(
    payload: TicketCreateIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = payload.category if payload.category in TICKET_CATEGORIES else "Other"
    booking_id = None
    if payload.booking_code and payload.booking_code.strip():
        booking = db.scalar(
            select(Booking).where(
                Booking.booking_code == payload.booking_code.strip().upper(),
                Booking.customer_id == user.id,
            )
        )
        if not booking:
            raise HTTPException(status_code=404, detail="Referenced booking not found on your account.")
        booking_id = booking.id

    asset_id = None
    if payload.attachment_base64 and payload.attachment_filename:
        mime = (payload.attachment_mime or "image/png").lower()
        if mime not in ("image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"):
            raise HTTPException(status_code=422, detail="Only PNG, JPG, WEBP, or PDF attachments are permitted.")
        raw_b64 = payload.attachment_base64.split(",", 1)[-1].strip()
        approx_bytes = int(len(raw_b64) * 3 / 4)
        if approx_bytes > 2 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Attachment must be under 2 MB.")
        asset = MediaAsset(
            filename=payload.attachment_filename,
            mime_type=mime,
            size_bytes=approx_bytes,
            data_base64=raw_b64,
            created_by_user_id=user.id,
        )
        db.add(asset)
        db.flush()
        asset_id = asset.id

    code = f"TKT-{secrets.token_hex(3).upper()}"
    while db.scalar(select(SupportTicket.id).where(SupportTicket.ticket_code == code)):
        code = f"TKT-{secrets.token_hex(3).upper()}"

    ticket = SupportTicket(
        ticket_code=code,
        user_id=user.id,
        booking_id=booking_id,
        category=category,
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        priority=payload.priority,
        status="new",
    )
    db.add(ticket)
    db.flush()

    db.add(
        SupportTicketMessage(
            ticket_id=ticket.id,
            sender_user_id=user.id,
            sender_role="customer",
            body=payload.description.strip(),
            is_internal_note=False,
            attachment_asset_id=asset_id,
        )
    )
    db.add(
        AdminNotification(
            category="urgent_support_ticket" if payload.priority == "urgent" else "support_ticket",
            title=f"{'URGENT ' if payload.priority == 'urgent' else ''}Support Ticket {code}",
            message=f"{user.name or user.email}: {payload.subject.strip()}",
            entity_type="support_ticket",
            entity_id=code,
        )
    )
    db.add(
        BusinessActivityEvent(
            event_type="ticket_submitted",
            actor_label=user.name or user.email or user.phone,
            entity_type="support_ticket",
            entity_ref=code,
            status="new",
            metadata_json={"category": category, "priority": payload.priority},
        )
    )
    db.commit()
    created = db.scalar(
        select(SupportTicket)
        .options(joinedload(SupportTicket.messages))
        .where(SupportTicket.id == ticket.id)
    )
    return _serialize_ticket_for_customer(created)


@router.get("/tickets/{ticket_code}")
def get_my_ticket(ticket_code: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = db.scalar(
        select(SupportTicket)
        .options(joinedload(SupportTicket.messages))
        .where(SupportTicket.ticket_code == ticket_code.strip().upper())
    )
    if not t or t.user_id != user.id:
        raise HTTPException(status_code=404, detail="Support ticket not found.")
    return _serialize_ticket_for_customer(t)


@router.post("/tickets/{ticket_code}/reply")
def reply_my_ticket(
    ticket_code: str,
    payload: TicketReplyIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = db.scalar(select(SupportTicket).where(SupportTicket.ticket_code == ticket_code.strip().upper()))
    if not t or t.user_id != user.id:
        raise HTTPException(status_code=404, detail="Support ticket not found.")

    if t.status in ("resolved", "closed"):
        t.status = "open"
        t.reopened_count += 1
    elif t.status == "awaiting_customer":
        t.status = "open"

    db.add(
        SupportTicketMessage(
            ticket_id=t.id,
            sender_user_id=user.id,
            sender_role="customer",
            body=payload.body.strip(),
            is_internal_note=False,
        )
    )
    db.commit()
    updated = db.scalar(
        select(SupportTicket)
        .options(joinedload(SupportTicket.messages))
        .where(SupportTicket.id == t.id)
    )
    return _serialize_ticket_for_customer(updated)
