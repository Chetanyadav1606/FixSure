# FixSure — Production Release Checklist

Complete every item below **in order** before disabling `vercel_authentication` Deployment Protection on Production:

- [x] **1. Code Hardening & Tests:** `pytest tests/test_api_flows.py -v` (`8/8` passed) and `npm run build` (`23` routes, `0` errors).
- [x] **2. Legacy Surface Removal:** `/api/v1/auth/otp/*` and `/api/v1/admin/*` return `404`.
- [x] **3. Fail-Closed Configuration:** Hosted environments reject placeholder `SECRET_KEY` / `OTP_PEPPER` and disable `dev_otp`.
- [x] **4. Disaster Recovery Verification:** Isolated `pg_dump` / `psql` restore verified (`users`, `device_models`, `bookings`, `admin_security_profiles`).
- [ ] **5. Preview Environment Isolation (Owner / Vercel):** Assign a separate Neon branch `DATABASE_URL` + unique `SECRET_KEY`, `OTP_PEPPER`, `APP_ENV=preview`, `ENABLE_DEV_OTP_PREVIEW=false` to Vercel `Preview`.
- [ ] **6. Super Admin TOTP 2FA Enrollment (Owner):** Sign in at `https://fixsure-zeta.vercel.app/management`, open **Security & 2FA**, scan QR code, verify 6-digit code, and save the 8 recovery codes offline.
- [ ] **7. Owner Password Rotation (Owner):** Rotate your Super Admin password to a fresh password never shared in chat or logs.
- [ ] **8. Custom Domain DNS Verification (Owner):** Add the A/CNAME records shown in Vercel Domains for `fixsure.in` and `www.fixsure.in` at your domain registrar and confirm SSL certificate issuance.
- [ ] **9. Final Production Deployment & Public Access Approval (Owner):** Approve pushing Phase 1 hardening to `main`, deploying to Production, and disabling `vercel_authentication` on Production (keeping Preview protected).
