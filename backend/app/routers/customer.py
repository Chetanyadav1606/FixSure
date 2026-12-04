from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Address, Booking, City, CustomerDevice, SupportRequest, User
from app.schemas import (
    AddressIn,
    AddressOut,
    CustomerDeviceIn,
    CustomerDeviceOut,
    SupportRequestIn,
)
from app.security import get_current_user

router = APIRouter(prefix="/customer", tags=["Customer Dashboard"])


@router.get("/addresses", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Address).where(Address.user_id == user.id).order_by(desc(Address.created_at))).all()


@router.post("/addresses", response_model=AddressOut, status_code=status.HTTP_201_CREATED)
def create_address(payload: AddressIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    city = db.get(City, payload.city_id)
    if not city:
        raise HTTPException(status_code=404, detail="City not found.")
    addr = Address(user_id=user.id, **payload.model_dump())
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.patch("/addresses/{address_id}", response_model=AddressOut)
def update_address(
    address_id: int,
    payload: AddressIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    addr = db.get(Address, address_id)
    if not addr or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found.")
    city = db.get(City, payload.city_id)
    if not city:
        raise HTTPException(status_code=404, detail="City not found.")
    for k, v in payload.model_dump().items():
        setattr(addr, k, v)
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/addresses/{address_id}")
def delete_address(address_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.get(Address, address_id)
    if not addr or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found.")
    db.delete(addr)
    db.commit()
    return {"message": "Address removed."}


@router.get("/devices", response_model=list[CustomerDeviceOut])
def list_devices(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(CustomerDevice).where(CustomerDevice.user_id == user.id).order_by(desc(CustomerDevice.created_at))
    ).all()


@router.post("/devices", response_model=CustomerDeviceOut, status_code=status.HTTP_201_CREATED)
def add_device(payload: CustomerDeviceIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dev = CustomerDevice(user_id=user.id, **payload.model_dump())
    db.add(dev)
    db.commit()
    db.refresh(dev)
    return dev


@router.delete("/devices/{device_id}")
def delete_device(device_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dev = db.get(CustomerDevice, device_id)
    if not dev or dev.user_id != user.id:
        raise HTTPException(status_code=404, detail="Device not found.")
    db.delete(dev)
    db.commit()
    return {"message": "Device removed."}


@router.get("/warranties")
def list_warranties(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    bookings = db.scalars(
        select(Booking)
        .options(joinedload(Booking.items), joinedload(Booking.device_model))
        .where(Booking.customer_id == user.id, Booking.status == "completed")
        .order_by(desc(Booking.repair_date))
    ).unique().all()

    today = date.today()
    warranties = []
    for b in bookings:
        for item in b.items:
            if item.warranty_days_snapshot <= 0:
                continue
            expires_on = b.repair_date + timedelta(days=item.warranty_days_snapshot)
            warranties.append(
                {
                    "booking_code": b.booking_code,
                    "device_model_name": b.device_model.name if b.device_model else "Device",
                    "issue_name": item.issue_name_snapshot,
                    "warranty_days": item.warranty_days_snapshot,
                    "service_date": b.repair_date.isoformat(),
                    "expires_on": expires_on.isoformat(),
                    "is_active": expires_on >= today,
                }
            )
    return warranties


@router.get("/support")
def list_my_support(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(SupportRequest).where(SupportRequest.user_id == user.id).order_by(desc(SupportRequest.created_at))
    ).all()


@router.post("/support", status_code=status.HTTP_201_CREATED)
def create_my_support(payload: SupportRequestIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    req = SupportRequest(
        user_id=user.id,
        booking_id=payload.booking_id,
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        subject=payload.subject,
        message=payload.message,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req
