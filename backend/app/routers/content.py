from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost, SiteSetting, SupportRequest
from app.schemas import SupportRequestIn
from app.security import enforce_db_rate_limit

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


DEFAULT_HOMEPAGE_MEDIA = {
    "hero_poster_url": "/media/fixsure-hero-poster.webp",
    "hero_video_desktop_url": "/media/fixsure-hero-cinematic-desktop.mp4",
    "hero_video_mobile_url": "/media/fixsure-hero-cinematic-mobile.mp4",
    "hero_video_webm_url": "/media/fixsure-hero-cinematic.webm",
    "hero_autoplay": True,
    "brand_film_enabled": True,
    "brand_film_url": "/media/fixsure-brand-film-60s.mp4",
    "brand_film_thumbnail_url": "/media/fixsure-brand-film-thumbnail.webp",
    "brand_film_vtt_url": "/media/fixsure-brand-film-en.vtt",
    "brand_film_heading": "From Broken to Better.",
    "brand_film_description": "Discover how FixSure brings professional device repair directly to your doorstep.",
    "brand_film_cta_text": "Book My Repair",
    "brand_film_placement": "after_brands",
}


DEFAULT_INTERACTIVE_REPAIR = {
    "enabled": True,
    "eyebrow": "THE FIXSURE TRANSFORMATION",
    "heading": "From Broken to Brilliant.",
    "description": "Experience the difference precision makes.",
    "default_position": 50,
    "show_restore_button": True,
    "cta_text": "Check Screen Replacement Price",
    "cta_href": "/screen-replacement",
    "support_widget_enabled": True,
    "categories": [
        {
            "id": "screen-repair",
            "label": "Screen Repair",
            "description": "Fractured front glass assembly compared against calibrated OLED restoration.",
            "before_image_url": "/devices/phone-damaged.webp",
            "after_image_url": "/devices/phone-restored.webp",
            "mobile_before_url": "/devices/phone-damaged.webp",
            "mobile_after_url": "/devices/phone-restored.webp",
            "cta_href": "/screen-replacement",
        }
    ],
}

DEFAULT_WEBSITE_EXPERIENCE = {
    "intro_enabled": True,
    "intro_duration_ms": 2400,
    "intro_frequency": "once_per_session",
    "emergency_disable_all": False,
    "hero_eyebrow": "PRECISION. CONVENIENCE. CARE.",
    "hero_headline_primary": "Life doesn't stop when your phone breaks.",
    "hero_headline_accent": "Neither do we.",
    "hero_description": "Professional device repairs, delivered directly to your doorstep.",
    "hero_cta_text": "Book My Repair",
    "hero_poster_url": "/media/fixsure-hero-poster.webp",
    "hero_video_desktop_url": "",
    "hero_video_mobile_url": "",
    "animations_enabled": True,
    "animation_intensity": "balanced",
    "hardware_explorer": {
        "enabled": True,
        "eyebrow": "EXPLORE YOUR DEVICE",
        "heading": "Precision Hardware Explorer",
        "description": "Inspect internal smartphone components, common failure symptoms, and applicable FixSure repair services.",
    },
    "section_order": [
        "hero",
        "device_categories",
        "before_after",
        "hardware_explorer",
        "brands_showcase",
        "brand_film",
        "craftsmanship",
        "faq_contact",
    ],
    "section_visibility": {
        "hero": True,
        "device_categories": True,
        "before_after": True,
        "hardware_explorer": True,
        "brands_showcase": True,
        "brand_film": True,
        "craftsmanship": True,
        "faq_contact": True,
    },
}


@router.get("/config")
def get_public_config(db: Session = Depends(get_db)):
    rows = db.scalars(select(SiteSetting)).all()
    data = {r.key: r.value_json for r in rows}
    flags = {**DEFAULT_FEATURE_FLAGS, **(data.get("feature_flags") or {})}
    media = {**DEFAULT_HOMEPAGE_MEDIA, **(data.get("homepage_media") or {})}
    interactive = {**DEFAULT_INTERACTIVE_REPAIR, **(data.get("interactive_repair") or {})}
    wx_raw = data.get("website_experience") or {}
    wx = {
        **DEFAULT_WEBSITE_EXPERIENCE,
        **wx_raw,
        "hardware_explorer": {
            **DEFAULT_WEBSITE_EXPERIENCE["hardware_explorer"],
            **(wx_raw.get("hardware_explorer") or {}),
        },
        "section_visibility": {
            **DEFAULT_WEBSITE_EXPERIENCE["section_visibility"],
            **(wx_raw.get("section_visibility") or {}),
        },
    }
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
        "homepage_media": media,
        "interactive_repair": interactive,
        "website_experience": wx,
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
    enforce_db_rate_limit(db, "/api/v1/content/contact", max_requests=15, window_seconds=60)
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
