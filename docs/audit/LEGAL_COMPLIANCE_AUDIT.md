# FixSure — Indian E-Commerce & Pre-Launch Legal Compliance Audit

> **Disclaimer:** This is a technical and operational compliance-readiness exercise based on *"The Prompt I Run Before a Website Goes Live"* and current Indian statutory frameworks. It is **not** a substitute for qualified legal counsel.

---

## 1. Applicable Indian Legal Framework & Commencement Status

| Statute / Rules | Current Legal Status (Verified) | Key FixSure Impact |
|---|---|---|
| **Consumer Protection (E-Commerce) Rules, 2020** | **In Force** | Requires legal entity name, full physical address, Grievance Officer name/email/phone & acknowledgment/redressal timelines, cancellation/refund policy, and transparent pricing without hidden charges. |
| **Information Technology Act, 2000 & IT (SPDI) Rules, 2011 / Intermediary Guidelines, 2021** | **In Force** | Requires published Privacy Policy, reasonable security practices, and Grievance Officer details. |
| **Digital Personal Data Protection Act, 2023 & DPDP Rules, 2025 (G.S.R. 846(E))** | **Staggered Commencement:** Phase 1 (Data Protection Board) effective **Nov 13, 2025**; Phase 2 (Consent Manager, Rule 4) effective **Nov 13, 2026**; Phase 3 (Core Data Fiduciary obligations — Rules 3, 5–16, 22–23: explicit notice/consent, breach notification, access/erasure/grievance rights) effective **May 13, 2027**. | FixSure should implement itemized consent, cookie/analytics opt-out, data minimization, and self-service access/deletion workflows ahead of the **May 13, 2027** enforcement deadline. |

---

## 2. All 16 Pre-Launch Compliance Requirements

| # | Requirement | Status | Finding ID & Evidence | Required Action |
|---|---|---|---|---|
| **1** | **Privacy Policy** | **NEEDS A LAWYER** | `LEG-03`: `/privacy-policy` exists and accurately describes email/phone/address collection and doorstep device privacy, but lacks legal entity name, Data Protection/Grievance Officer contact, retention periods, and DPDP Rule 3 itemized notice language. | Update with Owner entity details and have an Indian technology/privacy lawyer review. |
| **2** | **Terms and Conditions** | **NEEDS A LAWYER** | `LEG-04`: `/terms-conditions` covers upfront pricing, cancellations, pay-after-service, and independent repair disclaimer, but needs governing law/jurisdiction city and legal entity name. | Add governing law/jurisdiction (e.g. Mumbai, Maharashtra) and obtain legal review. |
| **3** | **Refund and Cancellation Policy** | **NEEDS MY INPUT** | `LEG-02`: Dedicated `/refund-policy` route does not exist (only brief mention inside `/terms-conditions`). | Confirm exact cancellation cutoff (e.g. free before technician dispatch, inspection fee if declined at doorstep) and refund SLA (e.g. 5–7 working days), then create `/refund-policy`. |
| **4** | **Cookie Consent (Genuine Accept & Reject)** | **NEEDS MY INPUT** (Code Ready to Build) | `LEG-01` (**P0**): No cookie banner exists; `AnalyticsTracker.tsx` sends `POST /api/v1/analytics/track` unconditionally on every page load, and auth sets `fixsure_session` / `fixsure_csrf`. | Implement a Cookie Consent banner with genuine **Accept All** and **Reject Non-Essential** buttons; block `AnalyticsTracker.tsx` unless user accepts analytics. |
| **5** | **Unticked Consent Checkbox on Forms** | **DONE** | `AuthModal.tsx` (`acceptTerms` defaults `false`) and `FaqContactSection.tsx` (`privacyConsent` defaults `false`) both require explicit unticked opt-in before submission. | Verified compliant. |
| **6** | **Data Minimisation** | **DONE** | Signup collects only name, email, `+91` phone, password; `AnalyticsTracker.tsx` uses ephemeral `sessionStorage` IDs and excludes `/management` & `/admin`; no Aadhaar/PAN/card numbers stored. | Verified compliant; add 90-day retention purge for telemetry/analytics logs (`TECH-04`). |
| **7** | **Analytics, Trackers & Third-Party Scripts Inventory** | **DONE** | `layout.tsx` & `package.json`: Zero Google Analytics, Meta Pixel, Hotjar, or ad trackers. Only **first-party** `AnalyticsTracker.tsx` (`/api/v1/analytics/track`), self-hosted/Next `next/font/google` (`Inter`, `Plus Jakarta Sans`), and **Neon Postgres / Gmail SMTP / Vercel** on backend. | Disclose this exact inventory in `/privacy-policy`. |
| **8** | **Legal Business Name & Full Address** | **NEEDS MY INPUT** | `LEG-02` (**P1**): `Footer.tsx` & `SiteSetting` currently show `"Mumbai, Navi Mumbai & Thane (Doorstep Service)"` — no registered legal entity name (e.g. Proprietorship / LLP / Pvt Ltd) or full street address/PIN. | Owner must supply exact legal entity name, GSTIN (if registered), and full office/registered address. |
| **9** | **Grievance Officer Details** | **NEEDS MY INPUT** | `LEG-02` (**P1**): Zero occurrences of Grievance Officer name, email, phone, or redressal timeline across `frontend/src/`. | Owner must designate a Grievance Officer (name, email, phone) with statutory 48h acknowledgment / 30-day resolution disclosure. |
| **10** | **Genuine Customer Reviews Only** | **DONE** | `page.tsx` & `content.py`: `testimonials.enabled` is `false` with `items: []`; zero fabricated reviews or star ratings exist anywhere. | Keep disabled until real verified post-repair reviews are collected. |
| **11** | **Honest & Substantiated Marketing Claims** | **DONE** | `CinematicHero.tsx` & `BrandFilmSection.tsx`: Only policy-backed claims (*Doorstep Service, Transparent Pricing, Repair Warranty, Pay After Service*) and explicit *"Illustrative AI-generated brand story"* disclosure; no fake arrival-time guarantees or inflated customer counts. | Verified compliant. |
| **12** | **No Fake Countdowns, Scarcity or Hidden Charges** | **DONE** | `checkout/page.tsx` & `bookings.py`: Zero countdown timers, zero fake `"only 1 slot left"` scarcity, and transparent INR breakdown (`subtotal - discount = total`). | Verified compliant. |
| **13** | **Image, Icon & Font Licensing** | **DONE** | `package.json` & `public/`: Uses MIT-licensed `lucide-react` icons, SIL OFL `Inter` & `Plus Jakarta Sans` via `next/font/google`, and original FixSure-generated images & Owner-supplied `FixSure_Website_Final.mp4` (with Gemini corner marks removed). | Keep prompt/generation records on file. |
| **14** | **Meaningful Image Alt Text** | **DONE** | `Select-String` found zero empty `alt=""` on content images; key brand/showcase/film images carry descriptive `alt` attributes. | Verified compliant. |
| **15** | **Applicable Indian Laws & Additional Risks** | **NEEDS A LAWYER** | E-Waste (Management) Rules 2022 (handling replaced lithium batteries/screens), Legal Metrology/GST invoicing once turnover/registration applies, and DPDP Rules 2025 (effective May 13, 2027). | Obtain formal Indian legal & CA/GST review prior to scaling commercial operations. |
| **16** | **About Us, Contact Us & Pricing Pages** | **NEEDS MY INPUT** | `/about-us` and `/contact` exist (`DONE`), while a dedicated **`/pricing`** overview page is missing (`LEG-02`). | Add `/pricing` page summarizing live catalog repair price ranges by device category. |
