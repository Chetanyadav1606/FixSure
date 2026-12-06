# FixSure — Prioritized Improvement Roadmap

---

## Immediate Fixes (P0 — Release Blockers)

| # | Finding | Current State | Recommended Solution | Files / Config | Effort | Risk | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| **1** | **Remove Legacy Dev Phone-OTP Endpoints** | `/api/v1/auth/otp/request` & `/otp/verify` active when `APP_ENV != production` (including Vercel Preview) | Delete `/otp/request` & `/otp/verify` from `auth.py`; update `test_e2e_live.py` to use email+password login | `backend/app/routers/auth.py`, `backend/tests/test_e2e_live.py` | 1 hr | Low | `/api/v1/auth/otp/*` returns `404` in all environments; all pytest tests pass |
| **2** | **Configure Preview Env Vars & Fail-Closed Secret Check** | `SECRET_KEY`, `OTP_PEPPER`, `APP_ENV` only set on Production in Vercel | Set secrets in Vercel Preview env; raise `RuntimeError` on startup if `VERCEL=1` and `SECRET_KEY` is default | `backend/app/config.py`, Vercel Env Settings | 30 min | Low | Preview deploys use strong secrets and `ENABLE_DEV_OTP_PREVIEW=false` |
| **3** | **Enroll Super Admin TOTP 2FA & Verify Custom Domain** | `totp_enabled=False` in Neon; `fixsure.in` unverified; `vercel_authentication` active | Scan TOTP QR in `/management` → Security & 2FA; add DNS records for `fixsure.in`; disable Deployment Protection on Production | Vercel Domains, `/management` | 30 min | Low | `totp_enabled=True` in Neon; `https://fixsure.in` loads publicly over HTTPS |

---

## Next 7 Days (P1 — Essential Production Readiness)

| # | Finding | Recommended Solution | Files / Config | Effort | Risk | Acceptance Criteria |
|---|---|---|---|---|---|---|---|
| **4** | **Add HTTP Security Headers** | Add `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `CSP` | `frontend/next.config.ts` | 1 hr | Low | Security headers present on `curl -I https://fixsure-zeta.vercel.app` |
| **5** | **Remove Legacy `/api/v1/admin/*` Router** | Delete `backend/app/routers/admin.py` and unregister from `main.py` | `backend/app/main.py`, `backend/app/routers/admin.py` | 1 hr | Low | Single unified `/api/v1/management/*` admin surface |
| **6** | **Tighten CORS Regex** | Restrict `allow_origin_regex` to `https://fixsure(-[a-z0-9-]+)?\.vercel\.app` | `backend/app/main.py` | 15 min | Low | Random `*.vercel.app` origins rejected |
| **7** | **Add Dynamic `sitemap.ts` for SEO** | Generate `sitemap.xml` dynamically from `/catalog/categories`, `/brands`, `/models`, `/blogs` (excluding `/management`, `/dashboard`) | `frontend/src/app/sitemap.ts` | 2 hrs | Low | `/sitemap.xml` returns valid XML with all published device/brand pages |
| **8** | **GitHub Actions CI Pipeline** | Add `.github/workflows/ci.yml` running `pytest` + `tsc --noEmit` + `next build` on every PR/push | `.github/workflows/ci.yml` | 2 hrs | Low | Automated checks gate every commit |

---

## Next 30 Days (P2 — Business, UX, Storage & Financial Maturity)

| # | Finding | Recommended Solution | Effort | Cost Impact |
|---|---|---|---|---|
| **9** | **Move Media Uploads from Postgres Base64 to Object Storage** | Migrate `MediaAsset` storage to Vercel Blob or Cloudflare R2 (keep URL in DB) | 1 day | ₹0–₹500/mo free tier |
| **10** | **Online Payment Gateway (Razorpay / Cashfree)** | Integrate Razorpay Orders + Webhook verification for prepaid bookings & B2B invoices | 2–3 days | ~2% per transaction |
| **11** | **GST-Compliant Tax Invoices** | Add HSN/SAC code, 18% GST split (CGST/SGST or IGST), and business GSTIN fields to PDF/HTML invoices | 1 day | ₹0 |
| **12** | **Transactional Email Upgrade (Resend / AWS SES)** | Replace Gmail SMTP (500/day cap) with Resend/SES on `noreply@fixsure.in` + SPF/DKIM/DMARC | 0.5 day | ₹0 free tier (3,000/mo) |
| **13** | **Automated Telemetry Retention & Purge** | Scheduled cleanup of `api_telemetry_logs` and `analytics_events` older than 90 days | 0.5 day | Keeps Neon free/launch storage lean |

---

## Next 90 Days & Long-Term (P3 — B2B & Operational Scale)

| # | Feature | Scope |
|---|---|---|
| **14** | **Enterprise B2B Portal** | Corporate customer accounts with GSTIN, multiple authorized contacts, PO numbers, SLA timers, and consolidated monthly billing |
| **15** | **Auto Spare-Part Reservation** | Reserve `SparePart` stock automatically when a booking is confirmed and deduct on completion |
| **16** | **WhatsApp Business Cloud API Alerts** | Opt-in booking confirmation, technician ETA, and invoice delivery via official Meta WhatsApp Cloud API |
| **17** | **DPDP Act Self-Service Controls** | Customer data export (JSON) and account anonymization/deletion workflow |
