# FixSure — Image & Visual Asset Mapping

**Source Assets:** `public/brand-assets/*.jpeg`  
**Scope:** Exact asset-to-section mapping across Desktop, Mobile, Header, Footer, Hero, Catalog, and Informational pages, plus required asset prep and exclusions.

---

## 1. Asset-to-Section Mapping Table

| Website Section / Surface | Selected Source Asset | Required Prep / Variant | Desktop Placement | Mobile Placement | Notes |
|---|---|---|---|---|---|
| **Global Sticky Header (Light)** | `WhatsApp Image 2026-10-31 at 9.39.29 PM.jpeg` | Transparent PNG/SVG **wordmark-only** (no tagline, no paper bg, no watermark) | Left-aligned, `36px` height (`~122px` width) | Left-aligned, `28px–30px` height (`~98px` width) | Crisp, instant readability at small nav height. |
| **Global Footer (Deep Navy `#0B1F3A`)** | `WhatsApp Image 2026-10-31 at 9.39.29 PM.jpeg` | Transparent **inverse variant** (Gold `Fix` + White `Sure` + White `YOUR RELIABLE FIX`) | Top of Column 1 (`180px` width) | Top of stacked footer (`160px` width) | High contrast against `#0B1F3A` navy background. |
| **Favicon & App Touch Icons** | `WhatsApp Image 2026-10-31 at 9.39.31 PM (2).jpeg` (Top-left badge) | Extracted/vectorized **Shield + Phone + Wrench** gold SVG (`#C59B43`) | Browser tab `32×32` & `16×16` | Home screen `180×180` | Scales cleanly without text blur. |
| **Homepage Hero — Right Visual Panel** | `WhatsApp Image 2026-10-31 at 9.39.31 PM (2).jpeg` (Center photography only) | **Tight copy-free lifestyle crop** (`~y: 12%–68%`, `x: 18%–100%`) showing uniformed technician, toolkit & customer in background—excluding all poster headlines, badges & footer bar | Right 48% split card (`aspect-[4/3]` or `aspect-[5/4]`, `rounded-2xl`, subtle navy-to-transparent edge scrim) | Full-width `aspect-[16/10]` visual card below hero CTA | Communicates real doorstep service without using the poster as a cluttered background. |
| **How It Works / Doorstep Trust Visual** | `WhatsApp Image 2026-10-31 at 9.39.31 PM (2).jpeg` (Precision toolkit detail) | Optional secondary tight crop focusing on the gloved hands + FixSure diagnostic kit (`aspect-[16/10]`) **OR** clean custom UI/iconography | Left/right editorial feature frame | Stacked above 3-step process | Only if cropped cleanly with zero poster text. |
| **Auth / Login Modal Left Panel** | Extracted **Shield + Phone + Wrench** SVG + `9.39.29 PM` inverse/light logo | Vector emblem + clean navy/gold UI card | Left `42%` deep-navy panel (`#0B1F3A`) | Compact top header banner inside modal | Establishes immediate trust and brand consistency. |
| **About Us — Brand Heritage Card** | `WhatsApp Image 2026-10-31 at 9.39.30 PM.jpeg` | Watermark-cropped 3D embossed ivory brand plate (`rounded-2xl`, subtle border) | Editorial showcase block beside brand story | Full-width `16:9` brand card | Gives tactile luxury depth where large scale is appropriate. |
| **Device Categories, Brands, Repair Issues** | **Studio product renders & official brand marks** | Photorealistic WebP renders + crisp SVG brand marks | Asymmetric Bento showcase, 6-col brand grid, 2-col issue cards | Responsive Bento stack, 2-col brand grid, 1-col issue cards | Never crop low-res icons from `9.39.31 PM.jpeg`. |

---

## 2. Assets Explicitly Excluded (Do Not Use)

| Excluded Asset | Reason for Exclusion |
|---|---|
| `WhatsApp Image 2026-10-31 at 9.39.30 PM (1).jpeg` | Wordmark reads as `FixSurGe` instead of `FixSure`; includes unrelated `"PROFESSOR"` badge; aggressive neon/esports styling clashes with luxury trust. |
| `WhatsApp Image 2026-10-31 at 9.39.31 PM (1).jpeg` | 4-panel presentation collage; slanted beveled typography looks dated compared to `9.39.29 PM.jpeg`. |
| `WhatsApp Image 2026-10-31 at 9.39.31 PM.jpeg` | Dark composite social flyer with lens flares and baked-in service icon text; unusable for responsive web UI. |
| Full uncropped `WhatsApp Image 2026-10-31 at 9.39.31 PM (2).jpeg` | Contains hardcoded marketing claims (`1000+ happy customers`), hardcoded phone (`9152613559`), and hardcoded city list (`Mumbai, Navi Mumbai & Thane`). Must **never** be used uncropped as a hero or banner. |

---

## 3. Recommended Asset Improvements & Production Checklist

Before writing frontend code, prepare these clean web-ready derivatives in `public/brand/`:

1. `public/brand/fixsure-logo-light.svg` (or high-DPI transparent `.png`) — Trimmed primary `FixSure` wordmark (without tagline) for the white sticky header.
2. `public/brand/fixsure-logo-full.svg` — Trimmed primary `FixSure` + `YOUR RELIABLE FIX` for light editorial surfaces.
3. `public/brand/fixsure-logo-inverse.svg` — Gold `Fix` + White `Sure` + White `YOUR RELIABLE FIX` for the `#0B1F3A` Deep Navy footer and dark hero cards.
4. `public/brand/fixsure-emblem.svg` — Vectorized Shield + Smartphone + Wrench gold emblem (`#C59B43`) for favicon, trust seals, and Auth Modal.
5. `public/brand/doorstep-technician-crop.webp` — Clean, copy-free `1600×1200` (`4:3`) crop of the technician & customer doorway scene from `9.39.31 PM (2).jpeg`, color-graded slightly warmer/richer to harmonize with Deep Navy & Gold.
6. `public/brand/fixsure-embossed-showcase.webp` — Watermark-removed `1408×768` crop of `9.39.30 PM.jpeg` for `/about-us`.

> **Note on Device & Brand Imagery:** For device category cards (Mobile, Tablet, MacBook, Smartwatch), brand logos (Apple, Samsung, OnePlus, etc.), and specific phone models (iPhone 15, etc.), use crisp, consistent vector/studio assets—never random stock photos or cropped poster fragments.
