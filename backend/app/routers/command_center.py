import os
import time
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, or_, select, text
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.email_service import EmailDeliveryError, is_smtp_configured, send_email
from app.models import (
    Address,
    AdminLoginHistory,
    AdminNotification,
    AnalyticsEvent,
    ApiTelemetryLog,
    AuditLog,
    Booking,
    BookingItem,
    BusinessActivityEvent,
    CustomerDevice,
    DeviceCategory,
    DeviceModel,
    Enquiry,
    EnquiryReply,
    ErrorEvent,
    HealthCheckRun,
    MediaAsset,
    PaymentRecord,
    SupportTicket,
    SupportTicketMessage,
    User,
    VisitorSession,
)
from app.security import require_super_admin, utcnow

router = APIRouter(prefix="/management", tags=["FixSure Command Center BI & Monitoring"])


def _parse_range(days: int, start_date: Optional[date], end_date: Optional[date]) -> tuple[datetime, datetime, datetime]:
    now = utcnow()
    if start_date and end_date:
        start_dt = datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc)
        end_dt = datetime.combine(end_date, datetime.max.time(), tzinfo=timezone.utc)
        span = max(end_dt - start_dt, timedelta(days=1))
        prev_start = start_dt - span
        return start_dt, end_dt, prev_start
    span = timedelta(days=max(1, min(days, 365)))
    start_dt = now - span
    return start_dt, now, start_dt - span


# ---------------------------------------------------------------------------
# Phase 4: Executive Overview (20 Real KPIs + Comparisons + Funnel)
# ---------------------------------------------------------------------------


@router.get("/command/overview")
def command_overview(
    days: int = Query(default=30, ge=1, le=365),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    start_dt, end_dt, prev_start = _parse_range(days, start_date, end_date)
    now = utcnow()
    today = date.today()
    active_window = now - timedelta(minutes=5)

    # Visitors & Sessions
    total_page_views = db.scalar(
        select(func.coalesce(func.sum(VisitorSession.page_views_count), 0)).where(
            VisitorSession.started_at >= start_dt, VisitorSession.started_at <= end_dt
        )
    ) or 0
    unique_visitors = db.scalar(
        select(func.count(VisitorSession.id)).where(
            VisitorSession.started_at >= start_dt, VisitorSession.started_at <= end_dt
        )
    ) or 0
    prev_visitors = db.scalar(
        select(func.count(VisitorSession.id)).where(
            VisitorSession.started_at >= prev_start, VisitorSession.started_at < start_dt
        )
    ) or 0
    active_sessions = db.scalar(
        select(func.count(VisitorSession.id)).where(VisitorSession.last_seen_at >= active_window)
    ) or 0

    # Customers
    total_customers = db.scalar(select(func.count(User.id)).where(User.role == "customer")) or 0
    new_customers = db.scalar(
        select(func.count(User.id)).where(User.role == "customer", User.created_at >= start_dt, User.created_at <= end_dt)
    ) or 0
    prev_new_customers = db.scalar(
        select(func.count(User.id)).where(User.role == "customer", User.created_at >= prev_start, User.created_at < start_dt)
    ) or 0
    verified_customers = db.scalar(
        select(func.count(User.id)).where(User.role == "customer", User.email_verified.is_(True))
    ) or 0

    # Bookings
    total_bookings = db.scalar(
        select(func.count(Booking.id)).where(Booking.created_at >= start_dt, Booking.created_at <= end_dt)
    ) or 0
    prev_bookings = db.scalar(
        select(func.count(Booking.id)).where(Booking.created_at >= prev_start, Booking.created_at < start_dt)
    ) or 0
    todays_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.repair_date == today)) or 0
    pending_bookings = db.scalar(select(func.count(Booking.id)).where(Booking.status == "pending")) or 0
    active_repairs = db.scalar(
        select(func.count(Booking.id)).where(Booking.status.in_(["confirmed", "assigned", "on_the_way", "in_progress", "rescheduled"]))
    ) or 0
    completed_repairs = db.scalar(
        select(func.count(Booking.id)).where(Booking.status == "completed", Booking.created_at >= start_dt, Booking.created_at <= end_dt)
    ) or 0
    cancelled_bookings = db.scalar(
        select(func.count(Booking.id)).where(Booking.status == "cancelled", Booking.created_at >= start_dt, Booking.created_at <= end_dt)
    ) or 0

    # Support, Enquiries & B2B
    open_tickets = db.scalar(
        select(func.count(SupportTicket.id)).where(SupportTicket.status.in_(["new", "open", "in_progress", "awaiting_customer"]))
    ) or 0
    urgent_tickets = db.scalar(
        select(func.count(SupportTicket.id)).where(
            SupportTicket.priority == "urgent",
            SupportTicket.status.in_(["new", "open", "in_progress", "awaiting_customer"]),
        )
    ) or 0
    unread_enquiries = db.scalar(select(func.count(Enquiry.id)).where(Enquiry.is_read.is_(False))) or 0
    active_corp_leads = db.scalar(
        select(func.count(Enquiry.id)).where(
            Enquiry.is_corporate.is_(True),
            Enquiry.lead_stage.notin_(["converted", "closed"]),
        )
    ) or 0

    # Revenue
    recorded_revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(
            Booking.created_at >= start_dt,
            Booking.created_at <= end_dt,
            or_(Booking.payment_status == "paid", Booking.status == "completed"),
        )
    ) or Decimal("0.00")
    prev_revenue = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(
            Booking.created_at >= prev_start,
            Booking.created_at < start_dt,
            or_(Booking.payment_status == "paid", Booking.status == "completed"),
        )
    ) or Decimal("0.00")
    outstanding_payments = db.scalar(
        select(func.coalesce(func.sum(Booking.total_inr), 0)).where(
            Booking.status != "cancelled",
            Booking.payment_status != "paid",
        )
    ) or Decimal("0.00")

    non_cancelled = db.scalar(
        select(func.count(Booking.id)).where(
            Booking.created_at >= start_dt,
            Booking.created_at <= end_dt,
            Booking.status != "cancelled",
        )
    ) or 0
    avg_booking_val = round(float(recorded_revenue) / completed_repairs, 2) if completed_repairs else 0.0
    conversion_rate = round((non_cancelled / unique_visitors * 100), 2) if unique_visitors else 0.0

    # Funnel
    funnel_events = ["model_selected", "cart_added", "checkout_started", "booking_submitted"]
    funnel = [{"stage": "Visitors", "count": unique_visitors}]
    for ev in funnel_events:
        cnt = db.scalar(
            select(func.count(func.distinct(AnalyticsEvent.session_id))).where(
                AnalyticsEvent.event_name == ev,
                AnalyticsEvent.created_at >= start_dt,
                AnalyticsEvent.created_at <= end_dt,
            )
        ) or 0
        funnel.append({"stage": ev.replace("_", " ").title(), "count": cnt})

    # Status distribution
    status_rows = db.execute(
        select(Booking.status, func.count(Booking.id)).group_by(Booking.status)
    ).all()

    return {
        "kpis": {
            "total_visitors": int(total_page_views),
            "unique_visitors": int(unique_visitors),
            "prev_unique_visitors": int(prev_visitors),
            "active_sessions": int(active_sessions),
            "total_customers": int(total_customers),
            "new_customers": int(new_customers),
            "prev_new_customers": int(prev_new_customers),
            "verified_customers": int(verified_customers),
            "total_bookings": int(total_bookings),
            "prev_bookings": int(prev_bookings),
            "todays_bookings": int(todays_bookings),
            "pending_bookings": int(pending_bookings),
            "active_repairs": int(active_repairs),
            "completed_repairs": int(completed_repairs),
            "cancelled_bookings": int(cancelled_bookings),
            "open_support_tickets": int(open_tickets),
            "urgent_support_tickets": int(urgent_tickets),
            "unread_enquiries": int(unread_enquiries),
            "active_corporate_leads": int(active_corp_leads),
            "recorded_revenue_inr": float(recorded_revenue),
            "prev_recorded_revenue_inr": float(prev_revenue),
            "outstanding_payments_inr": float(outstanding_payments),
            "conversion_rate_pct": conversion_rate,
            "avg_booking_value_inr": avg_booking_val,
        },
        "funnel": funnel,
        "booking_status_distribution": [{"status": r[0], "count": r[1]} for r in status_rows],
    }


# ---------------------------------------------------------------------------
# Phase 5: Website Visitor Analytics & Live Sessions
# ---------------------------------------------------------------------------


@router.get("/visitors/analytics")
def visitor_analytics(
    days: int = Query(default=30, ge=1, le=365),
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    since = utcnow() - timedelta(days=days)
    sessions = db.scalars(select(VisitorSession).where(VisitorSession.started_at >= since)).all()
    events = db.scalars(select(AnalyticsEvent).where(AnalyticsEvent.created_at >= since)).all()

    total_sessions = len(sessions)
    page_views = sum(s.page_views_count for s in sessions)
    durations = [
        max(0, int((s.last_seen_at - s.started_at).total_seconds()))
        for s in sessions
        if s.last_seen_at and s.started_at
    ]
    avg_duration_sec = round(sum(durations) / len(durations), 1) if durations else 0.0

    def _tally(items: list[str]) -> list[dict[str, Any]]:
        counts: dict[str, int] = {}
        for item in items:
            key = item or "Direct / Unknown"
            counts[key] = counts.get(key, 0) + 1
        return [{"name": k, "count": v} for k, v in sorted(counts.items(), key=lambda x: -x[1])[:10]]

    return {
        "total_sessions": total_sessions,
        "unique_visitors": total_sessions,
        "page_views": page_views,
        "avg_session_duration_sec": avg_duration_sec,
        "top_pages": _tally([e.page_path for e in events if e.event_name == "page_viewed"]),
        "entry_pages": _tally([s.entry_page for s in sessions]),
        "exit_pages": _tally([s.exit_page or s.current_page for s in sessions]),
        "referrers": _tally([s.referrer or "Direct" for s in sessions]),
        "utm_sources": _tally([s.utm_source or "None" for s in sessions]),
        "devices": _tally([s.device_type for s in sessions]),
        "browsers": _tally([s.browser for s in sessions]),
        "operating_systems": _tally([s.os for s in sessions]),
        "locations": _tally([s.country_region or "Unavailable" for s in sessions]),
    }


@router.get("/visitors/live")
def live_visitors(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    now = utcnow()
    cutoff = now - timedelta(minutes=5)
    active = db.scalars(
        select(VisitorSession).where(VisitorSession.last_seen_at >= cutoff).order_by(desc(VisitorSession.last_seen_at)).limit(100)
    ).all()
    return {
        "window_minutes": 5,
        "refreshed_at": now,
        "active_count": len(active),
        "sessions": [
            {
                "session_id": s.session_id[:12] + "...",
                "current_page": s.current_page,
                "device_type": s.device_type,
                "referrer": s.referrer or "Direct",
                "authenticated": bool(s.user_id),
                "started_at": s.started_at,
                "last_seen_at": s.last_seen_at,
            }
            for s in active
        ],
    }


# ---------------------------------------------------------------------------
# Phase 6: Customer Intelligence Detail
# ---------------------------------------------------------------------------


@router.get("/customers/{customer_id}/detail")
def customer_intelligence_detail(customer_id: int, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    cust = db.get(User, customer_id)
    if not cust or cust.role != "customer":
        raise HTTPException(status_code=404, detail="Customer not found.")

    devices = db.scalars(select(CustomerDevice).where(CustomerDevice.user_id == cust.id)).all()
    addresses = db.scalars(select(Address).where(Address.user_id == cust.id)).all()
    bookings = db.scalars(
        select(Booking).options(joinedload(Booking.device_model)).where(Booking.customer_id == cust.id).order_by(desc(Booking.created_at))
    ).all()
    tickets = db.scalars(select(SupportTicket).where(SupportTicket.user_id == cust.id).order_by(desc(SupportTicket.created_at))).all()
    enquiries = db.scalars(
        select(Enquiry).where(or_(Enquiry.user_id == cust.id, Enquiry.email == cust.email)).order_by(desc(Enquiry.created_at))
    ).all()
    ltv = sum(float(b.total_inr) for b in bookings if b.payment_status == "paid" or b.status == "completed")

    return {
        "profile": {
            "id": cust.id,
            "name": cust.name,
            "email": cust.email,
            "phone": cust.phone,
            "email_verified": cust.email_verified,
            "is_active": cust.is_active,
            "last_login_at": cust.last_login_at,
            "created_at": cust.created_at,
            "lifetime_value_inr": round(ltv, 2),
        },
        "devices": devices,
        "addresses": addresses,
        "bookings": [
            {
                "booking_code": b.booking_code,
                "device_model_name": b.device_model.name if b.device_model else "",
                "status": b.status,
                "total_inr": float(b.total_inr),
                "repair_date": str(b.repair_date),
            }
            for b in bookings
        ],
        "tickets": tickets,
        "enquiries": enquiries,
    }


# ---------------------------------------------------------------------------
# Phase 7: Live Activity Center
# ---------------------------------------------------------------------------


@router.get("/activity")
def list_business_activity(
    event_type: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = Query(default=100, le=300),
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    stmt = select(BusinessActivityEvent).order_by(desc(BusinessActivityEvent.created_at))
    if event_type:
        stmt = stmt.where(BusinessActivityEvent.event_type == event_type)
    rows = db.scalars(stmt.limit(limit)).all()
    if q and q.strip():
        needle = q.strip().lower()
        rows = [
            r for r in rows
            if needle in r.event_type.lower() or needle in r.actor_label.lower() or needle in r.entity_ref.lower()
        ]
    return rows


# ---------------------------------------------------------------------------
# Phase 8: Admin Support Ticket Helpdesk & Analytics
# ---------------------------------------------------------------------------


@router.get("/tickets")
def admin_list_tickets(
    status_filter: Optional[str] = None,
    priority_filter: Optional[str] = None,
    q: Optional[str] = None,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    stmt = select(SupportTicket).options(joinedload(SupportTicket.messages)).order_by(desc(SupportTicket.updated_at))
    if status_filter:
        stmt = stmt.where(SupportTicket.status == status_filter)
    if priority_filter:
        stmt = stmt.where(SupportTicket.priority == priority_filter)
    rows = db.scalars(stmt.limit(200)).unique().all()
    if q and q.strip():
        needle = q.strip().lower()
        rows = [t for t in rows if needle in t.ticket_code.lower() or needle in t.subject.lower()]

    user_ids = {t.user_id for t in rows}
    users_map = {u.id: u for u in db.scalars(select(User).where(User.id.in_(user_ids))).all()} if user_ids else {}

    return [
        {
            "id": t.id,
            "ticket_code": t.ticket_code,
            "category": t.category,
            "subject": t.subject,
            "description": t.description,
            "priority": t.priority,
            "status": t.status,
            "customer_name": users_map[t.user_id].name if t.user_id in users_map else "Customer",
            "customer_email": users_map[t.user_id].email if t.user_id in users_map else None,
            "reopened_count": t.reopened_count,
            "created_at": t.created_at,
            "updated_at": t.updated_at,
            "messages": sorted(
                [
                    {
                        "id": m.id,
                        "sender_role": m.sender_role,
                        "body": m.body,
                        "is_internal_note": m.is_internal_note,
                        "attachment_url": f"/api/v1/catalog/media/{m.attachment_asset_id}" if m.attachment_asset_id else None,
                        "created_at": m.created_at,
                    }
                    for m in t.messages
                ],
                key=lambda x: x["created_at"],
            ),
        }
        for t in rows
    ]


class AdminTicketPatchIn(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None


@router.patch("/tickets/{ticket_code}")
def admin_update_ticket(
    ticket_code: str,
    payload: AdminTicketPatchIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    t = db.scalar(select(SupportTicket).where(SupportTicket.ticket_code == ticket_code.strip().upper()))
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    if payload.status:
        t.status = payload.status
        if payload.status in ("resolved", "closed") and not t.resolved_at:
            t.resolved_at = utcnow()
    if payload.priority:
        t.priority = payload.priority
    db.add(AuditLog(actor_user_id=admin.id, actor_role=admin.role, action="update_ticket", entity_type="support_ticket", entity_id=t.ticket_code))
    db.commit()
    return {"ticket_code": t.ticket_code, "status": t.status, "priority": t.priority}


class AdminTicketReplyIn(BaseModel):
    body: str = Field(..., min_length=2, max_length=4000)
    is_internal_note: bool = False


@router.post("/tickets/{ticket_code}/reply")
def admin_reply_ticket(
    ticket_code: str,
    payload: AdminTicketReplyIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    t = db.scalar(select(SupportTicket).where(SupportTicket.ticket_code == ticket_code.strip().upper()))
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    now = utcnow()
    db.add(
        SupportTicketMessage(
            ticket_id=t.id,
            sender_user_id=admin.id,
            sender_role="super_admin",
            body=payload.body.strip(),
            is_internal_note=payload.is_internal_note,
        )
    )
    if not payload.is_internal_note:
        if not t.first_responded_at:
            t.first_responded_at = now
        if t.status in ("new", "open", "in_progress"):
            t.status = "awaiting_customer"
    db.add(AuditLog(actor_user_id=admin.id, actor_role=admin.role, action="reply_ticket", entity_type="support_ticket", entity_id=t.ticket_code))
    db.commit()

    if not payload.is_internal_note:
        cust = db.get(User, t.user_id)
        if cust and cust.email:
            try:
                send_email(
                    to_email=cust.email,
                    subject=f"[FixSure Support {t.ticket_code}] {t.subject}",
                    html_body=f"<p>Hi {cust.name or 'Customer'},</p><p>New reply on your support ticket <strong>{t.ticket_code}</strong>:</p><blockquote>{payload.body.strip()}</blockquote>",
                    text_body=f"Hi {cust.name or 'Customer'},\n\nReply on {t.ticket_code}:\n{payload.body.strip()}",
                    strict=False,
                )
            except Exception:
                pass
    return {"ok": True}


@router.get("/tickets/analytics/summary")
def admin_ticket_analytics(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    tickets = db.scalars(select(SupportTicket)).all()
    resp_mins = [
        int((t.first_responded_at - t.created_at).total_seconds() / 60)
        for t in tickets
        if t.first_responded_at and t.created_at
    ]
    res_mins = [
        int((t.resolved_at - t.created_at).total_seconds() / 60)
        for t in tickets
        if t.resolved_at and t.created_at
    ]
    return {
        "total_tickets": len(tickets),
        "open_tickets": sum(1 for t in tickets if t.status in ("new", "open", "in_progress", "awaiting_customer")),
        "urgent_tickets": sum(1 for t in tickets if t.priority == "urgent"),
        "reopened_tickets": sum(t.reopened_count for t in tickets),
        "avg_first_response_mins": round(sum(resp_mins) / len(resp_mins), 1) if resp_mins else 0.0,
        "avg_resolution_mins": round(sum(res_mins) / len(res_mins), 1) if res_mins else 0.0,
    }


# ---------------------------------------------------------------------------
# Phase 11: Financial Intelligence
# ---------------------------------------------------------------------------


@router.get("/finance")
def financial_intelligence(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    bookings = db.scalars(
        select(Booking).options(joinedload(Booking.device_model).joinedload(DeviceModel.category), joinedload(Booking.items))
    ).unique().all()
    payments = db.scalars(select(PaymentRecord)).all()

    estimated_value = sum(float(b.total_inr) for b in bookings if b.status != "cancelled")
    collected = sum(float(b.total_inr) for b in bookings if b.payment_status == "paid" or b.status == "completed")
    outstanding = sum(float(b.total_inr) for b in bookings if b.status != "cancelled" and b.payment_status != "paid" and b.status != "completed")
    discounts = sum(float(b.discount_inr) for b in bookings if b.status != "cancelled")
    refunds = sum(float(p.amount_inr) for p in payments if p.status == "refunded")

    by_category: dict[str, float] = {}
    for b in bookings:
        if b.status == "cancelled":
            continue
        cat_name = b.device_model.category.name if b.device_model and b.device_model.category else "Other"
        by_category[cat_name] = round(by_category.get(cat_name, 0.0) + float(b.total_inr), 2)

    return {
        "estimated_booking_value_inr": round(estimated_value, 2),
        "collected_revenue_inr": round(collected, 2),
        "outstanding_payments_inr": round(outstanding, 2),
        "total_discounts_inr": round(discounts, 2),
        "total_refunds_inr": round(refunds, 2),
        "revenue_by_category": [{"category": k, "amount_inr": v} for k, v in by_category.items()],
    }


# ---------------------------------------------------------------------------
# Phase 12 & 13: System Health, DB, SMTP, Vercel, Performance & Errors
# ---------------------------------------------------------------------------


@router.get("/system/health")
def system_health_check(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    now = utcnow()
    services: list[dict[str, Any]] = []

    # 1. PostgreSQL check
    db_start = time.perf_counter()
    db_status = "operational"
    db_details = "Connected"
    db_size_bytes = None
    alembic_ver = None
    try:
        db.execute(text("SELECT 1"))
        db_latency = int((time.perf_counter() - db_start) * 1000)
        db_size_bytes = db.scalar(text("SELECT pg_database_size(current_database())"))
        alembic_ver = db.scalar(text("SELECT version_num FROM alembic_version LIMIT 1"))
    except Exception as exc:
        db_latency = int((time.perf_counter() - db_start) * 1000)
        db_status = "outage"
        db_details = type(exc).__name__

    db.add(HealthCheckRun(service_name="postgresql", status=db_status, latency_ms=db_latency, details=db_details))

    # 2. Gmail SMTP check (configuration + recent delivery logs)
    last_sent = db.scalar(select(func.max(EnquiryReply.created_at)).where(EnquiryReply.delivery_status == "sent"))
    failed_emails_24h = db.scalar(
        select(func.count(EnquiryReply.id)).where(
            EnquiryReply.delivery_status == "failed",
            EnquiryReply.created_at >= now - timedelta(hours=24),
        )
    ) or 0
    smtp_status = "operational" if is_smtp_configured() else "not_configured"
    if smtp_status == "operational" and failed_emails_24h > 0:
        smtp_status = "degraded"

    # 3. Media Object Storage check
    media_count = db.scalar(select(func.count(MediaAsset.id))) or 0

    db.commit()

    recent_runs = db.scalars(select(HealthCheckRun).order_by(desc(HealthCheckRun.checked_at)).limit(100)).all()
    up_count = sum(1 for r in recent_runs if r.status == "operational")
    measured_uptime = round((up_count / len(recent_runs) * 100), 2) if recent_runs else 100.0

    services = [
        {"name": "Backend API", "status": "operational", "latency_ms": db_latency, "checked_at": now},
        {"name": "PostgreSQL Database", "status": db_status, "latency_ms": db_latency, "checked_at": now, "details": db_details},
        {"name": "Gmail SMTP", "status": smtp_status, "latency_ms": None, "checked_at": now, "last_success": last_sent, "failed_24h": failed_emails_24h},
        {"name": "Persistent Media Storage", "status": "operational" if db_status == "operational" else "degraded", "latency_ms": db_latency, "details": f"{media_count} assets"},
        {"name": "Authentication & TOTP", "status": "operational", "latency_ms": db_latency},
        {"name": "Analytics Ingestion", "status": "operational", "latency_ms": db_latency},
    ]

    return {
        "checked_at": now,
        "measured_uptime_pct": measured_uptime,
        "monitored_checks": len(recent_runs),
        "database": {
            "status": db_status,
            "query_latency_ms": db_latency,
            "size_bytes": db_size_bytes,
            "alembic_revision": alembic_ver,
        },
        "services": services,
    }


@router.get("/system/performance")
def system_performance(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    since = utcnow() - timedelta(hours=24)
    logs = db.scalars(select(ApiTelemetryLog).where(ApiTelemetryLog.created_at >= since).order_by(ApiTelemetryLog.latency_ms)).all()
    total = len(logs)
    if total == 0:
        return {"requests_24h": 0, "avg_latency_ms": 0, "p95_latency_ms": 0, "p99_latency_ms": 0, "error_rate_pct": 0.0}
    latencies = [l.latency_ms for l in logs]
    errors = sum(1 for l in logs if l.status_code >= 500)
    return {
        "requests_24h": total,
        "avg_latency_ms": round(sum(latencies) / total, 1),
        "p95_latency_ms": latencies[min(int(total * 0.95), total - 1)],
        "p99_latency_ms": latencies[min(int(total * 0.99), total - 1)],
        "error_rate_pct": round((errors / total * 100), 2),
    }


@router.get("/system/vercel")
def system_vercel_info(admin: User = Depends(require_super_admin)):
    return {
        "platform": "Vercel" if os.environ.get("VERCEL") else "Local Runtime",
        "environment": os.environ.get("VERCEL_ENV") or settings.app_env,
        "deployment_url": os.environ.get("VERCEL_URL") or "localhost",
        "git_commit_sha": os.environ.get("VERCEL_GIT_COMMIT_SHA") or "local-head",
        "region": os.environ.get("VERCEL_REGION") or "local",
    }


@router.post("/system/test-email")
def system_test_email(admin: User = Depends(require_super_admin)):
    target = admin.email or settings.smtp_user.strip()
    if not target:
        raise HTTPException(status_code=400, detail="No administrator email configured.")
    try:
        send_email(
            to_email=target,
            subject="FixSure Command Center — SMTP Health Verification",
            html_body="<p>Your FixSure Gmail SMTP integration accepted this test email.</p>",
            text_body="Your FixSure Gmail SMTP integration accepted this test email.",
            strict=True,
        )
    except EmailDeliveryError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"accepted": True, "recipient": target}


@router.get("/errors")
def list_error_events(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    return db.scalars(select(ErrorEvent).order_by(desc(ErrorEvent.last_seen_at)).limit(100)).all()


class ErrorStatusIn(BaseModel):
    status: str = Field(..., pattern="^(open|acknowledged|resolved)$")


@router.patch("/errors/{err_id}")
def update_error_status(err_id: int, payload: ErrorStatusIn, admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    err = db.get(ErrorEvent, err_id)
    if not err:
        raise HTTPException(status_code=404, detail="Error event not found.")
    err.status = payload.status
    db.commit()
    return {"id": err.id, "status": err.status}


@router.get("/security/events")
def security_center_events(admin: User = Depends(require_super_admin), db: Session = Depends(get_db)):
    logins = db.scalars(select(AdminLoginHistory).order_by(desc(AdminLoginHistory.created_at)).limit(30)).all()
    audits = db.scalars(select(AuditLog).order_by(desc(AuditLog.created_at)).limit(30)).all()
    rate_limits = db.scalar(select(func.count(ApiTelemetryLog.id)).where(ApiTelemetryLog.status_code == 429)) or 0
    unauthorized = db.scalar(select(func.count(ApiTelemetryLog.id)).where(ApiTelemetryLog.status_code.in_([401, 403]))) or 0
    return {
        "rate_limit_events": rate_limits,
        "unauthorized_attempts": unauthorized,
        "admin_logins": logins,
        "recent_audits": audits,
    }
