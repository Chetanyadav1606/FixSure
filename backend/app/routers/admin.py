from datetime import date, datetime, time, timezone
from decimal import Decimal
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    AppointmentSlot,
    AuditLog,
    BlogPost,
    Booking,
    BookingStatusHistory,
    Brand,
    City,
    Coupon,
    DeviceCategory,
    DeviceIssuePrice,
    DeviceModel,
    PaymentRecord,
    RepairIssue,
    ServiceablePincode,
    SiteSetting,
    SupportRequest,
    TechnicianProfile,
    User,
)
from app.schemas import BookingOut
from app.security import normalize_phone, require_roles

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


def _log_audit(db: Session, actor: User, action: str, entity_type: str, entity_id: str | int, details: dict | None = None):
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


@router.get("/overview")
def overview(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    total_bookings = db.scalar(select(func.count(Booking.id))) or 0
    pending_assignments = db.scalar(
        select(func.count(Booking.id)).where(Booking.technician_id.is_(None), Booking.status == "confirmed")
    ) or 0
    completed_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.status == "completed")) or 0
    total_revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(Booking.status != "cancelled")
    ) or Decimal("0.00")
    total_customers = db.scalar(select(func.count(User.id)).where(User.role == "customer")) or 0
    active_technicians = db.scalar(
        select(func.count(TechnicianProfile.id)).where(TechnicianProfile.is_available.is_(True))
    ) or 0
    open_support = db.scalar(select(func.count(SupportRequest.id)).where(SupportRequest.status == "open")) or 0
    return {
        "total_bookings": total_bookings,
        "pending_assignments": pending_assignments,
        "completed_bookings": completed_bookings,
        "total_revenue_inr": float(total_revenue),
        "total_customers": total_customers,
        "active_technicians": active_technicians,
        "open_support_requests": open_support,
    }


@router.get("/bookings", response_model=list[BookingOut])
def list_all_bookings(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    limit: int = Query(default=50, le=200),
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    stmt = select(Booking).options(
        joinedload(Booking.items),
        joinedload(Booking.status_history),
        joinedload(Booking.device_model),
        joinedload(Booking.city),
        joinedload(Booking.technician),
        joinedload(Booking.customer),
    )
    if status_filter:
        stmt = stmt.where(Booking.status == status_filter)
    rows = db.scalars(stmt.order_by(desc(Booking.created_at)).limit(limit)).unique().all()
    return [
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
            customer_phone=b.customer.phone if b.customer else None,
            created_at=b.created_at,
            items=b.items,
            status_history=b.status_history,
        )
        for b in rows
    ]


class AssignTechIn(BaseModel):
    technician_user_id: int


@router.post("/bookings/{booking_id}/assign")
def assign_technician(
    booking_id: int,
    payload: AssignTechIn,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    booking = db.get(Booking, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    tech = db.get(User, payload.technician_user_id)
    if not tech or tech.role != "technician":
        raise HTTPException(status_code=404, detail="Technician not found.")
    prev = booking.status
    booking.technician_id = tech.id
    if booking.status in ("pending", "confirmed"):
        booking.status = "assigned"
    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=prev,
            to_status=booking.status,
            changed_by_user_id=admin.id,
            notes=f"Assigned technician: {tech.name or tech.phone}",
        )
    )
    _log_audit(db, admin, "assign_technician", "booking", booking.booking_code, {"technician_id": tech.id})
    db.commit()
    return {"message": "Technician assigned.", "booking_code": booking.booking_code, "status": booking.status}


@router.get("/customers")
def list_customers(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return db.scalars(select(User).where(User.role == "customer").order_by(desc(User.created_at)).limit(200)).all()


@router.get("/technicians")
def list_technicians(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(TechnicianProfile).options(joinedload(TechnicianProfile.user), joinedload(TechnicianProfile.city))
    ).all()
    return [
        {
            "id": tp.id,
            "user_id": tp.user_id,
            "name": tp.user.name,
            "phone": tp.user.phone,
            "employee_code": tp.employee_code,
            "city_id": tp.city_id,
            "city_name": tp.city.name,
            "specialties": tp.specialties,
            "is_available": tp.is_available,
            "completed_jobs_count": tp.completed_jobs_count,
        }
        for tp in rows
    ]


class TechnicianCreateIn(BaseModel):
    phone: str
    name: str
    email: Optional[str] = None
    employee_code: str
    city_id: int
    specialties: str = "Smartphones & Tablets"


@router.post("/technicians", status_code=status.HTTP_201_CREATED)
def create_technician(
    payload: TechnicianCreateIn,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    phone = normalize_phone(payload.phone)
    user = db.scalar(select(User).where(User.phone == phone))
    if not user:
        user = User(phone=phone, name=payload.name, email=payload.email, role="technician")
        db.add(user)
        db.flush()
    else:
        user.role = "technician"
        user.name = payload.name
    prof = TechnicianProfile(
        user_id=user.id,
        employee_code=payload.employee_code.strip().upper(),
        city_id=payload.city_id,
        specialties=payload.specialties,
    )
    db.add(prof)
    _log_audit(db, admin, "create_technician", "technician", prof.employee_code)
    db.commit()
    return {"message": "Technician created.", "user_id": user.id}


# --- Catalog & Pricing CRUD ---
class CategoryIn(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str = "smartphone"


@router.post("/categories", status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    cat = DeviceCategory(**payload.model_dump())
    db.add(cat)
    _log_audit(db, admin, "create_category", "category", payload.slug)
    db.commit()
    db.refresh(cat)
    return cat


class BrandIn(BaseModel):
    name: str
    slug: str
    logo_key: str


@router.post("/brands", status_code=status.HTTP_201_CREATED)
def create_brand(payload: BrandIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    brand = Brand(**payload.model_dump())
    db.add(brand)
    _log_audit(db, admin, "create_brand", "brand", payload.slug)
    db.commit()
    db.refresh(brand)
    return brand


class ModelIn(BaseModel):
    category_id: int
    brand_id: int
    name: str
    slug: str
    series: Optional[str] = None
    is_popular: bool = False


@router.post("/models", status_code=status.HTTP_201_CREATED)
def create_model(payload: ModelIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    m = DeviceModel(**payload.model_dump())
    db.add(m)
    _log_audit(db, admin, "create_model", "device_model", payload.slug)
    db.commit()
    db.refresh(m)
    return m


class PriceUpsertIn(BaseModel):
    device_model_id: int
    repair_issue_id: int
    mrp_inr: Decimal
    sale_price_inr: Decimal
    doorstep_available: bool = True
    pickup_available: bool = False


@router.post("/prices")
def upsert_price(payload: PriceUpsertIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    existing = db.scalar(
        select(DeviceIssuePrice).where(
            DeviceIssuePrice.device_model_id == payload.device_model_id,
            DeviceIssuePrice.repair_issue_id == payload.repair_issue_id,
            DeviceIssuePrice.city_id.is_(None),
        )
    )
    if existing:
        existing.mrp_inr = payload.mrp_inr
        existing.sale_price_inr = payload.sale_price_inr
        existing.doorstep_available = payload.doorstep_available
        existing.pickup_available = payload.pickup_available
        row = existing
    else:
        row = DeviceIssuePrice(**payload.model_dump(), city_id=None)
        db.add(row)
    _log_audit(db, admin, "upsert_price", "device_issue_price", f"{payload.device_model_id}:{payload.repair_issue_id}")
    db.commit()
    db.refresh(row)
    return row


# --- Cities, Pincodes, Slots, Coupons ---
class CityIn(BaseModel):
    name: str
    slug: str
    state: str


@router.post("/cities", status_code=status.HTTP_201_CREATED)
def create_city(payload: CityIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    c = City(**payload.model_dump())
    db.add(c)
    _log_audit(db, admin, "create_city", "city", payload.slug)
    db.commit()
    db.refresh(c)
    return c


class PincodeIn(BaseModel):
    city_id: int
    pincode: str
    area_name: str
    doorstep_supported: bool = True
    pickup_supported: bool = True


@router.get("/pincodes")
def list_pincodes(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    rows = db.scalars(select(ServiceablePincode).options(joinedload(ServiceablePincode.city)).limit(200)).all()
    return [
        {
            "id": p.id,
            "city_id": p.city_id,
            "city_name": p.city.name,
            "pincode": p.pincode,
            "area_name": p.area_name,
            "doorstep_supported": p.doorstep_supported,
            "pickup_supported": p.pickup_supported,
            "is_active": p.is_active,
        }
        for p in rows
    ]


@router.post("/pincodes", status_code=status.HTTP_201_CREATED)
def create_pincode(payload: PincodeIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    pin = ServiceablePincode(**payload.model_dump())
    db.add(pin)
    _log_audit(db, admin, "create_pincode", "serviceable_pincode", payload.pincode)
    db.commit()
    db.refresh(pin)
    return pin


class SlotIn(BaseModel):
    city_id: int
    slot_date: date
    start_time: time
    end_time: time
    label: str
    max_capacity: int = 5


@router.post("/slots", status_code=status.HTTP_201_CREATED)
def create_slot(payload: SlotIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    s = AppointmentSlot(**payload.model_dump())
    db.add(s)
    _log_audit(db, admin, "create_slot", "appointment_slot", f"{payload.city_id}:{payload.slot_date}:{payload.label}")
    db.commit()
    db.refresh(s)
    return s


@router.get("/coupons")
def list_coupons(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return db.scalars(select(Coupon).order_by(desc(Coupon.id))).all()


class CouponIn(BaseModel):
    code: str
    description: str
    discount_type: str = "flat"
    discount_value: Decimal
    min_order_inr: Decimal = Decimal("0.00")
    max_discount_inr: Optional[Decimal] = None
    valid_from: datetime
    valid_until: datetime
    usage_limit: int = 500


@router.post("/coupons", status_code=status.HTTP_201_CREATED)
def create_coupon(payload: CouponIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    data = payload.model_dump()
    data["code"] = data["code"].strip().upper()
    c = Coupon(**data)
    db.add(c)
    _log_audit(db, admin, "create_coupon", "coupon", data["code"])
    db.commit()
    db.refresh(c)
    return c


class BlogIn(BaseModel):
    title: str
    slug: str
    excerpt: str
    content_md: str
    category: str = "Device Care"


@router.post("/blogs", status_code=status.HTTP_201_CREATED)
def create_blog(payload: BlogIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    post = BlogPost(**payload.model_dump(), is_published=True, published_at=datetime.now(timezone.utc))
    db.add(post)
    _log_audit(db, admin, "create_blog", "blog_post", payload.slug)
    db.commit()
    db.refresh(post)
    return post


class SettingUpdateIn(BaseModel):
    key: str
    value_json: dict[str, Any]


@router.put("/settings")
def update_setting(payload: SettingUpdateIn, admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == payload.key))
    if not row:
        row = SiteSetting(key=payload.key, value_json=payload.value_json, updated_by_user_id=admin.id)
        db.add(row)
    else:
        row.value_json = payload.value_json
        row.updated_by_user_id = admin.id
    _log_audit(db, admin, "update_setting", "site_setting", payload.key)
    db.commit()
    return {"message": "Setting updated.", "key": payload.key}


@router.get("/support-requests")
def list_support_requests(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return db.scalars(select(SupportRequest).order_by(desc(SupportRequest.created_at)).limit(100)).all()


@router.get("/payments")
def list_payments(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return db.scalars(select(PaymentRecord).order_by(desc(PaymentRecord.created_at)).limit(100)).all()


@router.get("/audit-logs")
def list_audit_logs(admin: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return db.scalars(select(AuditLog).order_by(desc(AuditLog.created_at)).limit(150)).all()
