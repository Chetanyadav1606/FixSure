# FixSure — Admin & Deployment Guide

## 1. Admin Console (`/admin`)
Sign in via the **Login** button using the seeded admin mobile number (`+919999900001` in development).
- **Bookings & Dispatch:** View all customer bookings and assign available city technicians.
- **Technicians:** View technician profiles, city assignments, and completed job counts.
- **Serviceable Pincodes:** Add new 6-digit pincodes mapped to active cities without editing source code.
- **Website Configuration:** Update support phone, email, and service hub address dynamically.
- **Audit Logs:** Review all admin mutations with actor role, action, entity, and timestamp.

## 2. Technician Portal (`/technician`)
Sign in using `+919999900002` (development fixture).
- View assigned bookings, customer service address, and repair scope.
- Progress status from `assigned` → `in_progress` → `completed` with diagnostic notes and Pay-after-Service payment recording.

## 3. Production Checklist
1. Set `APP_ENV=production` and `ENABLE_DEV_OTP_PREVIEW=false`.
2. Generate strong 32+ byte random values for `SECRET_KEY` and `OTP_PEPPER`.
3. Configure `DATABASE_URL` to managed PostgreSQL and run `alembic upgrade head`.
4. Populate production cities, pincodes, device catalog, and pricing via Admin APIs/UI (do **not** run development `app.seed` blindly in production).
