# FixSure — Current System Architecture & Database ERD

> **Audit Scope:** Read-only inspection of `https://github.com/Chetanyadav1606/FixSure.git` (`3ec076c`), `vercel.json`, `frontend/`, `backend/`, and Vercel deployment configuration.

---

## 1. System Architecture Diagram

```mermaid
flowchart TB
    User["Customer / B2B / Super Admin Browser"] -->|"HTTPS"| VercelEdge["Vercel Edge & CDN (fixsure-zeta.vercel.app)"]
    VercelEdge -->|"Static & SSR Routes (/, /repair/*, /dashboard, /management)"| NextApp["Next.js 15 App Router (React 19, Tailwind CSS, Framer Motion)"]
    VercelEdge -->|"/api/v1/*, /health, /api/docs"| FastAPI["FastAPI Serverless Function (/api/index -> backend/app/main.py)"]

    NextApp -->|"Client fetch + Bearer JWT / HttpOnly Cookie + CSRF"| FastAPI
    FastAPI -->|"SQLAlchemy 2.0 + psycopg (NullPool on Vercel)"| NeonPG["Neon Serverless PostgreSQL (Primary Persistent DB)"]
    FastAPI -->|"STARTTLS :587 (App Password)"| GmailSMTP["Gmail SMTP (smtp.gmail.com)"]
    FastAPI -->|"MediaAsset base64 BLOBs (/api/v1/catalog/media/{id})"| NeonPG

    GitHub["GitHub (Chetanyadav1606/FixSure - main)"] -->|"CLI / Git Push"| VercelEdge
```

### Key Architectural Facts
- **Frontend:** Next.js `15.1.3` (`^15.1.3`), React `19.0.0`, Tailwind CSS `3.4.17`, Framer Motion `11.15.0`, Lucide Icons (`0.468.0`), TypeScript `5.7.2`.
- **Backend:** FastAPI `0.115.6`, SQLAlchemy `2.0.36`, Alembic `1.14.0`, `psycopg[binary] 3.2.3`, Pydantic `2.10.3`, `PyJWT 2.15.1`.
- **Serverless Entrypoint:** `api/index.py` wraps `backend/app/main.py`; `vercel.json` rewrites `/api/v1/:path*`, `/health`, `/api/docs`, `/api/openapi.json` to `/api/index`.
- **Database Pooling:** `backend/app/database.py` switches SQLAlchemy to `NullPool` when `VERCEL` env var is present to avoid connection exhaustion across serverless invocations.
- **File Storage:** Uploaded device/ticket media is currently stored as Base64-encoded rows in `media_assets` inside PostgreSQL rather than S3/Vercel Blob object storage.
- **Deployment Protection:** Vercel currently has `vercel_authentication` enabled on `fixsure-zeta.vercel.app`, and `fixsure.in` / `www.fixsure.in` are pending DNS verification.

---

## 2. Database Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ addresses : owns
    users ||--o{ customer_devices : owns
    users ||--o{ bookings : places
    users ||--o{ support_tickets : submits
    users ||--o| admin_security_profiles : secures
    users ||--o{ audit_logs : performs

    device_categories ||--o{ device_models : contains
    brands ||--o{ device_models : manufactures
    device_models ||--o{ device_issue_prices : priced_for
    repair_issues ||--o{ device_issue_prices : priced_for

    cities ||--o{ serviceable_pincodes : covers
    cities ||--o{ appointment_slots : schedules
    cities ||--o{ technician_profiles : stations

    device_models ||--o{ bookings : repaired_in
    cities ||--o{ bookings : located_in
    technician_profiles ||--o{ bookings : assigned_to
    bookings ||--|{ booking_items : includes
    bookings ||--o{ booking_status_history : tracks
    bookings ||--o{ payment_records : settles
    bookings ||--o{ warranty_claims : covers

    support_tickets ||--|{ support_ticket_messages : contains
    enquiries ||--o{ enquiry_replies : contains
    spare_parts ||--o{ stock_movements : logs

    visitor_sessions ||--o{ analytics_events : records
```

### Core Schema Highlights
- **Single Super Admin Enforcement:** Partial unique index `uq_single_super_admin` on `users(role)` where `role = 'super_admin'` enforces at most one Super Admin at the PostgreSQL level.
- **Historical Price Snapshots:** `booking_items` stores `issue_name_snapshot`, `mrp_inr_snapshot`, `unit_price_inr_snapshot`, and `warranty_days_snapshot` so catalog price updates never mutate past orders.
- **Telemetry & Monitoring Tables:** `visitor_sessions`, `analytics_events`, `business_activity_events`, `api_telemetry_logs`, `error_events`, `health_check_runs`.
- **Operations Tables:** `spare_parts`, `stock_movements`, `business_expenses`, `site_settings`, `media_assets`, `admin_notifications`.
