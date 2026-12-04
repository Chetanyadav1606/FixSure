from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import AppointmentSlot, City, ServiceablePincode
from app.schemas import CityOut, PincodeCheckOut, SlotOut

router = APIRouter(prefix="/locations", tags=["Locations & Slots"])


@router.get("/cities", response_model=list[CityOut])
def list_cities(db: Session = Depends(get_db)):
    return db.scalars(select(City).where(City.is_active.is_(True)).order_by(City.sort_order)).all()


@router.get("/pincodes/{pincode}/check", response_model=PincodeCheckOut)
def check_pincode(pincode: str, db: Session = Depends(get_db)):
    pin = pincode.strip()
    record = db.scalar(
        select(ServiceablePincode)
        .options(joinedload(ServiceablePincode.city))
        .where(ServiceablePincode.pincode == pin, ServiceablePincode.is_active.is_(True))
    )
    if not record or not record.city.is_active:
        return PincodeCheckOut(
            pincode=pin,
            serviceable=False,
            message="This pincode is not currently covered for doorstep service.",
        )
    return PincodeCheckOut(
        pincode=pin,
        serviceable=True,
        city_id=record.city_id,
        city_name=record.city.name,
        area_name=record.area_name,
        doorstep_supported=record.doorstep_supported,
        pickup_supported=record.pickup_supported,
        message=f"Serviceable in {record.area_name}, {record.city.name}.",
    )


@router.get("/slots", response_model=list[SlotOut])
def list_available_slots(
    city_id: int,
    slot_date: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = select(AppointmentSlot).where(
        AppointmentSlot.city_id == city_id,
        AppointmentSlot.is_active.is_(True),
        AppointmentSlot.booked_count < AppointmentSlot.max_capacity,
        AppointmentSlot.slot_date >= (slot_date or date.today()),
    )
    if slot_date:
        stmt = stmt.where(AppointmentSlot.slot_date == slot_date)

    slots = db.scalars(stmt.order_by(AppointmentSlot.slot_date, AppointmentSlot.start_time).limit(28)).all()
    return [
        SlotOut(
            id=s.id,
            city_id=s.city_id,
            slot_date=s.slot_date,
            start_time=s.start_time,
            end_time=s.end_time,
            label=s.label,
            remaining_capacity=max(s.max_capacity - s.booked_count, 0),
        )
        for s in slots
    ]
