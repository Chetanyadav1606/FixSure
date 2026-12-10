# FixSure — Technical, Architecture, QA, Performance & SEO Audit

---

## 1. Architecture Summary
- **Frontend:** Next.js `15.1.3` (`React 19`, `TypeScript 5.7`, `Tailwind CSS 3.4`, `Framer Motion 11.15`, `Lucide`). `22` App Router pages + `/sitemap.xml` + `/robots.txt`.
- **Backend:** FastAPI `0.115.6`, SQLAlchemy `2.0.36`, Alembic `1.14.0`, `psycopg[binary] 3.2.3`, `PyJWT 2.15.1`. Serverless entrypoint `api/index.py` via `vercel.json` rewrites.
- **Database:** Neon Serverless PostgreSQL (`NullPool` when `VERCEL` env var is set). Alembic head: `853d2593d8bf`.
- **Email:** Gmail SMTP (`smtp.gmail.com:587` STARTTLS) via `backend/app/email_service.py`.
- **CI/CD:** `.github/workflows/ci.yml` (Alembic + pytest + `tsc` + `next build` + `npm audit` + Gitleaks).

---

## 2. Technical, QA, Performance & SEO Findings

| Finding ID | Affected Page / File | Description | Evidence | Business Impact | Severity | Recommended Solution | Complexity |
|---|---|---|---|---|---|---|---|
| **TECH-01** | `backend/app/models.py` (`MediaAsset`), `catalog.py` | Device/ticket images are stored as Base64 strings inside PostgreSQL (`media_assets` table). | `models.py` & `catalog.py` `/media/{asset_id}`. | Large catalog/ticket uploads will bloat Neon DB storage and increase serverless memory usage. | **P1** | Migrate `MediaAsset` binary storage to Vercel Blob or Cloudflare R2, keeping only URLs in Postgres. | Medium |
| **TECH-02** | `backend/app/routers/bookings.py` | Checkout supports `pay_after_service` and manual payment reference; no online payment gateway (`Razorpay`/`Cashfree`) or webhook verification is implemented. | `bookings.py`, `PROJECT_STATUS.md`. | Cannot collect prepaid bookings or automated online refunds yet. | **P1** | Integrate Razorpay Orders + HMAC-SHA256 webhook verification (post-approval). | High |
| **TECH-03** | `backend/tests/test_e2e_live.py` | Legacy `test_e2e_live.py` still calls removed `/auth/otp/request` and `/admin/bookings/*` routes, while `test_api_flows.py` (`8/8` passed) is up-to-date. | `test_e2e_live.py` lines 12–64. | Running `pytest` without filtering to `test_api_flows.py` fails on `test_e2e_live.py`. | **P2** | Update `test_e2e_live.py` to use email+password auth and `/management/*` endpoints. | Low |
| **TECH-04** | `backend/app/models.py` (`ApiTelemetryLog`, `AnalyticsEvent`) | Telemetry and analytics tables grow unboundedly on every request/pageview with no scheduled retention cleanup. | `main.py` middleware + `analytics.py`. | Gradual DB size growth over months of traffic. | **P2** | Add a scheduled cleanup endpoint/cron purging logs older than 90 days. | Low |
| **TECH-05** | `frontend/src/app/management/page.tsx` | All 30 management API calls fire on initial load via `Promise.allSettled`. | `management/page.tsx` `loadAll()`. | Works reliably, but loading all tabs upfront increases initial DB query count when opening `/management`. | **P3** | Lazy-load heavy tabs (`audit`, `errors`, `visitors`, `inventory`) when selected. | Medium |
| **SEO-01** | `frontend/src/app/layout.tsx`, `robots.ts` | Missing `alternates.canonical`, `LocalBusiness`/`Service` JSON-LD structured data, and `sitemap` URL in `robots.ts`. | `Select-String` found zero `application/ld+json` or `rel="canonical"` across `frontend/src/`. | Suboptimal Google Search indexing for city & model repair pages. | **P2** | Add `metadataBase`, canonical URLs, JSON-LD `LocalBusiness`/`Service` schema, and `sitemap` in `robots.ts`. | Low |
| **PERF-01** | `frontend/src/app/page.tsx` | `/` First Load JS is `150 kB` (`7.46 kB` page chunk), dynamic imports used for below-the-fold sections; however, `/catalog/*` GET responses lack `Cache-Control: s-maxage` edge caching headers. | `next build` output & `catalog.py`. | Repeated catalog reads hit Neon Postgres on every visit instead of Vercel Edge cache. | **P2** | Add `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` on public `/catalog/*` GET endpoints. | Low |

---

## 3. Functional QA Status
- **Verified Passing (`pytest tests/test_api_flows.py -v`, 8/8):** Email signup/OTP verify, duplicate `409`, logout & returning login, password reset & old-token revocation, booking creation with server-side pricing & `idempotency_key`, coupon validation, cancellation, customer isolation (`404`), Super Admin MFA & TOTP replay protection, support ticket internal-note privacy, inventory CRUD/adjustment, expenses, feature-flag password reauth, and CSV exports.
- **Unverified / Pending Live Test:** Real-user Lighthouse Core Web Vitals field data (unavailable pre-launch) and live online payment gateway flow (not yet integrated).
