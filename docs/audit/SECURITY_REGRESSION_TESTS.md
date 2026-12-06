# FixSure — Security & Functional Regression Test Suite

**Command:** `cd backend && .\.venv\Scripts\python.exe -m pytest tests/test_api_flows.py -v`  
**Latest Result:** **8 passed, 1 warning in 17.26s**

| Test Case | Coverage | Result |
|---|---|---|
| `test_health_and_catalog` | `/health`, 4 categories, 17+ brands, search, model issues | **PASSED** |
| `test_locations_and_pincode_validation` | Cities, serviceable/unserviceable pincodes, slots | **PASSED** |
| `test_full_booking_lifecycle_and_rbac` | Legacy `/admin` & `/auth/otp/*` `404`, customer `403` on `/management/*`, booking idempotency, coupon, cancellation | **PASSED** |
| `test_custom_email_signup_login_recovery_and_security` | Email signup, OTP verify, duplicate `409`, logout, returning login (case/whitespace normalization), password reset & old-token revocation | **PASSED** |
| `test_customer_addresses_devices_and_warranties` | Customer CRUD + cross-customer ownership isolation | **PASSED** |
| `test_super_admin_security_catalog_enquiries_and_cms` | `uq_single_super_admin` DB constraint, TOTP 2FA login, enquiry reply, CMS XSS `<script>` sanitization | **PASSED** |
| `test_command_center_analytics_support_health_and_finance` | Visitor tracking & `/management` exclusion, ticket ownership isolation, internal note hiding, inventory CRUD/adjust, expenses, feature-flag password reauth (`403`/`200`), CSV exports | **PASSED** |
| `test_phase1_security_hardening_mfa_replay_and_legacy_removal` | Customer-login token MFA bypass blocked (`403`), TOTP replay blocked (`401`), invalid media upload rejected (`422`), unenrolled MFA restricted to `/security/status` (`200`) & blocked from `/command/overview` (`403`) | **PASSED** |
