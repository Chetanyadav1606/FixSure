from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.email_service import send_repair_completed_email, send_repair_status_email
from app.models import (
    Booking,
    BookingStatusHistory,
    PaymentRecord,
    RepairDiagnostic,
    TechnicianProfile,
    User,
)
from app.schemas import BookingOut, TechnicianStatusUpdateIn
from app.security import require_roles, utcnow

router = APIRouter(prefix="/technician", tags=["Technician Dashboard"])


def _mask_phone(phone: str) -> str:
    if len(phone) <= 4:
        return "****"
    return f"******{phone[-4:]}"


@router.get("/bookings", response_model=list[BookingOut])
def assigned_bookings(
    user: User = Depends(require_roles("technician", "admin")),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(Booking)
        .options(
            joinedload(Booking.items),
            joinedload(Booking.status_history),
            joinedload(Booking.device_model),
            joinedload(Booking.city),
            joinedload(Booking.technician),
            joinedload(Booking.customer),
        )
        .where(Booking.technician_id == user.id)
        .order_by(desc(Booking.repair_date), desc(Booking.created_at))
    ).unique().all()

    results: list[BookingOut] = []
    for b in rows:
        results.append(
            BookingOut(
                id=b.id,
                booking_code=b.booking_code,
                status=b.status,
                service_mode=b.service_mode,
                payment_method=b.payment_method,
                payment_status=b.payment_status,
                repair_date=b.repair_date,
                repair_time_label=b.repair_time_label,
                pincode=b.pincode,
                address_snapshot=b.address_snapshot,
                subtotal_inr=b.subtotal_inr,
                discount_inr=b.discount_inr,
                coupon_code=b.coupon_code,
                total_inr=b.total_inr,
                customer_notes=b.customer_notes,
                cancellation_reason=b.cancellation_reason,
                device_model_name=b.device_model.name if b.device_model else None,
                city_name=b.city.name if b.city else None,
                technician_name=b.technician.name if b.technician else None,
                customer_name=b.customer.name if b.customer else None,
                # Authorized phone only while active job; masked once completed/cancelled
                customer_phone=(
                    b.customer.phone
                    if (b.customer and b.status in ("assigned", "in_progress"))
                    else (_mask_phone(b.customer.phone) if b.customer else None)
                ),
                created_at=b.created_at,
                items=b.items,
                status_history=b.status_history,
            )
        )
    return results


@router.post("/bookings/{booking_code}/update")
def update_assigned_booking(
    booking_code: str,
    payload: TechnicianStatusUpdateIn,
    user: User = Depends(require_roles("technician", "admin")),
    db: Session = Depends(get_db),
):
    booking = db.scalar(
        select(Booking)
        .options(joinedload(Booking.device_model))
        .where(Booking.booking_code == booking_code.strip().upper())
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if user.role != "admin" and booking.technician_id != user.id:
        raise HTTPException(status_code=403, detail="This booking is not assigned to you.")
    if booking.status in ("cancelled", "completed"):
        raise HTTPException(status_code=400, detail=f"Booking is already {booking.status}.")

    prev = booking.status
    booking.status = payload.status

    diag = db.scalar(select(RepairDiagnostic).where(RepairDiagnostic.booking_id == booking.id))
    if not diag:
        diag = RepairDiagnostic(
            booking_id=booking.id,
            technician_id=user.id,
            checklist_json=payload.checklist_json or {},
            diagnostic_notes=payload.diagnostic_notes,
            parts_used=payload.parts_used,
            completed_at=utcnow() if payload.status == "completed" else None,
        )
        db.add(diag)
    else:
        if payload.checklist_json is not None:
            diag.checklist_json = payload.checklist_json
        if payload.diagnostic_notes is not None:
            diag.diagnostic_notes = payload.diagnostic_notes
        if payload.parts_used is not None:
            diag.parts_used = payload.parts_used
        if payload.status == "completed":
            diag.completed_at = utcnow()

    if payload.status == "completed":
        prof = db.scalar(select(TechnicianProfile).where(TechnicianProfile.user_id == user.id))
        if prof:
            prof.completed_jobs_count += 1
        if payload.mark_paid and booking.payment_status != "paid":
            booking.payment_status = "paid"
            db.add(
                PaymentRecord(
                    booking_id=booking.id,
                    amount_inr=booking.total_inr,
                    method=booking.payment_method,
                    status="paid",
                    reference_no=payload.payment_reference or f"COD-{booking.booking_code}",
                    recorded_by_user_id=user.id,
                )
            )

    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=prev,
            to_status=payload.status,
            changed_by_user_id=user.id,
            notes=payload.notes or f"Updated to {payload.status} by technician.",
        )
    )
    b_code = booking.booking_code
    b_status = booking.status
    b_total = str(booking.total_inr)
    device_name = booking.device_model.name if booking.device_model else "Device"
    customer_user_id = booking.customer_id
    snap = booking.address_snapshot or {}

    db.commit()
    customer_user = db.get(User, customer_user_id) if customer_user_id else None
    recipient_email = snap.get("customer_email") or (customer_user.email if customer_user else None)
    if recipient_email:
        customer_name = snap.get("customer_name") or (customer_user.name if customer_user else None) or "Customer"
        if payload.status == "completed":
            send_repair_completed_email(
                to_email=recipient_email,
                name=customer_name,
                booking_code=b_code,
                device_name=device_name,
                total_inr=b_total,
            )
        else:
            send_repair_status_email(
                to_email=recipient_email,
                name=customer_name,
                booking_code=b_code,
                device_name=device_name,
                new_status=payload.status,
                notes=payload.notes,
            )
    return {"message": "Booking updated.", "booking_code": b_code, "status": b_status}
