import secrets
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.email_service import send_booking_cancelled_email, send_booking_confirmation_email
from app.models import (
    Address,
    AdminNotification,
    AppointmentSlot,
    Booking,
    BookingItem,
    BookingStatusHistory,
    City,
    Coupon,
    DeviceIssuePrice,
    DeviceModel,
    ServiceablePincode,
    SiteSetting,
    User,
)
from app.schemas import (
    BookingCancelIn,
    BookingCreateIn,
    BookingOut,
    CouponValidateIn,
    CouponValidateOut,
)
from app.security import get_current_user, get_current_user_optional, utcnow

router = APIRouter(prefix="/bookings", tags=["Bookings"])


def _serialize_booking(b: Booking) -> BookingOut:
    return BookingOut(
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
        customer_phone=b.customer.phone if b.customer else None,
        created_at=b.created_at,
        items=b.items,
        status_history=b.status_history,
    )


def _evaluate_coupon(db: Session, code: str, subtotal: Decimal) -> tuple[Optional[Coupon], Decimal, str]:
    clean_code = code.strip().upper()
    coupon = db.scalar(select(Coupon).where(Coupon.code == clean_code, Coupon.is_active.is_(True)))
    now = utcnow()
    if not coupon:
        return None, Decimal("0.00"), "Coupon code not found."
    if coupon.valid_from > now or coupon.valid_until < now:
        return None, Decimal("0.00"), "Coupon has expired."
    if coupon.used_count >= coupon.usage_limit:
        return None, Decimal("0.00"), "Coupon usage limit reached."
    if subtotal < coupon.min_order_inr:
        return None, Decimal("0.00"), f"Minimum order of ₹{int(coupon.min_order_inr)} required."

    if coupon.discount_type == "percent":
        disc = (subtotal * coupon.discount_value / Decimal("100")).quantize(Decimal("1"))
        if coupon.max_discount_inr is not None:
            disc = min(disc, coupon.max_discount_inr)
    else:
        disc = min(coupon.discount_value, subtotal)

    return coupon, disc, f"Coupon {clean_code} applied (₹{int(disc)} off)."


@router.post("/validate-coupon", response_model=CouponValidateOut)
def validate_coupon(payload: CouponValidateIn, db: Session = Depends(get_db)):
    coupon, discount, msg = _evaluate_coupon(db, payload.code, payload.subtotal_inr)
    return CouponValidateOut(
        valid=coupon is not None,
        code=payload.code.strip().upper(),
        discount_inr=discount,
        message=msg,
    )


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreateIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Idempotency check
    existing = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.items),
            joinedload(Booking.status_history),
            joinedload(Booking.device_model),
            joinedload(Booking.city),
            joinedload(Booking.technician),
            joinedload(Booking.customer),
        )
        .where(Booking.idempotency_key == payload.idempotency_key)
    )
    if existing:
        if existing.customer_id != user.id:
            raise HTTPException(status_code=403, detail="Invalid idempotency key.")
        return _serialize_booking(existing)

    # Check payment method config
    company_setting = db.scalar(select(SiteSetting).where(SiteSetting.key == "company"))
    cfg = company_setting.value_json if company_setting else {}
    if payload.payment_method == "pay_after_service" and not cfg.get("pay_after_service_enabled", True):
        raise HTTPException(status_code=400, detail="Pay after Service is currently disabled.")
    if payload.payment_method == "online_pending" and not cfg.get("online_payment_enabled", False):
        raise HTTPException(status_code=400, detail="Online payment is not enabled yet. Please choose Pay after Service.")

    model = db.scalar(select(DeviceModel).where(DeviceModel.id == payload.device_model_id, DeviceModel.is_active.is_(True)))
    if not model:
        raise HTTPException(status_code=404, detail="Device model not found.")

    city = db.scalar(select(City).where(City.id == payload.city_id, City.is_active.is_(True)))
    if not city:
        raise HTTPException(status_code=404, detail="City not found or inactive.")

    # Verify pincode serviceability
    pin_row = db.scalar(
        select(ServiceablePincode).where(
            ServiceablePincode.pincode == payload.address.pincode.strip(),
            ServiceablePincode.city_id == city.id,
            ServiceablePincode.is_active.is_(True),
        )
    )
    if not pin_row:
        raise HTTPException(
            status_code=400,
            detail=f"Pincode {payload.address.pincode} is not serviceable in {city.name}.",
        )
    if payload.service_mode == "doorstep" and not pin_row.doorstep_supported:
        raise HTTPException(status_code=400, detail="Doorstep service is unavailable for this pincode; please select Pick & Drop.")

    # Lock slot row to prevent double-booking
    slot = db.scalar(
        select(AppointmentSlot)
        .where(AppointmentSlot.id == payload.slot_id, AppointmentSlot.city_id == city.id, AppointmentSlot.is_active.is_(True))
        .with_for_update()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Appointment slot not found.")
    if slot.booked_count >= slot.max_capacity:
        raise HTTPException(status_code=409, detail="Selected appointment slot is now full. Please choose another slot.")

    # Server-side price lookup (never trust client prices)
    unique_issue_ids = list(dict.fromkeys(payload.issue_ids))
    price_rows = db.scalars(
        select(DeviceIssuePrice)
        .options(joinedload(DeviceIssuePrice.repair_issue))
        .where(
            DeviceIssuePrice.device_model_id == model.id,
            DeviceIssuePrice.repair_issue_id.in_(unique_issue_ids),
            DeviceIssuePrice.is_active.is_(True),
            or_(DeviceIssuePrice.city_id.is_(None), DeviceIssuePrice.city_id == city.id),
        )
    ).all()
    by_issue: dict[int, DeviceIssuePrice] = {}
    for pr in price_rows:
        if pr.repair_issue_id not in by_issue or pr.city_id is not None:
            by_issue[pr.repair_issue_id] = pr

    if len(by_issue) != len(unique_issue_ids):
        raise HTTPException(status_code=400, detail="One or more selected repair issues are unavailable for this device.")

    subtotal = sum((pr.sale_price_inr for pr in by_issue.values()), Decimal("0.00"))
    discount = Decimal("0.00")
    applied_coupon: Optional[str] = None
    if payload.coupon_code:
        coupon, discount, msg = _evaluate_coupon(db, payload.coupon_code, subtotal)
        if not coupon:
            raise HTTPException(status_code=400, detail=msg)
        coupon.used_count += 1
        applied_coupon = coupon.code

    total = max(subtotal - discount, Decimal("0.00"))

    # Update customer name only if missing (never overwrite verified email from checkout)
    if not user.name and payload.customer_name:
        user.name = payload.customer_name.strip()

    if payload.save_address:
        addr = Address(
            user_id=user.id,
            label=payload.address.label,
            flat_no=payload.address.flat_no,
            building_name=payload.address.building_name,
            street_address=payload.address.street_address,
            landmark=payload.address.landmark,
            area=payload.address.area,
            city_id=city.id,
            pincode=payload.address.pincode.strip(),
            state=payload.address.state,
            is_default=payload.address.is_default,
        )
        db.add(addr)

    slot.booked_count += 1
    booking_code = f"FS-{secrets.token_hex(3).upper()}"
    booking = Booking(
        booking_code=booking_code,
        idempotency_key=payload.idempotency_key,
        customer_id=user.id,
        city_id=city.id,
        device_model_id=model.id,
        slot_id=slot.id,
        address_snapshot=payload.address.model_dump(),
        pincode=payload.address.pincode.strip(),
        repair_date=slot.slot_date,
        repair_time_label=slot.label,
        service_mode=payload.service_mode,
        payment_method=payload.payment_method,
        payment_status="pending",
        status="confirmed",
        subtotal_inr=subtotal,
        discount_inr=discount,
        coupon_code=applied_coupon,
        total_inr=total,
        customer_notes=payload.customer_notes,
    )
    db.add(booking)
    db.flush()

    for pr in by_issue.values():
        db.add(
            BookingItem(
                booking_id=booking.id,
                repair_issue_id=pr.repair_issue_id,
                issue_name_snapshot=pr.repair_issue.name,
                mrp_inr_snapshot=pr.mrp_inr,
                unit_price_inr_snapshot=pr.sale_price_inr,
                warranty_days_snapshot=pr.repair_issue.warranty_days,
            )
        )

    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=None,
            to_status="confirmed",
            changed_by_user_id=user.id,
            notes="Booking confirmed via FixSure portal.",
        )
    )
    db.add(
        AdminNotification(
            category="booking_created",
            title=f"New Booking {booking.booking_code}",
            message=f"{payload.customer_name.strip()} booked {model.name} for {slot.slot_date}.",
            entity_type="booking",
            entity_id=booking.booking_code,
        )
    )

    db.commit()
    created = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.items),
            joinedload(Booking.status_history),
            joinedload(Booking.device_model),
            joinedload(Booking.city),
            joinedload(Booking.technician),
            joinedload(Booking.customer),
        )
        .where(Booking.id == booking.id)
    )
    recipient_email = (created.address_snapshot or {}).get("customer_email") or user.email
    if recipient_email:
        send_booking_confirmation_email(
            to_email=recipient_email,
            name=(created.address_snapshot or {}).get("customer_name") or user.name or "Customer",
            booking_code=created.booking_code,
            device_name=created.device_model.name if created.device_model else "Device",
            repair_date=str(created.repair_date),
            repair_time=created.repair_time_label,
            total_inr=str(created.total_inr),
            service_mode=created.service_mode,
        )
    return _serialize_booking(created)


@router.get("/mine", response_model=list[BookingOut])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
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
        .where(Booking.customer_id == user.id)
        .order_by(desc(Booking.created_at))
    ).unique().all()
    return [_serialize_booking(b) for b in rows]


@router.get("/{booking_code}", response_model=BookingOut)
def get_booking(
    booking_code: str,
    phone_last4: Optional[str] = Query(default=None, min_length=4, max_length=4),
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    booking = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.items),
            joinedload(Booking.status_history),
            joinedload(Booking.device_model),
            joinedload(Booking.city),
            joinedload(Booking.technician),
            joinedload(Booking.customer),
        )
        .where(Booking.booking_code == booking_code.strip().upper())
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    if user:
        if user.role == "admin":
            return _serialize_booking(booking)
        if user.role == "technician" and booking.technician_id == user.id:
            return _serialize_booking(booking)
        if booking.customer_id == user.id:
            return _serialize_booking(booking)

    if phone_last4 and booking.customer and booking.customer.phone.endswith(phone_last4):
        out = _serialize_booking(booking)
        out.customer_phone = None
        return out

    raise HTTPException(status_code=403, detail="Sign in or provide the last 4 digits of the booking phone number.")


@router.post("/{booking_code}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_code: str,
    payload: BookingCancelIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.items),
            joinedload(Booking.status_history),
            joinedload(Booking.device_model),
            joinedload(Booking.city),
            joinedload(Booking.technician),
            joinedload(Booking.customer),
        )
        .where(Booking.booking_code == booking_code.strip().upper())
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if user.role != "admin" and booking.customer_id != user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings.")
    if booking.status in ("in_progress", "completed", "cancelled"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel a booking that is already {booking.status}.")

    prev_status = booking.status
    booking.status = "cancelled"
    booking.cancellation_reason = payload.reason.strip()
    if booking.slot_id:
        slot = db.get(AppointmentSlot, booking.slot_id)
        if slot and slot.booked_count > 0:
            slot.booked_count -= 1

    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=prev_status,
            to_status="cancelled",
            changed_by_user_id=user.id,
            notes=f"Cancelled: {booking.cancellation_reason}",
        )
    )
    db.add(
        AdminNotification(
            category="booking_cancelled",
            title=f"Booking Cancelled {booking.booking_code}",
            message=f"Reason: {booking.cancellation_reason}",
            entity_type="booking",
            entity_id=booking.booking_code,
        )
    )
    db.commit()
    db.refresh(booking)
    recipient_email = (booking.address_snapshot or {}).get("customer_email") or user.email
    if recipient_email:
        send_booking_cancelled_email(
            to_email=recipient_email,
            name=(booking.address_snapshot or {}).get("customer_name") or user.name or "Customer",
            booking_code=booking.booking_code,
            device_name=booking.device_model.name if booking.device_model else "Device",
            reason=booking.cancellation_reason,
        )
    return _serialize_booking(booking)
