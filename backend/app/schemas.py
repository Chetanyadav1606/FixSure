from datetime import date, datetime, time
from decimal import Decimal
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    phone: str
    name: Optional[str] = None
    email: Optional[str] = None
    role: str
    is_active: bool


class OtpRequestIn(BaseModel):
    phone: str = Field(..., min_length=10, max_length=20)


class OtpVerifyIn(BaseModel):
    phone: str = Field(..., min_length=10, max_length=20)
    otp: str = Field(..., min_length=4, max_length=8)
    name: Optional[str] = None


class ProfileUpdateIn(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    email: Optional[str] = Field(default=None, max_length=180)


class CityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    state: str


class PincodeCheckOut(BaseModel):
    pincode: str
    serviceable: bool
    city_id: Optional[int] = None
    city_name: Optional[str] = None
    area_name: Optional[str] = None
    doorstep_supported: bool = False
    pickup_supported: bool = False
    message: str


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str


class BrandOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    logo_key: str


class DeviceModelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    series: Optional[str] = None
    image_url: Optional[str] = None
    is_popular: bool
    category_id: int
    brand_id: int
    brand_name: Optional[str] = None
    brand_slug: Optional[str] = None
    category_slug: Optional[str] = None


class DeviceIssuePriceOut(BaseModel):
    price_id: int
    issue_id: int
    issue_name: str
    issue_slug: str
    description: Optional[str] = None
    icon_name: str
    estimated_duration_mins: int
    warranty_days: int
    mrp_inr: Decimal
    sale_price_inr: Decimal
    discount_percent: int
    doorstep_available: bool
    pickup_available: bool


class SlotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    city_id: int
    slot_date: date
    start_time: time
    end_time: time
    label: str
    remaining_capacity: int


class AddressIn(BaseModel):
    label: str = Field(default="Home", max_length=60)
    flat_no: str = Field(..., min_length=1, max_length=120)
    building_name: Optional[str] = Field(default=None, max_length=140)
    street_address: str = Field(..., min_length=3, max_length=255)
    landmark: Optional[str] = Field(default=None, max_length=160)
    area: str = Field(..., min_length=2, max_length=140)
    city_id: int
    pincode: str = Field(..., min_length=6, max_length=10)
    state: str = Field(..., min_length=2, max_length=100)
    is_default: bool = False


class AddressOut(AddressIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int


class CouponValidateIn(BaseModel):
    code: str
    subtotal_inr: Decimal


class CouponValidateOut(BaseModel):
    valid: bool
    code: str
    discount_inr: Decimal
    message: str


class BookingCreateIn(BaseModel):
    idempotency_key: str = Field(..., min_length=8, max_length=80)
    device_model_id: int
    issue_ids: list[int] = Field(..., min_length=1)
    city_id: int
    slot_id: int
    service_mode: str = Field(default="doorstep", pattern="^(doorstep|pickup)$")
    payment_method: str = Field(default="pay_after_service", pattern="^(pay_after_service|online_pending)$")
    coupon_code: Optional[str] = None
    customer_name: str = Field(..., min_length=2, max_length=120)
    customer_email: Optional[str] = None
    address: AddressIn
    save_address: bool = True
    customer_notes: Optional[str] = Field(default=None, max_length=500)


class BookingItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    repair_issue_id: int
    issue_name_snapshot: str
    mrp_inr_snapshot: Decimal
    unit_price_inr_snapshot: Decimal
    warranty_days_snapshot: int


class BookingStatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    from_status: Optional[str] = None
    to_status: str
    notes: Optional[str] = None
    created_at: datetime


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    booking_code: str
    status: str
    service_mode: str
    payment_method: str
    payment_status: str
    repair_date: date
    repair_time_label: str
    pincode: str
    address_snapshot: dict[str, Any]
    subtotal_inr: Decimal
    discount_inr: Decimal
    coupon_code: Optional[str] = None
    total_inr: Decimal
    customer_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    device_model_name: Optional[str] = None
    city_name: Optional[str] = None
    technician_name: Optional[str] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    created_at: datetime
    items: list[BookingItemOut] = []
    status_history: list[BookingStatusHistoryOut] = []


class BookingCancelIn(BaseModel):
    reason: str = Field(..., min_length=3, max_length=300)


class SupportRequestIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: Optional[str] = Field(default=None, max_length=180)
    phone: str = Field(..., min_length=10, max_length=20)
    subject: str = Field(default="General Inquiry", max_length=160)
    message: str = Field(..., min_length=5, max_length=2000)
    booking_id: Optional[int] = None


class TechnicianStatusUpdateIn(BaseModel):
    status: str = Field(..., pattern="^(in_progress|completed)$")
    notes: Optional[str] = None
    diagnostic_notes: Optional[str] = None
    parts_used: Optional[str] = None
    checklist_json: Optional[dict[str, Any]] = None
    mark_paid: bool = False
    payment_reference: Optional[str] = None
