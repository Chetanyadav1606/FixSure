import base64
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Brand, DeviceCategory, DeviceIssuePrice, DeviceModel, MediaAsset, RepairIssue
from app.schemas import BrandOut, CategoryOut, DeviceIssuePriceOut, DeviceModelOut

router = APIRouter(prefix="/catalog", tags=["Catalog"])


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300"
    return db.scalars(
        select(DeviceCategory)
        .where(DeviceCategory.is_active.is_(True), DeviceCategory.is_archived.is_(False))
        .order_by(DeviceCategory.sort_order)
    ).all()


@router.get("/brands", response_model=list[BrandOut])
def list_brands(response: Response, category_slug: Optional[str] = None, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300"
    if not category_slug:
        return db.scalars(
            select(Brand).where(Brand.is_active.is_(True), Brand.is_archived.is_(False)).order_by(Brand.sort_order)
        ).all()

    brand_ids_subq = (
        select(DeviceModel.brand_id)
        .join(DeviceCategory, DeviceCategory.id == DeviceModel.category_id)
        .where(
            DeviceCategory.slug == category_slug,
            DeviceModel.is_active.is_(True),
            DeviceModel.publish_status == "published",
        )
        .distinct()
    )
    stmt = (
        select(Brand)
        .where(
            Brand.id.in_(brand_ids_subq),
            Brand.is_active.is_(True),
            Brand.is_archived.is_(False),
        )
        .order_by(Brand.sort_order)
    )
    brands = db.scalars(stmt).all()
    if not brands:
        return db.scalars(
            select(Brand).where(Brand.is_active.is_(True), Brand.is_archived.is_(False)).order_by(Brand.sort_order)
        ).all()
    return brands


@router.get("/models", response_model=list[DeviceModelOut])
def list_models(
    category_slug: Optional[str] = None,
    brand_slug: Optional[str] = None,
    series: Optional[str] = None,
    q: Optional[str] = None,
    popular_only: bool = False,
    limit: int = Query(default=60, le=200),
    db: Session = Depends(get_db),
):
    stmt = (
        select(DeviceModel)
        .options(joinedload(DeviceModel.brand), joinedload(DeviceModel.category))
        .where(DeviceModel.is_active.is_(True), DeviceModel.publish_status == "published")
    )
    if category_slug:
        stmt = stmt.join(DeviceCategory, DeviceCategory.id == DeviceModel.category_id).where(DeviceCategory.slug == category_slug)
    if brand_slug:
        stmt = stmt.join(Brand, Brand.id == DeviceModel.brand_id).where(Brand.slug == brand_slug)
    if series:
        stmt = stmt.where(DeviceModel.series == series)
    if popular_only:
        stmt = stmt.where(DeviceModel.is_popular.is_(True))
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(DeviceModel.name.ilike(pattern), DeviceModel.series.ilike(pattern)))

    rows = db.scalars(stmt.order_by(DeviceModel.sort_order).limit(limit)).all()
    return [
        DeviceModelOut(
            id=m.id,
            name=m.name,
            slug=m.slug,
            series=m.series,
            image_url=m.image_url,
            is_popular=m.is_popular,
            category_id=m.category_id,
            brand_id=m.brand_id,
            brand_name=m.brand.name if m.brand else None,
            brand_slug=m.brand.slug if m.brand else None,
            category_slug=m.category.slug if m.category else None,
        )
        for m in rows
    ]


@router.get("/search", response_model=list[DeviceModelOut])
def search_devices(q: str = Query(..., min_length=1, max_length=80), db: Session = Depends(get_db)):
    return list_models(q=q, limit=12, db=db)


@router.get("/models/{slug}")
def get_model_detail(slug: str, city_id: Optional[int] = None, db: Session = Depends(get_db)):
    model = db.scalar(
        select(DeviceModel)
        .options(joinedload(DeviceModel.brand), joinedload(DeviceModel.category))
        .where(
            DeviceModel.slug == slug,
            DeviceModel.is_active.is_(True),
            DeviceModel.publish_status == "published",
        )
    )
    if not model:
        raise HTTPException(status_code=404, detail="Device model not found.")

    prices = db.scalars(
        select(DeviceIssuePrice)
        .options(joinedload(DeviceIssuePrice.repair_issue))
        .where(
            DeviceIssuePrice.device_model_id == model.id,
            DeviceIssuePrice.is_active.is_(True),
            or_(DeviceIssuePrice.city_id.is_(None), DeviceIssuePrice.city_id == city_id)
            if city_id
            else DeviceIssuePrice.city_id.is_(None),
        )
    ).all()

    # Prefer city override if both global & city exist
    by_issue: dict[int, DeviceIssuePrice] = {}
    for p in prices:
        existing = by_issue.get(p.repair_issue_id)
        if not existing or (p.city_id is not None):
            by_issue[p.repair_issue_id] = p

    from app.security import utcnow

    now = utcnow()
    issues_out: list[DeviceIssuePriceOut] = []
    for p in sorted(by_issue.values(), key=lambda x: x.repair_issue.sort_order):
        ri = p.repair_issue
        effective_sale = p.sale_price_inr
        if p.promo_price_inr is not None:
            starts_ok = p.promo_starts_at is None or p.promo_starts_at <= now
            ends_ok = p.promo_ends_at is None or p.promo_ends_at >= now
            if starts_ok and ends_ok:
                effective_sale = p.promo_price_inr
        discount_pct = 0
        if p.mrp_inr > effective_sale and p.mrp_inr > 0:
            discount_pct = int(round(((p.mrp_inr - effective_sale) / p.mrp_inr) * 100))
        issues_out.append(
            DeviceIssuePriceOut(
                price_id=p.id,
                issue_id=ri.id,
                issue_name=ri.name,
                issue_slug=ri.slug,
                description=ri.description,
                icon_name=ri.icon_name,
                estimated_duration_mins=ri.estimated_duration_mins,
                warranty_days=ri.warranty_days,
                mrp_inr=p.mrp_inr,
                sale_price_inr=effective_sale,
                discount_percent=discount_pct,
                doorstep_available=p.doorstep_available,
                pickup_available=p.pickup_available,
            )
        )

    return {
        "model": DeviceModelOut(
            id=model.id,
            name=model.name,
            slug=model.slug,
            series=model.series,
            image_url=model.image_url,
            is_popular=model.is_popular,
            category_id=model.category_id,
            brand_id=model.brand_id,
            brand_name=model.brand.name if model.brand else None,
            brand_slug=model.brand.slug if model.brand else None,
            category_slug=model.category.slug if model.category else None,
        ),
        "issues": issues_out,
    }


@router.get("/issues")
def list_repair_issues(db: Session = Depends(get_db)):
    return db.scalars(select(RepairIssue).where(RepairIssue.is_active.is_(True)).order_by(RepairIssue.sort_order)).all()


@router.get("/media/{asset_id}")
def get_media_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.get(MediaAsset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Media asset not found.")
    raw = base64.b64decode(asset.data_base64)
    return Response(
        content=raw,
        media_type=asset.mime_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
