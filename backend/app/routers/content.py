from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost, SiteSetting, SupportRequest
from app.schemas import SupportRequestIn

router = APIRouter(prefix="/content", tags=["Content & Configuration"])


DEFAULT_FEATURE_FLAGS = {
    "customer_registration": True,
    "repair_booking": True,
    "guest_enquiries": True,
    "corporate_enquiries": True,
    "support_tickets": True,
    "promotional_banners": True,
    "discount_codes": True,
    "featured_devices": True,
    "warranty_requests": True,
    "pay_after_service": True,
    "online_payment": True,
    "maintenance_banner": False,
}


@router.get("/config")
def get_public_config(db: Session = Depends(get_db)):
    rows = db.scalars(select(SiteSetting)).all()
    data = {r.key: r.value_json for r in rows}
    flags = {**DEFAULT_FEATURE_FLAGS, **(data.get("feature_flags") or {})}
    return {
        "company": data.get("company", {}),
        "testimonials": data.get("testimonials", {"enabled": False, "items": []}),
        "faqs": data.get("faqs", {"items": []}),
        "banners": data.get("banners", {}),
        "announcement": data.get("announcement", {"enabled": False, "text": ""}),
        "policies": data.get("policies", {}),
        "seo": data.get("seo", {}),
        "sections": data.get("sections", {}),
        "feature_flags": flags,
    }


@router.get("/blogs")
def list_blogs(db: Session = Depends(get_db)):
    return db.scalars(
        select(BlogPost).where(BlogPost.is_published.is_(True)).order_by(desc(BlogPost.published_at))
    ).all()


@router.get("/blogs/{slug}")
def get_blog(slug: str, db: Session = Depends(get_db)):
    post = db.scalar(select(BlogPost).where(BlogPost.slug == slug, BlogPost.is_published.is_(True)))
    if not post:
        raise HTTPException(status_code=404, detail="Article not found.")
    return post


@router.post("/contact", status_code=status.HTTP_201_CREATED)
def submit_contact(payload: SupportRequestIn, db: Session = Depends(get_db)):
    flag_row = db.scalar(select(SiteSetting).where(SiteSetting.key == "feature_flags"))
    flags = {**DEFAULT_FEATURE_FLAGS, **(flag_row.value_json if flag_row and isinstance(flag_row.value_json, dict) else {})}
    if not flags.get("guest_enquiries", True):
        raise HTTPException(status_code=503, detail="Guest enquiries are currently paused.")
    req = SupportRequest(
        name=payload.name.strip(),
        email=payload.email.strip() if payload.email else None,
        phone=payload.phone.strip(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
    )
    db.add(req)
    db.commit()
    return {"message": "Thank you. Your message has been received by the FixSure team.", "id": req.id}
