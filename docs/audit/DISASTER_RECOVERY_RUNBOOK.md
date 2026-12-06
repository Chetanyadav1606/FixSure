# FixSure — Database Backup & Disaster Recovery Runbook

## 1. Recovery Objectives
- **RPO (Recovery Point Objective):** `<= 24 hours` on Neon Free/Launch daily snapshots (or `<= 1 minute` with Neon Point-in-Time Recovery / branch restore on paid plans).
- **RTO (Recovery Time Objective):** `<= 30 minutes` for database branch promotion or logical `pg_dump` restore into a fresh Neon branch.

## 2. Backup Verification Procedure (Non-Destructive)
Never restore directly over the active Production database. Always restore into an **isolated branch or temporary database** first:

1. **Create Logical Snapshot:**
   ```bash
   pg_dump "$PRODUCTION_DATABASE_URL" --format=plain --no-owner --no-acl > fixsure_backup_$(date +%Y%m%d).sql
   ```
2. **Restore into Isolated Database / Neon Branch:**
   ```bash
   createdb -h <host> -U <user> fixsure_restore_verify
   psql "$ISOLATED_RESTORE_URL" -f fixsure_backup_YYYYMMDD.sql
   ```
3. **Verify Critical Row Counts:**
   ```sql
   SELECT
     (SELECT count(*) FROM users) AS users,
     (SELECT count(*) FROM device_models) AS models,
     (SELECT count(*) FROM bookings) AS bookings,
     (SELECT count(*) FROM admin_security_profiles) AS admin_sec;
   ```
4. **Promote / Cut Over:** Update `DATABASE_URL` in Vercel Production environment variables to the verified Neon branch, redeploy, and run smoke checks.

## 3. Observed Local Restore Test Result (2026-12-05)
- Restored `scratch/fixsure_backup_test.sql` into isolated `fixsure_restore_test` database and dropped it afterward.
- Verified row counts: `users: 146 | models: 28 | bookings: 48 | admin_sec: 1`.
