# FixSure — Homepage Visual Concept & Responsive Direction

**Goal:** Deliver an unmistakable, luxury-grade FixSure experience—built around quiet technical authority, transparent INR pricing, and effortless doorstep booking.

---

## 1. Homepage Visual Concept ("Architectural Concierge")

FixSure opens with an **editorial Deep Navy & Warm Ivory split hero**:

- **Left Column (52%):**
  - Subtle gold eyebrow pill with the Shield + Wrench emblem: `DOORSTEP DEVICE CARE`
  - Confident `Plus Jakarta Sans` headline: **Precision Device Repair, Delivered at Your Doorstep.**
  - Concise subcopy explaining transparent upfront INR pricing, trained technicians, and pay-after-service convenience.
  - **Embedded Quick-Start Bar:** Integrated `[City Selector ▾ | Search your device model...]` pill + primary Gold/Navy CTA button (`Book a Repair →`).
  - **3 Minimalist Trust Pillars** (1-line micro-row, configurable): `Transparent INR Pricing` · `Pay After Service` · `Doorstep & Pick-Up Options` (no invented customer counts or unverified warranty numbers).
- **Right Column (48%):**
  - Clean, **copy-free `4:3` lifestyle crop** of the FixSure uniformed technician at a customer's doorstep with the precision toolkit (`WhatsApp Image 2026-10-31 at 9.39.31 PM (2).jpeg`), framed inside a `rounded-2xl` card with a subtle `#0B1F3A` edge gradient and a floating glassmorphic status pill (`Technician at Your Doorstep` — no fake metrics).

---

## 2. Homepage Section-by-Section Architecture

1. **Sticky Glass Header (`72px` desktop / `60px` mobile):**
   - Left: Compact transparent `FixSure` wordmark (`9.39.29 PM` trimmed).
   - Center: 4 clean category links (`Mobile Phone`, `Tablet`, `MacBook`, `Smartwatch`) + `Screen Repair` dropdown/link.
   - Right: Working City Selector pill (`Select City ▾`), Search icon/bar, Cart count badge (when items > 0), and Account icon (`Login / Dashboard`).
2. **Hero Section (Split Editorial):**
   - Deep Navy (`#0B1F3A`) atmospheric backdrop with subtle radial royal-blue glow (`#163E7A` at 18% opacity)—no heavy gradients—paired with the cropped doorstep technician photography.
3. **Device Category Grid (`Select Your Device`):**
   - Clean `#F9F8F6` ivory background.
   - **Desktop:** 4-column spacious cards (`Mobile Phone`, `Tablet`, `MacBook`, `Smartwatch`) with crisp vector/studio visuals, subtle `1px` border, and gold-tinted hover lift.
   - **Mobile/Tablet:** Clean `2×2` grid with generous bottom clearance so floating support controls never obscure card labels.
4. **Popular Brands Grid (`Brands We Service`):**
   - **Desktop:** 6-column balanced grid covering 17+ brands (Apple, Samsung, OnePlus, Xiaomi, Vivo, Oppo, Google, Realme, Nothing, Motorola, etc.) on dark glass 3D-tilt tiles.
   - **Mobile:** Horizontal scroll snap or clean `3-column` compact grid with `"View All Brands"` toggle.
5. **Core Repair Services Strip (`What We Fix`):**
   - 5–6 clean architectural cards (`Screen Replacement`, `Battery Replacement`, `Charging Port`, `Water Damage`, `Motherboard & Diagnostics`, `Software Solutions`) using crisp custom line icons in Deep Navy + Gold (not cropped poster icons), linking directly to `/screen-replacement` or device selector.
6. **How FixSure Works (3-Step Doorstep Process):**
   - `01. Select Device & Issue` → `02. Choose Doorstep Slot` → `03. Pay After Service`
   - Clean horizontal numbered timeline on desktop; vertical stepped cards on mobile.
7. **Why FixSure (Trust & Quality Standards):**
   - 4–6 balanced editorial cards on `#FFFFFF` with gold-outlined Shield + Wrench accents (`Trained Technicians`, `Upfront INR Pricing`, `Safe Device Handling`, `Doorstep & Pick-Up`). Strictly factual and configurable—no invented certifications or fake review counts.
8. **Customer Testimonials (Conditional / Data-Driven):**
   - Rendered **only** when genuine verified review records exist in configuration/database. Hidden cleanly by default until real reviews are supplied.
9. **Deep Navy Footer (`#0B1F3A`):**
   - Inverse Gold + White `FixSure` logo (`9.39.29 PM` inverse variant) + `YOUR RELIABLE FIX`.
   - 4 structured columns: `Services`, `Serviceable Cities` (configurable), `Company & Policies` (`/about-us`, `/contact`, `/faq`, `/warranty-policy`, `/privacy-policy`, `/terms-conditions`), and `Contact` (configurable).
   - Independent brand trademark disclaimer at bottom.

---

## 3. Desktop vs. Mobile UX Approach

| Dimension | Desktop (`>= 1024px`) | Tablet (`768px–1023px`) | Mobile (`375px–430px`) |
|---|---|---|---|
| **Navigation** | Full horizontal nav + inline City & Search bar + Cart + Account | Compact nav + Search trigger icon + Account | Logo left + Search icon + Cart + Hamburger drawer (`60px` height) |
| **Hero Layout** | 2-column split (52% copy/search, 48% cropped technician photo) | Stacked editorial hero with `16:10` photo below | Headline + full-width Search/City CTA first, followed by clean `16:10` photo card |
| **Catalog & Issues** | 2-column issue cards + sticky right `360px` Price Summary sidebar | 2-column issue cards + collapsible bottom summary | 1-column issue cards + fixed bottom Price Summary bar (`Proceed to Book`) |
| **Touch & Safe Areas** | Hover gold border + `1px` lift transitions | Generous `44px+` tap targets | `48px` tap targets, `pb-24` bottom clearance for sticky bar & FAB |
| **Legal & Info Pages** | Dedicated pre-selected tabs/routes | Same | Full-width accordion/tab pills with smooth scroll |

---

## 4. Core UX Principles

1. **Guest Cart Freedom:** Users can add/remove repair services and see live INR totals *before* OTP login; authentication triggers only at checkout.
2. **Working City Selector:** Clicking the city selector opens a clean modal/dropdown that updates active city context and serviceability state.
3. **Zero Overlapping Widgets:** Mobile floating support controls respect sticky bottom bars and card grids.
4. **Pre-Populated Legal Routes:** `/warranty-policy`, `/privacy-policy`, and `/terms-conditions` each open directly to their respective policy content.
5. **Luxury Brand Cohesion:** Anchored in FixSure's **Deep Navy + Brushed Gold + Warm Ivory** visual language.
