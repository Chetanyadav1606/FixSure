import base64
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select, text
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost, CustomerReview, MediaAsset, SiteSetting, SupportRequest
from app.schemas import SupportRequestIn
from app.security import enforce_db_rate_limit

router = APIRouter(prefix="/content", tags=["Content & Configuration"])
_content_schema_synced = False


def _ensure_content_schema(db: Session) -> None:
    global _content_schema_synced
    if _content_schema_synced:
        return
    db.execute(text("ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(500)"))
    db.execute(text("ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS video_url VARCHAR(500)"))
    db.execute(
        text(
            """
            CREATE TABLE IF NOT EXISTS customer_reviews (
                id SERIAL PRIMARY KEY,
                author_name VARCHAR(120) NOT NULL,
                city VARCHAR(100),
                device_name VARCHAR(140),
                rating INTEGER NOT NULL DEFAULT 5,
                title VARCHAR(160),
                body TEXT NOT NULL,
                media_items JSON,
                is_approved BOOLEAN NOT NULL DEFAULT TRUE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
    )
    db.commit()
    _content_schema_synced = True


RICH_BLOG_POSTS = [
    {
        "title": "What Happens During a FixSure Doorstep Screen Replacement",
        "slug": "doorstep-screen-replacement-walkthrough",
        "category": "Doorstep Care",
        "cover_image_url": "/brand/doorstep-technician-hero.webp",
        "video_url": "/media/fixsure-brand-film-60s.mp4",
        "excerpt": "A transparent step-by-step look at how a FixSure technician arrives at your doorstep, inspects your phone on an ESD-safe mat, and calibrates your new OLED display.",
        "content_md": (
            "1. Pre-Repair Inspection: Before opening your device, our technician checks touch response, Face ID / fingerprint alignment, camera lenses, and battery health with you.\n\n"
            "2. ESD-Safe Disassembly: Work is performed on a grounded anti-static mat using precision pentalobe and tri-point drivers.\n\n"
            "3. Factory Seal & Display Calibration: The replacement OLED assembly is seated with fresh adhesive and tested for brightness, True Tone/color uniformity, and multi-touch responsiveness.\n\n"
            "4. Pay After Verification: You inspect every function on your restored device before completing payment."
        ),
    },
    {
        "title": "Inside Your Smartphone: OLED, Camera, Battery & Logic Board Care",
        "slug": "inside-your-smartphone-hardware-guide",
        "category": "Hardware Engineering",
        "cover_image_url": "/devices/phone-exploded-studio.jpg",
        "video_url": None,
        "excerpt": "Understanding how internal modules interact—and why isolated component replacement saves money without compromising reliability.",
        "content_md": (
            "Modern flagship phones pack multi-layer logic boards, high-cycle lithium-ion cells, optical-stabilized cameras, and flexible OLED panels into millimeter-thin titanium chassis.\n\n"
            "Replacing only the damaged module—whether a swollen battery, cracked sapphire lens, or worn USB-C flex—keeps your original motherboard and personal data untouched."
        ),
    },
    {
        "title": "Cracked Glass vs. Damaged OLED: How to Know What Needs Replacement",
        "slug": "cracked-glass-vs-damaged-oled",
        "category": "Display Guide",
        "cover_image_url": "/devices/phone-damaged.webp",
        "video_url": None,
        "excerpt": "Hairline surface cracks, green vertical lines, and dead touch zones each point to different display layers. Here is how technicians diagnose them.",
        "content_md": (
            "If your screen shows black ink spots, flickering, green/pink lines, or unresponsive touch areas, the underlying OLED matrix or digitizer is damaged and requires a full display assembly replacement.\n\n"
            "Always back up your data if touch still responds, and avoid pressing on cracked areas to prevent further pressure on the OLED panel."
        ),
    },
    {
        "title": "MacBook & Tablet Care: Battery Health, Display & USB-C Diagnostics",
        "slug": "macbook-and-tablet-care-guide",
        "category": "Laptop & Tablet",
        "cover_image_url": "/devices/macbook-studio.webp",
        "video_url": None,
        "excerpt": "Key warning signs of battery degradation, USB-C charging controller wear, and display flex fatigue on modern laptops and tablets.",
        "content_md": (
            "Sudden shutdowns at 20–30% charge, warm palm rests, or loose USB-C ports are early indicators of battery cell aging or port flex wear.\n\n"
            "Structured diagnostics isolate whether a laptop needs a battery swap, a USB-C board replacement, or logic-board level inspection."
        ),
    },
    {
        "title": "FixSure Warranty & Pay-After-Service Policy Explained",
        "slug": "fixsure-warranty-and-pay-after-service",
        "category": "Customer Policy",
        "cover_image_url": "/devices/phone-restored.webp",
        "video_url": None,
        "excerpt": "Clear breakdown of FixSure's 90-day screen & battery warranty, 30-day port warranty, and how Pay After Service protects you.",
        "content_md": (
            "Every FixSure repair displays its itemized price and applicable warranty before you book: 90 days on screen and battery replacements, 30 days on charging port and flex repairs, and 7 days checking warranty on motherboard work.\n\n"
            "Physical or liquid damage after repair is excluded under standard warranty terms."
        ),
    },
]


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


class ReviewMediaItemIn(BaseModel):
    url: str = Field(min_length=1, max_length=500)
    kind: str = Field(pattern="^(image|video)$")


class CustomerReviewIn(BaseModel):
    author_name: str = Field(min_length=2, max_length=120)
    city: Optional[str] = Field(default=None, max_length=100)
    device_name: Optional[str] = Field(default=None, max_length=140)
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=160)
    body: str = Field(min_length=8, max_length=1500)
    media_items: list[ReviewMediaItemIn] = Field(default_factory=list, max_length=4)


def _ensure_rich_blogs(db: Session) -> None:
    _ensure_content_schema(db)
    existing = {b.slug: b for b in db.scalars(select(BlogPost)).all()}
    changed = False
    now = datetime.now(timezone.utc)
    for item in RICH_BLOG_POSTS:
        row = existing.get(item["slug"])
        if row is None:
            db.add(
                BlogPost(
                    title=item["title"],
                    slug=item["slug"],
                    category=item["category"],
                    excerpt=item["excerpt"],
                    content_md=item["content_md"],
                    cover_image_url=item["cover_image_url"],
                    video_url=item["video_url"],
                    is_published=True,
                    published_at=now,
                )
            )
            changed = True
        else:
            if not row.cover_image_url and item["cover_image_url"]:
                row.cover_image_url = item["cover_image_url"]
                changed = True
            if not row.video_url and item["video_url"]:
                row.video_url = item["video_url"]
                changed = True
    if changed:
        db.commit()


@router.get("/blogs")
def list_blogs(db: Session = Depends(get_db)):
    _ensure_rich_blogs(db)
    return db.scalars(
        select(BlogPost).where(BlogPost.is_published.is_(True)).order_by(desc(BlogPost.published_at))
    ).all()


@router.get("/blogs/{slug}")
def get_blog(slug: str, db: Session = Depends(get_db)):
    _ensure_rich_blogs(db)
    post = db.scalar(select(BlogPost).where(BlogPost.slug == slug, BlogPost.is_published.is_(True)))
    if not post:
        raise HTTPException(status_code=404, detail="Article not found.")
    return post


@router.get("/reviews")
def list_customer_reviews(db: Session = Depends(get_db)):
    _ensure_content_schema(db)
    return db.scalars(
        select(CustomerReview)
        .where(CustomerReview.is_approved.is_(True))
        .order_by(desc(CustomerReview.created_at))
        .limit(30)
    ).all()


@router.post("/reviews/media", status_code=status.HTTP_201_CREATED)
async def upload_review_media(file: UploadFile = File(...), db: Session = Depends(get_db)):
    enforce_db_rate_limit(db, "/api/v1/content/reviews/media", max_requests=15, window_seconds=60)
    _ensure_content_schema(db)
    ct = (file.content_type or "").lower()
    allowed_images = {"image/jpeg", "image/png", "image/webp"}
    allowed_videos = {"video/mp4", "video/webm"}
    if ct not in allowed_images and ct not in allowed_videos:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, WebP images or MP4/WebM videos are supported.")
    raw = await file.read()
    max_bytes = 4 * 1024 * 1024 if ct in allowed_images else 10 * 1024 * 1024
    if len(raw) == 0 or len(raw) > max_bytes:
        raise HTTPException(status_code=400, detail="File size exceeds allowed limit (4 MB photo, 10 MB video).")
    asset = MediaAsset(
        filename=(file.filename or "review-media")[:180],
        content_type=ct,
        size_bytes=len(raw),
        data_base64=base64.b64encode(raw).decode("ascii"),
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {
        "url": f"/api/v1/catalog/media/{asset.id}",
        "kind": "video" if ct in allowed_videos else "image",
    }


@router.post("/reviews", status_code=status.HTTP_201_CREATED)
def submit_customer_review(payload: CustomerReviewIn, db: Session = Depends(get_db)):
    enforce_db_rate_limit(db, "/api/v1/content/reviews", max_requests=10, window_seconds=60)
    _ensure_content_schema(db)
    safe_media = []
    for m in payload.media_items[:4]:
        u = m.url.strip()
        if u.startswith("/api/v1/catalog/media/") or u.startswith("https://"):
            safe_media.append({"url": u, "kind": m.kind})
    row = CustomerReview(
        author_name=payload.author_name.strip(),
        city=payload.city.strip() if payload.city else None,
        device_name=payload.device_name.strip() if payload.device_name else None,
        rating=payload.rating,
        title=payload.title.strip() if payload.title else None,
        body=payload.body.strip(),
        media_items=safe_media,
        is_approved=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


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
