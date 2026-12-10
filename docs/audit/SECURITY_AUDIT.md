# FixSure — Cybersecurity Audit

---

## 1. Security Posture Summary
Core authentication and authorization controls are **strong**: `scrypt` password hashing, HMAC-SHA256 email OTPs (5-min TTL, 5 max attempts, 30s cooldown), `session_version` token invalidation, single-Super-Admin PostgreSQL partial unique index (`uq_single_super_admin`), MFA-claim gating (`mfa=True`), TOTP replay detection, fail-closed hosted secret checks, legacy `/admin/*` & `/auth/otp/*` removal (`404`), DB-backed rate limiting, CSRF validation on cookie mutations, and clean Git history (zero `.env` or secret files committed).

---

## 2. Security Findings

| Finding ID | Affected Page / File | Description | Evidence | Business Impact | Severity | Recommended Solution | Complexity |
|---|---|---|---|---|---|---|---|
| **SEC-01** | Vercel Production Deployment | `vercel_authentication` Deployment Protection is active on `fixsure-zeta.vercel.app`, and `fixsure.in` / `www.fixsure.in` DNS records are unverified. | Vercel deploy output (`"deploymentProtection": ["vercel_authentication"]`). | Public customers cannot access the live site until DNS is verified and Deployment Protection is disabled on Production. | **P0** | Verify `fixsure.in` DNS, complete checklist, then disable `vercel_authentication` on Production (keep on Preview). | Low |
| **SEC-02** | Neon DB (`admin_security_profiles`) | Designated Super Admin (`chetanvy017@gmail.com`, `user_id=5`) has `totp_enabled=False`. | Neon query: `{'id': 1, 'user_id': 5, 'totp_enabled': False, 'has_totp': True, 'rc_count': 8}`. | `/management` restricts access to enrollment endpoints until completed, so Owner must finish 2FA setup. | **P0** | Sign in at `/management`, scan QR in **Security & 2FA**, and store 8 recovery codes offline. | Low |
| **SEC-03** | Vercel `Preview` Environment | `Preview` shares Neon `DATABASE_URL` config pattern unless pointed to an isolated Neon branch. | `vercel env ls preview` shows `DATABASE_URL` configured; must confirm it points to a non-production Neon branch. | Risk of Preview tests mutating production customer records. | **P1** | Assign a dedicated Neon Preview branch `DATABASE_URL` and separate `SECRET_KEY` / `OTP_PEPPER` in Vercel Preview. | Low |
| **SEC-04** | `frontend/next.config.ts` | `Content-Security-Policy-Report-Only` is active (good for testing) with `'unsafe-inline' 'unsafe-eval'` for Next.js compatibility, not yet enforced as `Content-Security-Policy`. | `frontend/next.config.ts` lines 14–18. | Report-only mode logs violations without blocking inline script injection. | **P2** | Monitor CSP reports on Preview, tighten `script-src`, and promote to enforcing `Content-Security-Policy`. | Low |
| **SEC-05** | `frontend/package.json` (`next@15.1.3`) | `npm audit --omit=dev` reports 2 advisories (1 moderate, 1 high) in `postcss <=8.5.22` bundled inside `next@15.x`; remediation requires `next@16.5.0`. | `npm audit --omit=dev` output. | Build-time PostCSS advisory (does not run untrusted user CSS at runtime). | **P3** | Track `next@16.x` upgrade as a separate tested milestone. | Medium |
| **SEC-06** | `backend/app/routers/management.py` (`bookings/{code}/invoice`) | Invoice `<a>` links in `/management` open `/api/v1/management/bookings/{code}/invoice` directly in a new tab; relies on `HttpOnly` session cookie rather than Bearer header. | `management/page.tsx` line 1288. | Works when `fixsure_session` cookie is set (same-origin on Vercel), but fails if cross-origin localhost `:3000` -> `:8000` without cookie. | **P2** | Fetch invoice with `mgmtFetch` blob or ensure same-origin proxy on `/api/v1`. | Low |
