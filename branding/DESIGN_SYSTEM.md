# FixSure — Luxury Design System Specification

**Design Philosophy:** *Quiet Technical Luxury* — marrying the precision of a flagship hardware brand with the warmth and reliability of an executive doorstep service.

---

## 1. Color Palette

Derived directly from the primary `FixSure` logo (`9.39.29 PM.jpeg`) and elevated for WCAG AA contrast across light and dark surfaces:

### Brand & Accent Colors
| Token | Hex | Role & Usage |
|---|---|---|
| `--fs-navy-950` | `#071426` | Deepest ink, dark modal backdrop, high-contrast footer bottom bar |
| `--fs-navy-900` | `#0B1F3A` | **Primary Brand Navy** — Footer background, dark hero split cards, primary headings, `"Sure"` wordmark ink |
| `--fs-royal-700` | `#163E7A` | **Primary Interactive Blue** — Secondary CTAs, active navigation indicators, links, focus rings |
| `--fs-royal-600` | `#1E4E9A` | Hover state for Royal Blue interactive elements |
| `--fs-gold-500` | `#C59B43` | **Primary Metallic Gold** — `"Fix"` wordmark tone, primary `"Book Repair"` CTA accent, trust icons, hairline accents |
| `--fs-gold-600` | `#A9812D` | Hover state for Gold buttons / high-contrast gold text on white (`>= 4.5:1` for large/bold text) |
| `--fs-gold-100` | `#F7F1E3` | Soft champagne tint for premium badges (`Pick & Drop Available`, warranty pills) |

### Neutral & Surface Hierarchy
| Token | Hex | Role & Usage |
|---|---|---|
| `--fs-bg-page` | `#F9F8F6` | Warm Alabaster / Ivory page canvas (replaces harsh `#F8F9FA`) |
| `--fs-bg-subtle` | `#F2F4F7` | Cool neutral section alternation & search bar surface |
| `--fs-surface` | `#FFFFFF` | Cards, sticky header, modals, price summary sidebar |
| `--fs-border` | `#E4E7EC` | Crisp `1px` card & divider hairlines |
| `--fs-border-gold` | `rgba(197, 155, 67, 0.35)` | Elevated hover border for featured cards & active selections |
| `--fs-ink-primary` | `#0B1F3A` | Headings & key prices |
| `--fs-ink-secondary` | `#475467` | Body copy, subtitles, descriptions |
| `--fs-ink-muted` | `#667085` | Captions, strikethrough MRP, breadcrumb separators |

### Semantic Status Colors
| Token | Hex | Role |
|---|---|---|
| `--fs-success` | `#15803D` / `#ECFDF3` | Pincode serviceable, booking confirmed, warranty active |
| `--fs-warning` | `#B45309` / `#FEF3C7` | Slot filling fast / diagnostic required notice |
| `--fs-danger` | `#B91C1C` / `#FEF2F2` | Validation errors, discount % badge (muted crimson, never neon `#FF0000`) |

---

## 2. Typography

- **Display / Headings:** `'Plus Jakarta Sans'`, `'Inter'`, sans-serif — geometric precision with subtle warmth. Tight tracking (`-0.02em`) on `h1`–`h3`.
- **Body / UI:** `'Inter'`, system-ui, sans-serif — crisp legibility at `14px–16px`, tabular numbers (`font-variant-numeric: tabular-nums`) on all **INR (`₹`) prices** so columns align cleanly.
- **Scale:**
  - Hero `h1`: `clamp(2.25rem, 4vw, 3.5rem)` (`36px–56px`), weight `700`, line-height `1.12`
  - Section `h2`: `clamp(1.625rem, 2.5vw, 2.25rem)` (`26px–36px`), weight `700`, line-height `1.2`
  - Card Title `h3`: `1.125rem` (`18px`), weight `600`, line-height `1.35`
  - Body: `1rem` (`16px`) / `0.9375rem` (`15px`), weight `400`, line-height `1.6`
  - Micro / Labels / Eyebrows: `0.75rem` (`12px`), uppercase, tracking `0.08em`, weight `600`

---

## 3. Spacing, Radii & Elevation

- **Container Max Width:** `1280px` (`max-w-7xl`) with `24px` (`px-6`) desktop horizontal padding and `16px` (`px-4`) mobile padding.
- **Section Rhythm:** `64px–88px` vertical padding on desktop; `48px` on mobile.
- **Border Radii:**
  - Cards & Feature Containers: `16px` (`rounded-2xl`)
  - Hero Split Media / Modals: `20px` (`rounded-2xl` / `20px`)
  - Buttons & Inputs: `10px` (`rounded-[10px]`) — architectural, not overly bubbly
  - Search Bar & Filter Chips: `9999px` (`rounded-full`)
- **Shadows (Restrained & Layered):**
  - Resting Card: `0 1px 2px rgba(11, 31, 58, 0.04), 0 0 0 1px #E4E7EC`
  - Hover Card: `0 14px 30px -10px rgba(11, 31, 58, 0.12), 0 0 0 1px rgba(197, 155, 67, 0.45)`
  - Sticky Header (scrolled): `0 8px 24px -8px rgba(11, 31, 58, 0.08)`

---

## 4. Core Component Specifications

1. **Primary CTA Button (`Book Doorstep Repair`):**
   - Deep Navy `#0B1F3A` background with `#FFFFFF` text and subtle gold border/shimmer on hover (`#163E7A`), OR Brushed Gold `#C59B43` with `#0B1F3A` bold ink on dark navy hero/footer surfaces.
   - Smooth `200ms cubic-bezier(0.22, 1, 0.36, 1)` lift (`translateY(-1px)`).
2. **Composite City + Device Search Bar:**
   - Single pill container (`height: 48px` in header or `56px` in hero) combining a clickable **City Selector** (`Mumbai ▾` modal trigger) + live debounced **Device Model Search** with thumbnail dropdown.
3. **Device Category & Brand Cards:**
   - Pure white `#FFFFFF` surface, `1px solid #E4E7EC`, generous internal padding (`24px`), crisp icon/device render, subtle gold hairline accent on hover.
4. **Repair Issue Card & Sticky Price Summary:**
   - Left 2-column grid of issue cards (`Screen Replacement`, `Battery Replacement`, etc.) with clean icon, `(i)` scope modal trigger, INR price (`tabular-nums`), optional strikethrough MRP + champagne/crimson discount pill, `"Pick & Drop Available"` tag, and `+ Add` / `✓ Added` toggle.
   - **Guest Cart Freedom:** Allow users to **add repairs to their cart freely as a guest** and see live INR totals in the sticky Price Summary sidebar; trigger the `+91` OTP Auth Modal **only when clicking `Proceed to Book`** (and preserve cart state seamlessly).
5. **Floating Support / WhatsApp Control:**
   - Positioned with `bottom: 24px; right: 24px` and explicit safe-area clearance on mobile so it **never** overlaps the category cards or bottom CTAs.
