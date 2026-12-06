# FixSure — Independent Cybersecurity Assessment (OWASP-Aligned)

> **Assessment Mode:** Non-destructive source, configuration, database-schema, and HTTP-header inspection. No live exploitation or destructive testing was performed against production.

---

## 1. Executive Security Summary

FixSure implements several strong foundational security controls: `scrypt` password hashing, HMAC-SHA256 hashed OTPs with 5-minute TTL and attempt caps, server-side pricing calculations, `session_version` token revocation, a PostgreSQL partial unique index (`uq_single_super_admin`) enforcing a single Super Admin, and `AuditLog` tracking.

However, **critical and high-severity configuration/surface issues** must be addressed before unrestricted public commercial launch:

---

## 2. Detailed Findings

### [P0 — Critical] Vercel Preview Environment Lacks `APP_ENV=production` & Secrets, Exposing Dev Phone-OTP Bypass
- **Evidence:** `vercel env ls production` shows `APP_ENV`, `SECRET_KEY`, `OTP_PEPPER`, and `SMTP_*` are configured **only** for the `Production` environment, not `Preview`. Meanwhile, `backend/app/config.py` defaults to `app_env="development"`, `secret_key="dev-only-fixsure-secret-key-change-in-production-32b"`, and `enable_dev_otp_preview=True`. Furthermore, `backend/app/routers/auth.py` lines 506–564 expose `/api/v1/auth/otp/request` and `/api/v1/auth/otp/verify` whenever `not settings.is_production`, returning `dev_otp` in the API response and allowing passwordless login by phone number (including the Super Admin's phone `+919136392005`!).
- **Affected Component:** `backend/app/config.py`, `backend/app/routers/auth.py`, Vercel Preview env configuration.
- **Business Impact:** Any accessible Vercel Preview URL would allow an attacker to request a `dev_otp` for any phone number and sign in without a password or email verification.
- **Recommended Remediation:**
  1. **Remove `/api/v1/auth/otp/request` and `/api/v1/auth/otp/verify` completely** from `auth.py` (update `test_e2e_live.py` to use email+password login).
  2. Configure `APP_ENV`, `SECRET_KEY`, `OTP_PEPPER`, and `ENABLE_DEV_OTP_PREVIEW=false` across **Preview** as well as Production in Vercel, and refuse app startup if `SECRET_KEY` equals the default dev string when `VERCEL=1`.

---

### [P0 — Critical] Vercel Deployment Protection (`vercel_authentication`) Blocks Public Traffic
- **Evidence:** Vercel deployment metadata (`dpl_Fnc8xSrGvTeX1GYSayVVuRfvRVrF`) reports `"deploymentProtection": ["vercel_authentication"]`, and `vercel domains ls` reports `0 Domains found` under the team while `fixsure.in` / `www.fixsure.in` remain unverified in the Domains UI.
- **Affected Component:** Vercel project settings & DNS.
- **Business Impact:** Real customers visiting `fixsure-zeta.vercel.app` cannot access the website without Vercel SSO authentication, and the custom domain `fixsure.in` is not yet live.
- **Recommended Remediation:** Add the Vercel DNS verification records at the `fixsure.in` registrar, verify `fixsure.in` + `www.fixsure.in`, and disable `vercel_authentication` on Production once ready for public launch.

---

### [P1 — High] Super Admin TOTP 2FA Not Yet Enrolled on Production (`totp_enabled=False`)
- **Evidence:** Inspection of Neon `admin_security_profiles` showed `user_id=5, totp_enabled=False, has_totp=True, rc_count=8`.
- **Affected Component:** Production Super Admin account (`chetanvy017@gmail.com`).
- **Business Impact:** Until enrolled, `/management/login` only requires email + password without a second factor.
- **Recommended Remediation:** Log in to `/management` → **Security & 2FA**, scan the TOTP QR code with an authenticator app, verify a 6-digit code to flip `totp_enabled=True`, and store the 8 recovery codes offline.

---

### [P1 — High] Missing Security Response Headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`)
- **Evidence:** `vercel curl / --deployment https://fixsure-zeta.vercel.app -I` returned `Strict-Transport-Security`, but omitted `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Content-Security-Policy`.
- **Affected Component:** `vercel.json` / `frontend/next.config.ts`.
- **Business Impact:** Reduced defense-in-depth against clickjacking, MIME-sniffing, and XSS script injection.
- **Recommended Remediation:** Add standard security headers in `next.config.ts` `headers()` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a scoped `Content-Security-Policy`).

---

### [P1 — High] Legacy Duplicate `/api/v1/admin/*` Router Still Mounted
- **Evidence:** `backend/app/main.py` mounts `admin.router` (`/api/v1/admin/*`) alongside `management.py`, `command_center.py`, and `control_center.py`. `admin.py` uses `require_roles("admin")` without the CSRF check enforced in `require_super_admin`.
- **Affected Component:** `backend/app/main.py`, `backend/app/routers/admin.py`.
- **Business Impact:** Doubles the administrative API surface to maintain and audit.
- **Recommended Remediation:** Deprecate and remove `backend/app/routers/admin.py` (or migrate any remaining `/admin` test fixtures to `/management`).

---

### [P2 — Medium] Permissive CORS Regex (`https://.*\.vercel\.app`) & File Upload Validation
- **Evidence:** `backend/app/main.py` line 29 sets `allow_origin_regex=r"https://.*\.vercel\.app"` with `allow_credentials=True`.
- **Affected Component:** `backend/app/main.py`.
- **Business Impact:** Any third-party app hosted on `*.vercel.app` can issue credentialed cross-origin requests if cookies are `SameSite=None` (currently `SameSite=Lax` mitigates CSRF for state-changing requests, though GET reads remain exposed to CORS if regex matches).
- **Recommended Remediation:** Restrict `allow_origin_regex` strictly to `https://fixsure(-[a-z0-9-]+)?\.vercel\.app` and explicit custom domains (`https://fixsure.in`, `https://www.fixsure.in`).

---

### [P2 — Medium] In-Process / DB-Only Rate Limiting Without Edge Throttling
- **Evidence:** Login lockout (`5` attempts / `900s`) and OTP cooldown (`30s`) work at the per-account DB level, but public endpoints (`/auth/login`, `/auth/register`, `/content/contact`, `/enquiries`, `/analytics/track`) lack IP-based edge/WAF rate limiting.
- **Recommended Remediation:** Enable Vercel WAF / Rate Limiting rules on `/api/v1/auth/*` and `/api/v1/analytics/track` to prevent credential stuffing or DB bloat.

---

### Verified Controls (No Issues Found)
- **Git History Secrets:** `git log --all --full-history -- "*.env" ".env*"` confirmed only `.env.example` was ever committed; no `.env` or credentials exist in Git history.
- **SQL Injection:** All queries use SQLAlchemy ORM parameterized statements.
- **IDOR / Customer Isolation:** Customer bookings, addresses, devices, warranties, and support tickets scope queries by `user_id == current_user.id` and hide `is_internal_note=True` messages from customers (verified in `test_api_flows.py`).
- **Server-Side Pricing:** `POST /api/v1/bookings` computes prices exclusively from `DeviceIssuePrice` and `Coupon` rows in the database.
