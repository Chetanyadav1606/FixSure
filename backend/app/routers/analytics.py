from typing import Any, Optional

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AnalyticsEvent, User, VisitorSession
from app.security import get_current_user_optional, utcnow

router = APIRouter(prefix="/analytics", tags=["First-Party Analytics"])


class TrackEventIn(BaseModel):
    session_id: str = Field(..., min_length=6, max_length=64)
    event_name: str = Field(..., min_length=2, max_length=80)
    page_path: str = Field(..., min_length=1, max_length=255)
    referrer: Optional[str] = Field(default=None, max_length=500)
    utm_source: Optional[str] = Field(default=None, max_length=120)
    utm_medium: Optional[str] = Field(default=None, max_length=120)
    utm_campaign: Optional[str] = Field(default=None, max_length=120)
    dedupe_key: Optional[str] = Field(default=None, max_length=128)
    metadata: dict[str, Any] = Field(default_factory=dict)


def _parse_ua(ua: str) -> tuple[str, str, str]:
    low = ua.lower()
    if "ipad" in low or "tablet" in low:
        device = "tablet"
    elif "mobile" in low or "iphone" in low or "android" in low:
        device = "mobile"
    else:
        device = "desktop"

    if "edg/" in low:
        browser = "Edge"
    elif "chrome/" in low and "safari/" in low:
        browser = "Chrome"
    elif "firefox/" in low:
        browser = "Firefox"
    elif "safari/" in low:
        browser = "Safari"
    else:
        browser = "Other"

    if "windows" in low:
        os_name = "Windows"
    elif "iphone" in low or "ipad" in low:
        os_name = "iOS"
    elif "android" in low:
        os_name = "Android"
    elif "mac os" in low:
        os_name = "macOS"
    elif "linux" in low:
        os_name = "Linux"
    else:
        os_name = "Other"
    return device, browser, os_name


@router.post("/track")
def track_event(
    payload: TrackEventIn,
    request: Request,
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    # Exclude internal admin routes & automated bots
    if payload.page_path.startswith("/management") or payload.page_path.startswith("/admin"):
        return {"recorded": False, "reason": "internal_route"}
    if user and user.role == "super_admin":
        return {"recorded": False, "reason": "admin_excluded"}

    ua = request.headers.get("user-agent") or ""
    ua_low = ua.lower()
    if any(bot in ua_low for bot in ("bot/", "crawler", "spider", "googlebot", "bingbot")):
        return {"recorded": False, "reason": "bot_excluded"}

    if payload.dedupe_key:
        existing = db.scalar(select(AnalyticsEvent.id).where(AnalyticsEvent.dedupe_key == payload.dedupe_key))
        if existing:
            return {"recorded": False, "duplicate": True}

    now = utcnow()
    device_type, browser, os_name = _parse_ua(ua)
    country = request.headers.get("x-vercel-ip-country")
    city = request.headers.get("x-vercel-ip-city")
    geo = f"{city}, {country}" if city and country else country

    sess = db.scalar(select(VisitorSession).where(VisitorSession.session_id == payload.session_id))
    if not sess:
        sess = VisitorSession(
            session_id=payload.session_id,
            user_id=user.id if user else None,
            entry_page=payload.page_path[:255],
            current_page=payload.page_path[:255],
            exit_page=payload.page_path[:255],
            referrer=payload.referrer[:500] if payload.referrer else None,
            utm_source=payload.utm_source[:120] if payload.utm_source else None,
            utm_medium=payload.utm_medium[:120] if payload.utm_medium else None,
            utm_campaign=payload.utm_campaign[:120] if payload.utm_campaign else None,
            device_type=device_type,
            browser=browser,
            os=os_name,
            country_region=geo[:120] if geo else None,
            page_views_count=1,
            started_at=now,
            last_seen_at=now,
        )
        db.add(sess)
    else:
        if user and not sess.user_id:
            sess.user_id = user.id
        sess.current_page = payload.page_path[:255]
        sess.exit_page = payload.page_path[:255]
        sess.last_seen_at = now
        if payload.event_name == "page_viewed":
            sess.page_views_count += 1

    db.add(
        AnalyticsEvent(
            session_id=payload.session_id,
            user_id=user.id if user else None,
            event_name=payload.event_name[:80],
            page_path=payload.page_path[:255],
            dedupe_key=payload.dedupe_key[:128] if payload.dedupe_key else None,
            metadata_json=payload.metadata or {},
            created_at=now,
        )
    )
    db.commit()
    return {"recorded": True}
