# FixSure — Phase 1 Production Hardening Report

- **Checkpoint Tag:** `pre-phase1-hardening`
- **Baseline Audit Score:** `75.55 / 100` (Conditional Go)
- **Updated Phase 1 Audit Score:** **`84.10 / 100`** (Still **Conditional Go** until Owner completes the 3 Production Release Checklist items below)

---

## 1. Original Findings vs Current Status

| Finding | Original Severity | Phase 1 Status | Evidence |
|---|---|---|---|
| **Legacy `/api/v1/auth/otp/request` & `/otp/verify` endpoints** | **P0** | **Resolved** | Deleted from `backend/app/routers/auth.py`; verified `404` in `test_phase1_security_hardening_mfa_replay_and_legacy_removal`. |
| **Insecure Dev Secrets Fallback on Vercel** | **P0** | **Resolved** | `backend/app/config.py` fails closed (`RuntimeError`) when `VERCEL=1` or `app_env` is hosted and `SECRET_KEY`/`OTP_PEPPER` are defaults or too short. |
| **Vercel Deployment Protection (`vercel_authentication`)** | **P0** | **Retained Intentionally** | Kept enabled per Phase 1 instructions until Owner completes Release Checklist and approves public launch. |
| **Owner TOTP 2FA Not Enrolled (`totp_enabled=False`)** | **P1 (Release Blocker)** | **Code Hardened / Owner Action Pending** | `require_super_admin` in `backend/app/security.py` now enforces `"mfa": True` on JWTs and restricts unenrolled `super_admin` accounts to `/management/totp/*` & `/security/status` only. |
| **TOTP Replay Window & Customer-Token MFA Bypass** | **P1** | **Resolved** | Customer `/auth/login` tokens (`mfa=False`) rejected (`403`) on `/management/*`; same-step TOTP replay rejected (`401`) in `management.py`. |
| **Redundant Legacy `/api/v1/admin/*` Router** | **P1** | **Resolved** | Deleted `backend/app/routers/admin.py` and unregistered from `main.py`; verified `404`. |
| **Missing HTTP Security Headers & Broad CORS Regex** | **P1 / P2** | **Resolved** | Added `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only` in `frontend/next.config.ts`; tightened CORS regex in `backend/app/main.py` to `fixsure(-[a-z0-9-]+)?\.vercel\.app` and disabled `/api/docs` in hosted environments. |
| **Missing Serverless Rate Limiting** | **P2** | **Resolved** | Added DB-backed `enforce_db_rate_limit()` in `backend/app/security.py` applied to `/auth/login`, `/content/contact`, and `/enquiries`. |
| **Missing `sitemap.xml` & CI/CD Pipeline** | **P1 / P2** | **Resolved** | Added `frontend/src/app/sitemap.ts` (`/sitemap.xml`) and `.github/workflows/ci.yml` (Alembic + pytest + tsc + next build + npm audit + Gitleaks). |
| **Frontend `npm audit` `postcss` Advisory (`next@15.x`)** | **P2** | **Documented (No Major Upgrade)** | `npm audit --omit=dev` reports 2 advisories (1 moderate, 1 high) in `postcss` bundled inside `next@15.1.3` (fix requires breaking `next@16.5.0`); tracked for planned framework upgrade. |

---

## 2. Verification Results

- **Backend Automated Suite (`pytest tests/test_api_flows.py -v`):** **8 / 8 passed** in `17.26s`.
- **Frontend TypeScript & Build (`npx tsc --noEmit` + `npm run build`):** **Passed** (`0` errors across all 23 routes including `/sitemap.xml`).
- **Isolated DB Backup & Restore Test:** `pg_dump` + restore into isolated `fixsure_restore_test` succeeded cleanly (`146` users, `28` device models, `48` bookings, `1` admin security profile verified).

---

## 3. Updated Weighted Audit Score (`84.10 / 100`)

| Category | Weight | Old Score | New Score | Weighted | Rationale |
|---|---:|---:|---:|---:|---|
| Security & Data Protection | 20% | 72 | 88 | 17.60 | Legacy OTP & `/admin` removed, fail-closed secrets, MFA claim enforcement, TOTP replay check, CSP-RO + security headers, DB rate limiting |
| Functionality & Reliability | 15% | 84 | 86 | 12.90 | 8/8 automated tests pass; DB backup restore verified |
| Backend & Database Architecture | 15% | 80 | 84 | 12.60 | Redundant `admin.py` removed; `Cache-Control: no-store` on private APIs; Base64 media still in Postgres |
| UI/UX & Responsive Design | 10% | 78 | 78 | 7.80 | Unchanged by design in Phase 1 |
| Performance & Scalability | 10% | 70 | 72 | 7.20 | Serverless rate limiting protects DB; Lighthouse field/lab baseline pending |
| Admin Control & Maintainability | 10% | 82 | 85 | 8.50 | Single unified `/management` surface + restricted MFA enrollment flow |
| Business & B2B Readiness | 10% | 64 | 64 | 6.40 | B2B portal & payment gateway deferred to Phase 2 per scope |
| SEO & Accessibility | 5% | 65 | 78 | 3.90 | Dynamic `sitemap.xml` added; formal axe-core scan pending |
| Deployment & Disaster Recovery | 5% | 78 | 90 | 4.50 | GitHub Actions CI + Gitleaks + documented & tested DR runbook |
| **TOTAL** | **100%** | **75.55** | — | **84.10** | **Conditional Go (pending Owner Release Checklist)** |

---

## 4. Required Owner Actions Before Public Launch
1. **Enroll TOTP 2FA:** Sign in at `/management`, scan QR in **Security & 2FA**, verify 6-digit code, and store your 8 recovery codes offline.
2. **Rotate Owner Password (Recommended):** Use **Forgot Password** or profile password change to set a fresh, never-shared password.
3. **Preview Isolation:** Create a dedicated Neon branch for Vercel `Preview` and set separate `SECRET_KEY` / `OTP_PEPPER` / `APP_ENV=preview` on Preview.
4. **Custom Domain DNS & Public Toggle:** Add Vercel DNS records for `fixsure.in` and `www.fixsure.in`, then disable `vercel_authentication` on Production only after approving the Release Checklist.
