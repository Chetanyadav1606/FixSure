# FixSure — Page-by-Page UI/UX Audit

> **Visual Identity:** Deep Navy (`#0B1F3A`), Midnight (`#080F1C`), Royal Blue (`#163E7A`), Metallic Gold (`#C59B43`), Warm Ivory (`#F9F8F6`), White (`#FFFFFF`).

---

## 1. Page-by-Page Findings

| Finding ID | Affected Page / File | Description | Evidence | Business Impact | Severity | Recommended Solution | Complexity |
|---|---|---|---|---|---|---|---|
| **UI-01** | Homepage (`CinematicHero.tsx`) | Hero video defaults to `/media/fixsure-hero-cinematic-desktop.mp4` which is not yet uploaded, so it gracefully falls back to `fixsure-hero-poster.webp`. | `frontend/public/media/` contains `fixsure-brand-film-60s.mp4`, `fixsure-hero-poster.webp`, `fixsure-brand-film-thumbnail.webp` (no hero MP4 yet). | Reduced hero motion impact until hero loop MP4 is supplied. | **P2** | Supply compressed 8–12s hero MP4 or configure URL in `/management` → CMS → Homepage Media. | Low |
| **UI-02** | Homepage & Global (`layout.tsx`, `Footer.tsx`) | No dedicated `/pricing` or `/refund-policy` navigation links in header/footer; users must drill into a specific model to see prices. | `frontend/src/components/Footer.tsx` & `Header.tsx` lack `/pricing` & `/refund-policy`. | Price-comparison shoppers and compliance reviewers cannot view transparent pricing ranges upfront. | **P1** | Add `/pricing` (live DB summary by category/service) and `/refund-policy` routes + footer links. | Low |
| **UI-03** | Homepage (`ExplodedPhone3D.tsx`) | Interactive Hardware Explorer currently uses a dark layered button stack rather than photorealistic exploded component imagery. | `ExplodedPhone3D.tsx` renders 8 interactive layer buttons with gold highlight & live catalog price lookup. | Functional and accessible, but visual hardware realism can be elevated with layered component renders. | **P3** | Optionally pair each layer with a crisp transparent studio component image. | Medium |
| **UI-04** | Booking & Checkout (`checkout/page.tsx`) | Checkout requires email verification prior to booking submission; if a guest arrives with items in cart, `openAuthWithCallback` preserves cart in `localStorage` and resumes checkout after login. | `FixSureContext.tsx` + `checkout/page.tsx`. | Good cart preservation, though adding an inline "Sign in or Register to complete booking" summary banner above the address form improves clarity. | **P2** | Add clear step indicator (`1. Cart → 2. Account → 3. Address & Slot → 4. Confirm`) on `/checkout`. | Low |
| **UI-05** | Technician Portal (`/technician/page.tsx`) | Technician portal uses basic job cards; lacks customer-facing photo upload for pre/post repair Device Condition Passport. | `frontend/src/app/technician/page.tsx`. | Limits visual proof of device condition before and after doorstep service. | **P2** | Add before/after photo upload slots tied to `MediaAsset` on job completion. | Medium |
| **UI-06** | Admin Control Center (`/management/page.tsx`) | Rebuilt cleanly with Deep Navy sidebar + Ivory main workspace + Gold accents. However, Orders list (`bookings`) lacks an inline full-detail drawer showing address snapshot, internal notes, and payment recording form in one view. | `management/page.tsx` lines 1252–1296. | Admin must inspect invoice or use status dropdown; inline payment/reschedule/technician controls speed up ops. | **P2** | Add an expandable Order Detail Drawer in `/management` → Orders. | Medium |
| **UI-07** | Public Pages (`layout.tsx`, `AuthModal.tsx`) | No Cookie Consent banner (`Accept` / `Reject`) rendered on initial visit. | Search across `frontend/src/` returned zero cookie/consent banner components. | Non-compliant with consent-before-non-essential-analytics expectations. | **P0** | Add a minimal, accessible bottom-bar Cookie Consent banner gating `AnalyticsTracker.tsx`. | Low |
| **UI-08** | Legal Pages (`warranty-policy`, `privacy-policy`, `terms-conditions`) | Recently updated with comprehensive FixSure coverage, exclusions, and disclaimers; still use placeholder/incomplete business address & no Grievance Officer block. | `Footer.tsx`, `privacy-policy/page.tsx`. | Incomplete statutory disclosures under Indian E-Commerce Rules. | **P1** | Add Business Entity Name, Full Registered Address, and Grievance Officer block once Owner provides details. | Low |

---

## 2. Responsive & Accessibility Summary
- **Verified Viewports:** Local Chromium checks (`rea/capture_browser_scenario`) at `1440×900` and `320×640` recorded `0` page errors and no horizontal overflow on `/`.
- **Accessibility Gaps:** `BrandFilmSection.tsx` modal supports `Escape` and focus return; however, a full automated `axe-core` WCAG 2.2 AA scan across `/checkout`, `/dashboard`, and `/management` has not yet been executed in CI.
