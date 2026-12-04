# FixSure — System Architecture (`SYSTEM_ARCHITECTURE.md`)

**Project:** FixSure Electronics Repair & Doorstep Service Platform  
**Stack:** Next.js App Router (TypeScript + Tailwind CSS + Framer Motion) · Python FastAPI (SQLAlchemy 2.x + Pydantic v2 + Alembic) · PostgreSQL  

---

## 1. High-Level Architecture

```mermaid
flowchart LR
    Browser["Customer / Admin / Tech Browser"] -->|"HTTPS / Next.js App Router"| Frontend["Next.js 15 Frontend (SSR + Client)"]
    Frontend -->|"REST JSON + HTTP-Only Session Cookie"| API["FastAPI Backend (/api/v1)"]
    API -->|"SQLAlchemy 2.x + Alembic"| DB["PostgreSQL 16"]
    API -->|"Dev-only / Pluggable"| OTP["OTP Provider (Dev Console / SMS Gateway)"]
```

### Separation of Concerns
1. **Frontend (`frontend/`):**
   - Server-rendered SEO catalog routes (`/`, `/repair/[category]`, `/repair-brand/[brand]`, `/brand-issues/[model]`, `/mobile-phone-repair-in-[city]`, `/screen-replacement`, `/iphone-repair`, `/about-us`, `/contact`, `/faq`, `/blogs`, `/warranty-policy`, `/privacy-policy`, `/terms-conditions`).
   - Client-side interactive state: persistent guest cart (`localStorage` + server sync on auth), city selector modal, debounced device search, OTP login modal, checkout flow, and role-gated dashboards (`/dashboard`, `/admin`, `/technician`).
2. **Backend (`backend/`):**
   - FastAPI modular routers: `auth`, `catalog`, `locations`, `bookings`, `customer`, `technician`, `admin`, `content`, `config`.
   - **Zero Trust on Client Inputs:** Prices, discounts, coupon validity, pincode serviceability, and slot capacity are **always** computed and verified server-side inside PostgreSQL transactions (`SELECT ... FOR UPDATE` on `appointment_slots` to prevent double-booking).
3. **Database (`PostgreSQL`):**
   - Normalized relational schema managed exclusively via **Alembic** migrations.
   - Immutable price and address snapshots stored on every `booking` and `booking_item` so catalog edits never alter historical orders.

---

## 2. Security & RBAC Architecture

- **Authentication:**
  - `+91` Mobile Number + 6-digit OTP.
  - OTP stored as `SHA-256(otp + server_pepper)` with 5-minute TTL, max 5 verification attempts, and per-phone rate limiting.
  - **Development OTP Provider:** When `APP_ENV=development` and `ENABLE_DEV_OTP_PREVIEW=true`, the OTP is logged server-side and returned in a `dev_otp` debug field for automated testing. In `APP_ENV=production`, `dev_otp` is strictly disabled and omitted.
- **Sessions & RBAC:**
  - Signed JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`fixsure_session`), plus Bearer header support for API/automated testing.
  - Roles: `customer`, `technician`, `admin`.
  - Customers can only read/cancel their own bookings, addresses, and invoices.
  - Technicians can only view/update bookings explicitly assigned to them, with restricted customer contact exposure (service address + masked/authorized phone only).
  - Admins have full CRUD + audit logging on all catalog, pricing, slot, coupon, user, and site configuration tables.
- **Idempotency:** `POST /api/v1/bookings` requires an `idempotency_key` (unique constraint in DB) to prevent duplicate bookings on network retries.
