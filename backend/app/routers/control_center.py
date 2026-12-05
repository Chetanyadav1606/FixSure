import csv
import io
import secrets
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import (
    AdminNotification,
    AuditLog,
    Booking,
    BookingItem,
    BookingStatusHistory,
    Brand,
    BusinessActivityEvent,
    BusinessExpense,
    City,
    DeviceCategory,
    DeviceIssuePrice,
    DeviceModel,
    Enquiry,
    MediaAsset,
    PaymentRecord,
    RepairIssue,
    SiteSetting,
    SparePart,
    StockMovement,
    User,
)
from app.routers.content import DEFAULT_FEATURE_FLAGS
from app.security import require_super_admin, utcnow, verify_password

router = APIRouter(prefix="/management", tags=["FixSure Control Center Operations"])


def _audit(db: Session, admin: User, action: str, entity_type: str, entity_id: str | int, details: dict | None = None) -> None:
    db.add(
        AuditLog(
            actor_user_id=admin.id,
            actor_role=admin.role,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            details_json=details or {},
        )
    )


# ---------------------------------------------------------------------------
# 1. Spare Parts & Inventory Management
# ---------------------------------------------------------------------------


class SparePartCreateIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    sku: str = Field(..., min_length=2, max_length=64)
    part_category: str = Field(default="Display", max_length=80)
    compatible_models: list[str] = Field(default_factory=list)
    supplier_name: Optional[str] = Field(default=None, max_length=160)
    purchase_cost_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    selling_price_inr: Decimal = Field(default=Decimal("0.00"), ge=0)
    available_stock: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=5, ge=0)


class StockAdjustIn(BaseModel):
    delta: int
    reason: str = Field(..., min_length=2, max_length=200)
    booking_code: Optional[str] = Field(default=None, max_length=24)


@router.get("/inventory")
def list_inventory(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    parts = db.scalars(select(SparePart).order_by(SparePart.name)).all()
    items = []
    low_count = 0
    for p in parts:
        is_low = p.available_stock <= p.low_stock_threshold
        if is_low and p.is_active:
            low_count += 1
        items.append(
            {
                "id": p.id,
                "name": p.name,
                "sku": p.sku,
                "part_category": p.part_category,
                "compatible_models": p.compatible_models_json or [],
                "supplier_name": p.supplier_name,
                "purchase_cost_inr": float(p.purchase_cost_inr),
                "selling_price_inr": float(p.selling_price_inr),
                "available_stock": p.available_stock,
                "reserved_stock": p.reserved_stock,
                "low_stock_threshold": p.low_stock_threshold,
                "is_low_stock": is_low,
                "is_active": p.is_active,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            }
        )
    return {"items": items, "low_stock_count": low_count, "total_skus": len(items)}


@router.post("/inventory", status_code=201)
def create_spare_part(payload: SparePartCreateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    sku_norm = payload.sku.strip().upper()
    if db.scalar(select(SparePart.id).where(SparePart.sku == sku_norm)):
        raise HTTPException(status_code=409, detail="A spare part with this SKU already exists.")
    part = SparePart(
        name=payload.name.strip(),
        sku=sku_norm,
        part_category=payload.part_category.strip(),
        compatible_models_json=payload.compatible_models,
        supplier_name=payload.supplier_name.strip() if payload.supplier_name else None,
        purchase_cost_inr=payload.purchase_cost_inr,
        selling_price_inr=payload.selling_price_inr,
        available_stock=payload.available_stock,
        low_stock_threshold=payload.low_stock_threshold,
    )
    db.add(part)
    db.flush()
    if payload.available_stock > 0:
        db.add(
            StockMovement(
                spare_part_id=part.id,
                delta=payload.available_stock,
                reason="Initial stock entry",
                actor_user_id=admin.id,
            )
        )
    if part.available_stock <= part.low_stock_threshold:
        db.add(
            AdminNotification(
                category="low_stock",
                title=f"Low Stock Alert: {part.name}",
                message=f"SKU {part.sku} has {part.available_stock} units (threshold {part.low_stock_threshold}).",
                entity_type="spare_part",
                entity_id=str(part.id),
            )
        )
    _audit(db, admin, "create_spare_part", "spare_part", part.id, {"sku": part.sku, "stock": part.available_stock})
    db.commit()
    return {"id": part.id, "sku": part.sku}


@router.post("/inventory/{part_id}/adjust")
def adjust_stock(part_id: int, payload: StockAdjustIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    part = db.get(SparePart, part_id)
    if not part:
        raise HTTPException(status_code=404, detail="Spare part not found.")
    new_stock = part.available_stock + payload.delta
    if new_stock < 0:
        raise HTTPException(status_code=400, detail="Available stock cannot become negative.")
    prev = part.available_stock
    part.available_stock = new_stock
    db.add(
        StockMovement(
            spare_part_id=part.id,
            delta=payload.delta,
            reason=payload.reason.strip(),
            booking_code=payload.booking_code.strip() if payload.booking_code else None,
            actor_user_id=admin.id,
        )
    )
    if new_stock <= part.low_stock_threshold:
        db.add(
            AdminNotification(
                category="low_stock",
                title=f"Low Stock Alert: {part.name}",
                message=f"SKU {part.sku} dropped to {new_stock} units.",
                entity_type="spare_part",
                entity_id=str(part.id),
            )
        )
    _audit(db, admin, "adjust_stock", "spare_part", part.id, {"from": prev, "to": new_stock, "reason": payload.reason})
    db.commit()
    return {"id": part.id, "available_stock": part.available_stock, "is_low_stock": part.available_stock <= part.low_stock_threshold}


@router.get("/inventory/{part_id}/movements")
def get_stock_movements(part_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(StockMovement).where(StockMovement.spare_part_id == part_id).order_by(desc(StockMovement.created_at)).limit(50)
    ).all()
    return [
        {
            "id": m.id,
            "delta": m.delta,
            "reason": m.reason,
            "booking_code": m.booking_code,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in rows
    ]


# ---------------------------------------------------------------------------
# 2. Catalog Enhancements: Duplicate, Publish/Draft/Archive, Bulk Pricing, CSV, Media
# ---------------------------------------------------------------------------


@router.post("/models/{model_id}/duplicate", status_code=201)
def duplicate_model(model_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    src = db.get(DeviceModel, model_id)
    if not src:
        raise HTTPException(status_code=404, detail="Source device model not found.")
    suffix = secrets.token_hex(2)
    clone = DeviceModel(
        category_id=src.category_id,
        brand_id=src.brand_id,
        name=f"{src.name} (Copy)",
        slug=f"{src.slug}-copy-{suffix}",
        series=src.series,
        model_number=src.model_number,
        release_year=src.release_year,
        image_url=src.image_url,
        gallery_urls=src.gallery_urls,
        description=src.description,
        seo_title=src.seo_title,
        seo_description=src.seo_description,
        is_popular=False,
        publish_status="draft",
        booking_enabled=False,
        sort_order=src.sort_order + 1,
        is_active=True,
    )
    db.add(clone)
    db.flush()
    prices = db.scalars(select(DeviceIssuePrice).where(DeviceIssuePrice.device_model_id == src.id)).all()
    for p in prices:
        db.add(
            DeviceIssuePrice(
                device_model_id=clone.id,
                repair_issue_id=p.repair_issue_id,
                city_id=p.city_id,
                mrp_inr=p.mrp_inr,
                sale_price_inr=p.sale_price_inr,
                doorstep_available=p.doorstep_available,
                pickup_available=p.pickup_available,
                is_active=p.is_active,
            )
        )
    _audit(db, admin, "duplicate_model", "device_model", clone.id, {"source_id": src.id, "slug": clone.slug})
    db.commit()
    return {"id": clone.id, "name": clone.name, "slug": clone.slug, "publish_status": clone.publish_status}


class ModelStatusIn(BaseModel):
    publish_status: Optional[str] = Field(default=None, pattern="^(draft|published|archived)$")
    booking_enabled: Optional[bool] = None
    is_popular: Optional[bool] = None


@router.patch("/models/{model_id}/status")
def update_model_status(model_id: int, payload: ModelStatusIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    m = db.get(DeviceModel, model_id)
    if not m:
        raise HTTPException(status_code=404, detail="Device model not found.")
    if payload.publish_status is not None:
        m.publish_status = payload.publish_status
        m.is_active = payload.publish_status != "archived"
    if payload.booking_enabled is not None:
        m.booking_enabled = payload.booking_enabled
    if payload.is_popular is not None:
        m.is_popular = payload.is_popular
    _audit(db, admin, "update_model_status", "device_model", m.id, {"publish_status": m.publish_status, "booking_enabled": m.booking_enabled})
    db.commit()
    return {"id": m.id, "publish_status": m.publish_status, "booking_enabled": m.booking_enabled, "is_popular": m.is_popular}


@router.get("/models/export/csv")
def export_models_csv(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(DeviceModel).options(joinedload(DeviceModel.brand), joinedload(DeviceModel.category)).order_by(DeviceModel.sort_order)
    ).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "name", "slug", "category_slug", "brand_slug", "series", "model_number", "release_year", "publish_status", "booking_enabled", "is_popular"])
    for m in rows:
        w.writerow([
            m.id,
            m.name,
            m.slug,
            m.category.slug if m.category else "",
            m.brand.slug if m.brand else "",
            m.series or "",
            m.model_number or "",
            m.release_year or "",
            m.publish_status,
            m.booking_enabled,
            m.is_popular,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fixsure-device-models.csv"},
    )


class BulkPriceUpdateIn(BaseModel):
    repair_issue_id: Optional[int] = None
    brand_id: Optional[int] = None
    percent_change: Optional[float] = Field(default=None, ge=-80, le=200)
    flat_delta_inr: Optional[Decimal] = None


@router.post("/issues/bulk-price-update")
def bulk_update_prices(payload: BulkPriceUpdateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    if payload.percent_change is None and payload.flat_delta_inr is None:
        raise HTTPException(status_code=400, detail="Provide percent_change or flat_delta_inr.")
    stmt = select(DeviceIssuePrice)
    if payload.repair_issue_id:
        stmt = stmt.where(DeviceIssuePrice.repair_issue_id == payload.repair_issue_id)
    if payload.brand_id:
        stmt = stmt.join(DeviceModel, DeviceModel.id == DeviceIssuePrice.device_model_id).where(DeviceModel.brand_id == payload.brand_id)
    rows = db.scalars(stmt).all()
    updated = 0
    for p in rows:
        new_sale = p.sale_price_inr
        if payload.percent_change is not None:
            new_sale = (new_sale * Decimal(str(1 + payload.percent_change / 100))).quantize(Decimal("1"))
        if payload.flat_delta_inr is not None:
            new_sale = new_sale + payload.flat_delta_inr
        if new_sale < Decimal("99"):
            new_sale = Decimal("99")
        p.sale_price_inr = new_sale
        updated += 1
    _audit(db, admin, "bulk_price_update", "device_issue_price", "bulk", {"updated": updated, "percent": payload.percent_change})
    db.commit()
    return {"updated_count": updated}


@router.post("/categories/{cat_id}/archive")
def archive_category(cat_id: int, archive: bool = True, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    c = db.get(DeviceCategory, cat_id)
    if not c:
        raise HTTPException(status_code=404, detail="Category not found.")
    c.is_archived = archive
    if archive:
        c.is_active = False
    _audit(db, admin, "archive_category", "device_category", c.id, {"archived": archive})
    db.commit()
    return {"id": c.id, "is_archived": c.is_archived, "is_active": c.is_active}


@router.get("/media")
def list_media_library(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    assets = db.scalars(select(MediaAsset).order_by(desc(MediaAsset.created_at)).limit(100)).all()
    return [
        {
            "id": a.id,
            "filename": a.filename,
            "mime_type": a.mime_type,
            "url": f"/api/v1/catalog/media/{a.id}",
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in assets
    ]


# ---------------------------------------------------------------------------
# 3. Business Expenses & Financial Export
# ---------------------------------------------------------------------------


class ExpenseCreateIn(BaseModel):
    category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=2, max_length=255)
    amount_inr: Decimal = Field(..., gt=0)
    expense_date: date
    reference_code: Optional[str] = Field(default=None, max_length=64)


@router.get("/finance/expenses")
def list_expenses(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(BusinessExpense).order_by(desc(BusinessExpense.expense_date)).limit(200)).all()
    total = sum(float(r.amount_inr) for r in rows)
    return {
        "total_expenses_inr": round(total, 2),
        "items": [
            {
                "id": r.id,
                "category": r.category,
                "description": r.description,
                "amount_inr": float(r.amount_inr),
                "expense_date": r.expense_date.isoformat(),
                "reference_code": r.reference_code,
            }
            for r in rows
        ],
    }


@router.post("/finance/expenses", status_code=201)
def create_expense(payload: ExpenseCreateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    exp = BusinessExpense(
        category=payload.category.strip(),
        description=payload.description.strip(),
        amount_inr=payload.amount_inr,
        expense_date=payload.expense_date,
        reference_code=payload.reference_code.strip() if payload.reference_code else None,
        actor_user_id=admin.id,
    )
    db.add(exp)
    db.flush()
    _audit(db, admin, "record_expense", "business_expense", exp.id, {"amount_inr": float(exp.amount_inr), "category": exp.category})
    db.commit()
    return {"id": exp.id}


@router.get("/finance/export/csv")
def export_finance_csv(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    payments = db.scalars(select(PaymentRecord).order_by(desc(PaymentRecord.created_at)).limit(500)).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "booking_id", "amount_inr", "method", "status", "reference_no", "created_at"])
    for p in payments:
        w.writerow([
            p.id,
            p.booking_id,
            float(p.amount_inr),
            p.method,
            p.status,
            p.reference_no or "",
            p.created_at.isoformat() if p.created_at else "",
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=fixsure-finance-ledger.csv"},
    )


# ---------------------------------------------------------------------------
# 4. Website Feature Control (with Reauthentication)
# ---------------------------------------------------------------------------


class FeatureFlagsUpdateIn(BaseModel):
    flags: dict[str, bool]
    current_password: str = Field(..., min_length=1, max_length=128)


@router.get("/features")
def get_features(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == "feature_flags"))
    current = {**DEFAULT_FEATURE_FLAGS, **(row.value_json if row and isinstance(row.value_json, dict) else {})}
    return {"flags": current, "updated_at": row.updated_at.isoformat() if row and row.updated_at else None}


@router.put("/features")
def update_features(payload: FeatureFlagsUpdateIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    if not admin.password_hash or not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=403, detail="Reauthentication failed. Enter your current owner password.")
    allowed_keys = set(DEFAULT_FEATURE_FLAGS.keys())
    sanitized = {k: bool(v) for k, v in payload.flags.items() if k in allowed_keys}
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == "feature_flags"))
    prev = dict(row.value_json) if row and isinstance(row.value_json, dict) else dict(DEFAULT_FEATURE_FLAGS)
    merged = {**DEFAULT_FEATURE_FLAGS, **prev, **sanitized}
    if not row:
        row = SiteSetting(key="feature_flags", value_json=merged, updated_by_user_id=admin.id)
        db.add(row)
    else:
        row.value_json = merged
        row.updated_by_user_id = admin.id
    _audit(db, admin, "update_feature_flags", "site_setting", "feature_flags", {"prev": prev, "next": merged})
    db.commit()
    return {"flags": merged}


# ---------------------------------------------------------------------------
# 5. B2B Corporate Lead -> Repair Order Conversion
# ---------------------------------------------------------------------------


@router.post("/enquiries/{enquiry_id}/convert", status_code=201)
def convert_enquiry_to_order(enquiry_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    enq = db.get(Enquiry, enquiry_id)
    if not enq:
        raise HTTPException(status_code=404, detail="Enquiry not found.")
    if enq.converted_booking_code:
        return {"booking_code": enq.converted_booking_code, "already_converted": True}

    city = db.scalar(select(City).where(City.is_active.is_(True)).order_by(City.sort_order))
    model = db.scalar(select(DeviceModel).where(DeviceModel.is_active.is_(True)).order_by(DeviceModel.sort_order))
    if not city or not model:
        raise HTTPException(status_code=400, detail="Active city and device model required to convert lead.")

    # Find or link customer user by email if present
    cust = db.scalar(select(User).where(User.email == enq.email.lower())) if enq.email else None
    customer_id = cust.id if cust else admin.id
    total = enq.quotation_amount_inr or Decimal("0.00")
    code = f"FXB2B{secrets.token_hex(3).upper()}"
    booking = Booking(
        booking_code=code,
        user_id=customer_id,
        device_model_id=model.id,
        city_id=city.id,
        service_mode="pickup",
        status="confirmed",
        payment_method="pay_after_service",
        payment_status="pending",
        customer_name=enq.company_name or enq.name,
        customer_phone=enq.phone or admin.phone,
        address_snapshot={
            "label": "Corporate",
            "street_address": enq.service_location or "Corporate Office",
            "area": enq.service_location or city.name,
            "pincode": "400001",
            "state": city.state,
        },
        issue_notes=f"Converted from B2B Lead {enq.reference_code}: {enq.device_types or ''} ({enq.device_count or 1} devices). {enq.message[:200]}",
        subtotal_inr=total,
        discount_inr=Decimal("0.00"),
        total_inr=total,
    )
    db.add(booking)
    db.flush()
    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=None,
            to_status="confirmed",
            changed_by_user_id=admin.id,
            notes=f"Converted from corporate enquiry {enq.reference_code}",
        )
    )
    enq.converted_booking_code = code
    enq.lead_stage = "converted"
    enq.status = "resolved"
    db.add(
        BusinessActivityEvent(
            event_type="b2b_converted",
            title=f"Corporate Lead Converted: {enq.company_name or enq.name}",
            description=f"Order {code} created from {enq.reference_code}.",
            actor_user_id=admin.id,
            entity_type="booking",
            entity_id=code,
        )
    )
    _audit(db, admin, "convert_b2b_lead", "enquiry", enq.id, {"booking_code": code})
    db.commit()
    return {"booking_code": code, "enquiry_id": enq.id}
