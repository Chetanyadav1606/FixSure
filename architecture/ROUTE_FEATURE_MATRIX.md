# FixSure — Route & Feature Matrix

Complete map of FixSure's public catalog, booking engine, informational pages, and role-based dashboards.

| Route | Module / Purpose | Key Capabilities |
|---|---|---|
| `/` | Homepage | Cinematic flagship hero, working city selector, Bento device showcase, Before/After slider, 3D exploded anatomy, 3D-tilt brands, craftsmanship journey |
| `/repair/mobile-repair` | Mobile Phone Repair | Server-rendered category page with 17+ brands & popular models |
| `/repair/tablet-repair` | Tablet Repair | Dedicated tablet brand & model catalog |
| `/repair/macbook-repair` | MacBook Repair | Dedicated MacBook & laptop brand/model catalog |
| `/repair/smartwatch-repair` | Smartwatch Repair | Dedicated smartwatch catalog with mobile safe-area clearance |
| `/screen-replacement` | Screen Replacement | Focused display replacement brand selector |
| `/iphone-repair` | Apple Doorstep Care | Dedicated Apple hub linking to iPhone, iPad, MacBook, and Apple Watch |
| `/repair-brand/[brand]` | Brand Models | Series filter pills, live model search, and model cards |
| `/brand-issues/[model]` | Hardware Repair Configurator | Issue cards with INR pricing, MRP/discount pills, `(i)` scope modal, guest cart, and sticky Price Summary |
| `/mobile-phone-repair-in-[city]` | City Service Landing Pages | Dynamic city landing pages backed by `cities` table |
| `/checkout` | Doorstep Checkout | Customer details, address + live pincode validation, real slot availability, coupon validation, Pay after Service |
| `/booking/[code]` & `/track` | Confirmation & Tracking | Persistent order code, timeline status history, printable receipt |
| `/about-us`, `/contact`, `/faq`, `/blogs`, `/blogs/[slug]` | Editorial & Support | Real DB-backed contact/support submission, FAQ search, and blog articles |
| `/warranty-policy`, `/privacy-policy`, `/terms-conditions` | Legal & Policies | Dedicated pre-populated policy routes with tabbed navigation |
| `/dashboard` | Customer Dashboard | Profile, saved addresses, active/past bookings, cancel, receipt, warranty, support |
| `/admin` | Admin Dashboard | Full CRUD for catalog, pricing, cities/pincodes, slots, coupons, bookings, technicians, settings, audit logs |
| `/technician` | Technician Dashboard | Assigned schedule, authorized service details, status progression, diagnostics & completion notes |
