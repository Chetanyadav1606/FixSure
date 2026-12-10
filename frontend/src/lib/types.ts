export interface City {
  id: number;
  name: string;
  slug: string;
  state: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon_name: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logo_key: string;
  logo_url?: string | null;
  description?: string | null;
  category_slugs?: string[] | null;
  is_active?: boolean;
  model_count?: number;
}

export interface DeviceModel {
  id: number;
  name: string;
  slug: string;
  series?: string | null;
  image_url?: string | null;
  is_popular: boolean;
  category_id: number;
  brand_id: number;
  brand_name?: string | null;
  brand_slug?: string | null;
  category_slug?: string | null;
}

export interface DeviceIssuePrice {
  price_id: number;
  issue_id: number;
  issue_name: string;
  issue_slug: string;
  description?: string | null;
  icon_name: string;
  estimated_duration_mins: number;
  warranty_days: number;
  mrp_inr: string | number;
  sale_price_inr: string | number;
  discount_percent: number;
  doorstep_available: boolean;
  pickup_available: boolean;
}

export interface User {
  id: number;
  phone: string;
  name?: string | null;
  email?: string | null;
  role: "customer" | "technician" | "admin" | "super_admin";
  is_active: boolean;
  terms_accepted_at?: string | null;
}

export interface SavedAddress {
  id: number;
  user_id: number;
  label: string;
  flat_no: string;
  building_name?: string | null;
  street_address: string;
  landmark?: string | null;
  area: string;
  city_id?: number | null;
  pincode: string;
  state: string;
  is_default: boolean;
}

export interface CustomerDevice {
  id: number;
  user_id: number;
  device_model_id?: number | null;
  brand_name: string;
  model_name: string;
  nickname?: string | null;
  serial_last4?: string | null;
  created_at: string;
}

export interface WarrantyItem {
  booking_code: string;
  device_model_name: string;
  issue_name: string;
  warranty_days: number;
  service_date: string;
  expires_on: string;
  is_active: boolean;
}

export interface Slot {
  id: number;
  city_id: number;
  slot_date: string;
  start_time: string;
  end_time: string;
  label: string;
  remaining_capacity: number;
}

export interface PincodeCheck {
  pincode: string;
  serviceable: boolean;
  city_id?: number | null;
  city_name?: string | null;
  area_name?: string | null;
  doorstep_supported: boolean;
  pickup_supported: boolean;
  message: string;
}

export interface BookingItem {
  id: number;
  repair_issue_id: number;
  issue_name_snapshot: string;
  mrp_inr_snapshot: string | number;
  unit_price_inr_snapshot: string | number;
  warranty_days_snapshot: number;
}

export interface BookingStatusHistory {
  id: number;
  from_status?: string | null;
  to_status: string;
  notes?: string | null;
  created_at: string;
}

export interface Booking {
  id: number;
  booking_code: string;
  status: string;
  service_mode: string;
  payment_method: string;
  payment_status: string;
  repair_date: string;
  repair_time_label: string;
  pincode: string;
  address_snapshot: Record<string, string>;
  subtotal_inr: string | number;
  discount_inr: string | number;
  coupon_code?: string | null;
  total_inr: string | number;
  customer_notes?: string | null;
  cancellation_reason?: string | null;
  device_model_name?: string | null;
  city_name?: string | null;
  technician_name?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  created_at: string;
  items: BookingItem[];
  status_history: BookingStatusHistory[];
}

export interface SiteConfig {
  company: {
    name?: string;
    tagline?: string;
    support_phone?: string;
    support_email?: string;
    whatsapp_number?: string;
    office_address?: string;
    operating_hours?: string;
    pay_after_service_enabled?: boolean;
    online_payment_enabled?: boolean;
    warranty_summary?: string;
    social_links?: Record<string, string>;
  };
  testimonials: {
    enabled: boolean;
    items: Array<{ name: string; city: string; device: string; quote: string }>;
  };
  faqs: {
    items: Array<{ q: string; a: string }>;
  };
  homepage_media?: {
    hero_poster_url?: string;
    hero_video_desktop_url?: string;
    hero_video_mobile_url?: string;
    hero_video_webm_url?: string;
    hero_autoplay?: boolean;
    brand_film_enabled?: boolean;
    brand_film_url?: string;
    brand_film_thumbnail_url?: string;
    brand_film_vtt_url?: string;
    brand_film_heading?: string;
    brand_film_description?: string;
    brand_film_cta_text?: string;
    brand_film_placement?: string;
  };
  interactive_repair?: {
    enabled?: boolean;
    eyebrow?: string;
    heading?: string;
    description?: string;
    default_position?: number;
    show_restore_button?: boolean;
    cta_text?: string;
    cta_href?: string;
    support_widget_enabled?: boolean;
    categories?: Array<{
      id: string;
      label: string;
      description: string;
      before_image_url: string;
      after_image_url: string;
      mobile_before_url?: string;
      mobile_after_url?: string;
      cta_href: string;
    }>;
  };
  website_experience?: {
    intro_enabled?: boolean;
    intro_duration_ms?: number;
    intro_frequency?: "once_per_session" | "always" | "off";
    emergency_disable_all?: boolean;
    hero_eyebrow?: string;
    hero_headline_primary?: string;
    hero_headline_accent?: string;
    hero_description?: string;
    hero_cta_text?: string;
    hero_poster_url?: string;
    hero_video_desktop_url?: string;
    hero_video_mobile_url?: string;
    animations_enabled?: boolean;
    animation_intensity?: "subtle" | "balanced" | "cinematic";
    hardware_explorer?: {
      enabled?: boolean;
      eyebrow?: string;
      heading?: string;
      description?: string;
    };
    section_order?: string[];
    section_visibility?: Record<string, boolean>;
  };
}
