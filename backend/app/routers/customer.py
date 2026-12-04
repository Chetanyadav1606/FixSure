from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Address, City, SupportRequest, User
from app.schemas import AddressIn, AddressOut, SupportRequestIn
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


@router.delete("/addresses/{address_id}")
def delete_address(address_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.get(Address, address_id)
    if not addr or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found.")
    db.delete(addr)
    db.commit()
    return {"message": "Address removed."}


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
