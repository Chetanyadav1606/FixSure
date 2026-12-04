# FixSure — PostgreSQL Database Schema (`DATABASE_SCHEMA.md`)

**ORM:** SQLAlchemy 2.x · **Migrations:** Alembic · **Engine:** PostgreSQL 16

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    users ||--o{ addresses : owns
    users ||--o{ bookings : places
    users ||--o| technician_profiles : has
    cities ||--o{ serviceable_pincodes : contains
    cities ||--o{ appointment_slots : schedules
    device_categories ||--o{ device_models : groups
    brands ||--o{ device_models : manufactures
    device_models ||--o{ device_issue_prices : priced_for
    repair_issues ||--o{ device_issue_prices : defines
    bookings ||--|{ booking_items : includes
    bookings ||--o{ booking_status_history : tracks
    bookings ||--o| repair_diagnostics : records
    bookings ||--o{ payment_records : settles
```

---

## 2. Table Specifications

### Identity & Access
- **`users`**: `id (PK)`, `phone (UNIQUE, indexed)`, `name`, `email`, `role (customer|technician|admin)`, `is_active`, `created_at`, `updated_at`.
- **`otp_challenges`**: `id (PK)`, `phone (indexed)`, `otp_hash`, `attempts`, `expires_at`, `consumed_at`, `created_at`.
- **`addresses`**: `id (PK)`, `user_id (FK -> users.id)`, `label`, `flat_no`, `building_name`, `street_address`, `landmark`, `area`, `city_id (FK -> cities.id)`, `pincode`, `state`, `is_default`, `created_at`.

### Service Geography & Capacity
- **`cities`**: `id (PK)`, `name`, `slug (UNIQUE)`, `state`, `is_active`, `sort_order`.
- **`serviceable_pincodes`**: `id (PK)`, `city_id (FK)`, `pincode (indexed)`, `area_name`, `doorstep_supported`, `pickup_supported`, `is_active`. Unique `(city_id, pincode)`.
- **`appointment_slots`**: `id (PK)`, `city_id (FK)`, `slot_date`, `start_time`, `end_time`, `label`, `max_capacity`, `booked_count`, `is_active`. Unique `(city_id, slot_date, start_time)`.

### Device & Repair Catalog
- **`device_categories`**: `id (PK)`, `name`, `slug (UNIQUE)`, `description`, `icon_name`, `sort_order`, `is_active`.
- **`brands`**: `id (PK)`, `name`, `slug (UNIQUE)`, `logo_key`, `sort_order`, `is_active`.
- **`device_models`**: `id (PK)`, `category_id (FK)`, `brand_id (FK)`, `name`, `slug (UNIQUE)`, `series`, `image_url`, `is_popular`, `sort_order`, `is_active`.
- **`repair_issues`**: `id (PK)`, `name`, `slug (UNIQUE)`, `description`, `icon_name`, `estimated_duration_mins`, `warranty_days`, `sort_order`, `is_active`.
- **`device_issue_prices`**: `id (PK)`, `device_model_id (FK)`, `repair_issue_id (FK)`, `city_id (FK nullable)`, `mrp_inr (NUMERIC(10,2))`, `sale_price_inr (NUMERIC(10,2))`, `doorstep_available`, `pickup_available`, `is_active`. Unique `(device_model_id, repair_issue_id, city_id)`.

### Booking Engine & Operations
- **`coupons`**: `id (PK)`, `code (UNIQUE)`, `description`, `discount_type (percent|flat)`, `discount_value`, `min_order_inr`, `max_discount_inr`, `valid_from`, `valid_until`, `usage_limit`, `used_count`, `is_active`.
- **`bookings`**: `id (PK)`, `booking_code (UNIQUE)`, `idempotency_key (UNIQUE)`, `customer_id (FK -> users.id)`, `technician_id (FK -> users.id nullable)`, `city_id (FK)`, `device_model_id (FK)`, `slot_id (FK nullable)`, `address_snapshot (JSONB)`, `pincode`, `repair_date`, `repair_time_label`, `service_mode (doorstep|pickup)`, `payment_method (pay_after_service|online_pending)`, `payment_status (pending|paid|refunded)`, `status (pending|confirmed|assigned|in_progress|completed|cancelled)`, `subtotal_inr`, `discount_inr`, `coupon_code`, `total_inr`, `customer_notes`, `cancellation_reason`, `created_at`, `updated_at`.
- **`booking_items`**: `id (PK)`, `booking_id (FK)`, `repair_issue_id (FK)`, `issue_name_snapshot`, `mrp_inr_snapshot`, `unit_price_inr_snapshot`, `warranty_days_snapshot`.
- **`booking_status_history`**: `id (PK)`, `booking_id (FK)`, `from_status`, `to_status`, `changed_by_user_id (FK)`, `notes`, `created_at`.
- **`technician_profiles`**: `id (PK)`, `user_id (FK UNIQUE)`, `employee_code (UNIQUE)`, `city_id (FK)`, `specialties`, `is_available`, `completed_jobs_count`.
- **`repair_diagnostics`**: `id (PK)`, `booking_id (FK UNIQUE)`, `technician_id (FK)`, `checklist_json (JSONB)`, `diagnostic_notes`, `parts_used`, `completed_at`, `created_at`.
- **`payment_records`**: `id (PK)`, `booking_id (FK)`, `amount_inr`, `method`, `status`, `reference_no`, `recorded_by_user_id (FK)`, `created_at`.

### Content, Support, Config & Audit
- **`support_requests`**: `id (PK)`, `user_id (FK nullable)`, `booking_id (FK nullable)`, `name`, `email`, `phone`, `subject`, `message`, `status (open|in_review|resolved)`, `created_at`.
- **`blog_posts`**: `id (PK)`, `title`, `slug (UNIQUE)`, `excerpt`, `content_md`, `category`, `is_published`, `published_at`, `created_at`.
- **`site_settings`**: `id (PK)`, `key (UNIQUE)`, `value_json (JSONB)`, `updated_by_user_id (FK nullable)`, `updated_at`.
- **`audit_logs`**: `id (PK)`, `actor_user_id (FK nullable)`, `actor_role`, `action`, `entity_type`, `entity_id`, `details_json (JSONB)`, `created_at`.
