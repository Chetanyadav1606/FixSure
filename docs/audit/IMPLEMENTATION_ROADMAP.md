# FixSure — Phased Implementation Roadmap (Approval Gate)

> **STOPPING AT PHASE 9 APPROVAL GATE:** No application code, database schemas, or deployment settings have been modified during this audit. Implementation begins only after your explicit approval.

---

## Phase A — Immediate Pre-Launch Compliance & Security Gate (P0 / P1, ~1–2 Days)
1. **Cookie Consent Banner (`LEG-01`, P0):** Add accessible **Accept All / Reject Non-Essential** banner gating `AnalyticsTracker.tsx`.
2. **Missing Statutory Pages & Disclosures (`LEG-02`, P1):**
   - Create `/refund-policy` and `/pricing` pages + footer links.
   - Add **Legal Business Name, Full Registered Address, and Grievance Officer** block to Footer, `/contact`, `/privacy-policy`, and `/terms-conditions` *(requires your input)*.
3. **Owner Security & DNS Actions (`SEC-01`, `SEC-02`, P0):**
   - Enroll Super Admin TOTP 2FA in `/management` → **Security & 2FA**.
   - Verify `fixsure.in` / `www.fixsure.in` DNS in Vercel and disable `vercel_authentication` on Production (keep Preview protected & isolated on a separate Neon branch).

---

## Phase B — Technical Reliability, SEO & UX Polish (P1 / P2, ~3–4 Days)
1. **SEO & Caching (`SEO-01`, `PERF-01`):** Add `metadataBase`, `rel="canonical"`, `LocalBusiness`/`Service` JSON-LD, `Sitemap:` in `robots.ts`, and `Cache-Control: s-maxage=60` on public `/catalog/*` GETs.
2. **Self-Service Rescheduling & Cost Breakdown (`FEATURE-02`, `FEATURE-08`):** Allow verified customers to reschedule upcoming bookings from `/dashboard` and display clear INR itemized breakdown.
3. **Order Detail Drawer & Invoice Auth Fix (`UI-06`, `SEC-06`):** Add full Order Detail Drawer in `/management` and authenticated blob download for invoices.
4. **Test & Cleanup Hygiene (`TECH-03`, `TECH-04`):** Update `test_e2e_live.py` to email+password auth and add 90-day telemetry/analytics retention cleanup.

---

## Phase C — Operational Differentiation & Scale (P1 / P2, ~1–2 Weeks)
1. **Object Storage Migration (`TECH-01`):** Move `MediaAsset` uploads from Postgres Base64 to Vercel Blob or Cloudflare R2.
2. **Device Condition Passport & QC Checklist (`FEATURE-03`, `FEATURE-06`):** Before/after repair photos & post-repair sensor checklist in `/technician` and `/booking/[code]`.
3. **Online Payment Gateway (`TECH-02`):** Integrate Razorpay Orders + HMAC-SHA256 webhook verification + GST tax invoice split (when approved).
