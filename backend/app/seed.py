from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import (
    AppointmentSlot,
    BlogPost,
    Brand,
    City,
    Coupon,
    DeviceCategory,
    DeviceIssuePrice,
    DeviceModel,
    RepairIssue,
    ServiceablePincode,
    SiteSetting,
    TechnicianProfile,
    User,
)


BRAND_DIRECTORY_SPECS: list[tuple[str, str, list[str]]] = [
    ("Apple", "apple", ["mobile-repair", "tablet-repair", "macbook-repair", "smartwatch-repair"]),
    ("Samsung", "samsung", ["mobile-repair", "tablet-repair", "macbook-repair", "smartwatch-repair"]),
    ("OnePlus", "oneplus", ["mobile-repair", "tablet-repair"]),
    ("Xiaomi", "xiaomi", ["mobile-repair", "tablet-repair"]),
    ("Redmi", "redmi", ["mobile-repair"]),
    ("POCO", "poco", ["mobile-repair"]),
    ("Google", "google", ["mobile-repair", "smartwatch-repair"]),
    ("Nothing", "nothing", ["mobile-repair"]),
    ("CMF", "cmf", ["mobile-repair"]),
    ("Vivo", "vivo", ["mobile-repair"]),
    ("OPPO", "oppo", ["mobile-repair"]),
    ("Realme", "realme", ["mobile-repair", "tablet-repair"]),
    ("iQOO", "iqoo", ["mobile-repair"]),
    ("Motorola", "motorola", ["mobile-repair"]),
    ("Honor", "honor", ["mobile-repair"]),
    ("Huawei", "huawei", ["mobile-repair", "smartwatch-repair"]),
    ("Nokia", "nokia", ["mobile-repair"]),
    ("HMD", "hmd", ["mobile-repair"]),
    ("Sony", "sony", ["mobile-repair"]),
    ("ASUS", "asus", ["mobile-repair", "macbook-repair"]),
    ("Lenovo", "lenovo", ["mobile-repair", "tablet-repair", "macbook-repair"]),
    ("Tecno", "tecno", ["mobile-repair"]),
    ("Infinix", "infinix", ["mobile-repair"]),
    ("Itel", "itel", ["mobile-repair"]),
    ("Lava", "lava", ["mobile-repair"]),
    ("Micromax", "micromax", ["mobile-repair"]),
    ("Dell", "dell", ["macbook-repair"]),
    ("HP", "hp", ["macbook-repair"]),
    ("Acer", "acer", ["macbook-repair"]),
    ("MSI", "msi", ["macbook-repair"]),
    ("Microsoft", "microsoft", ["tablet-repair", "macbook-repair"]),
    ("LG", "lg", ["macbook-repair"]),
    ("Garmin", "garmin", ["smartwatch-repair"]),
    ("Amazfit", "amazfit", ["smartwatch-repair"]),
    ("Noise", "noise", ["smartwatch-repair"]),
    ("boAt", "boat", ["smartwatch-repair"]),
    ("Fire-Boltt", "fire-boltt", ["smartwatch-repair"]),
    ("Other Brands", "other-brands", ["mobile-repair", "tablet-repair", "macbook-repair", "smartwatch-repair"]),
]


def ensure_brand_directory(db: Session) -> None:
    """Idempotently populate missing device brands & category mappings without modifying existing admin settings."""
    existing = {b.slug: b for b in db.scalars(select(Brand)).all()}
    changed = False
    for idx, (name, slug, cat_slugs) in enumerate(BRAND_DIRECTORY_SPECS):
        row = existing.get(slug)
        if row is None:
            db.add(
                Brand(
                    name=name,
                    slug=slug,
                    logo_key=slug,
                    category_slugs=cat_slugs,
                    sort_order=idx,
                    is_active=True,
                )
            )
            changed = True
        elif row.category_slugs is None:
            row.category_slugs = cat_slugs
            changed = True
    if changed:
        db.commit()


def run_seed(db: Session) -> None:
    if db.scalar(select(DeviceCategory.id).limit(1)):
        ensure_brand_directory(db)
        return

    # 1. Cities & Serviceable Pincodes
    cities_data = [
        ("Mumbai", "mumbai", "Maharashtra", [("400001", "Fort / South Mumbai"), ("400050", "Bandra West"), ("400053", "Andheri West"), ("400076", "Powai")]),
        ("Navi Mumbai", "navi-mumbai", "Maharashtra", [("400701", "Ghansoli"), ("400703", "Vashi"), ("400706", "Nerul")]),
        ("Thane", "thane", "Maharashtra", [("400601", "Thane West"), ("400607", "Ghodbunder Road")]),
        ("Pune", "pune", "Maharashtra", [("411001", "Camp / MG Road"), ("411004", "Deccan"), ("411057", "Hinjewadi")]),
        ("Bangalore", "bangalore", "Karnataka", [("560001", "MG Road"), ("560034", "Koramangala"), ("560038", "Indiranagar")]),
        ("Hyderabad", "hyderabad", "Telangana", [("500001", "Abids"), ("500081", "HITEC City"), ("500033", "Jubilee Hills")]),
        ("Delhi", "delhi", "Delhi NCR", [("110001", "Connaught Place"), ("110016", "Hauz Khas"), ("110048", "Greater Kailash")]),
        ("Noida", "noida", "Uttar Pradesh", [("201301", "Sector 18"), ("201309", "Sector 62")]),
        ("Panvel", "panvel", "Maharashtra", [("410206", "New Panvel")]),
    ]
    city_objs: list[City] = []
    for idx, (name, slug, state, pincodes) in enumerate(cities_data):
        city = City(name=name, slug=slug, state=state, sort_order=idx, is_active=True)
        db.add(city)
        db.flush()
        city_objs.append(city)
        for pin, area in pincodes:
            db.add(
                ServiceablePincode(
                    city_id=city.id,
                    pincode=pin,
                    area_name=area,
                    doorstep_supported=True,
                    pickup_supported=True,
                    is_active=True,
                )
            )

    # 2. Categories
    cats_data = [
        ("Mobile Phone", "mobile-repair", "Doorstep screen, battery, charging & board repair for flagship smartphones.", "smartphone"),
        ("Tablet", "tablet-repair", "Precision glass, display, and battery care for iPads and Android tablets.", "tablet"),
        ("MacBook", "macbook-repair", "Display, battery, keyboard, and logic board diagnostics for MacBooks.", "laptop"),
        ("Smartwatch", "smartwatch-repair", "Glass, OLED display, and battery service for Apple Watch & wearables.", "watch"),
    ]
    cat_map: dict[str, DeviceCategory] = {}
    for idx, (name, slug, desc, icon) in enumerate(cats_data):
        cat = DeviceCategory(name=name, slug=slug, description=desc, icon_name=icon, sort_order=idx)
        db.add(cat)
        db.flush()
        cat_map[slug] = cat

    # 3. Brands (17 brands)
    brands_list = [
        ("Apple", "apple"), ("Samsung", "samsung"), ("OnePlus", "oneplus"),
        ("Xiaomi", "xiaomi"), ("Vivo", "vivo"), ("Oppo", "oppo"),
        ("Google", "google"), ("Realme", "realme"), ("Motorola", "motorola"),
        ("iQOO", "iqoo"), ("Poco", "poco"), ("Tecno", "tecno"),
        ("Nothing", "nothing"), ("Nokia", "nokia"), ("Honor", "honor"),
        ("Asus", "asus"), ("Huawei", "huawei"),
    ]
    brand_map: dict[str, Brand] = {}
    for idx, (name, slug) in enumerate(brands_list):
        b = Brand(name=name, slug=slug, logo_key=slug, sort_order=idx)
        db.add(b)
        db.flush()
        brand_map[slug] = b

    # 4. Device Models
    models_data = [
        # Apple iPhones
        ("mobile-repair", "apple", "Apple iPhone 16 Pro Max", "apple-iphone-16-pro-max", "iPhone 16", True),
        ("mobile-repair", "apple", "Apple iPhone 16 Pro", "apple-iphone-16-pro", "iPhone 16", True),
        ("mobile-repair", "apple", "Apple iPhone 16", "apple-iphone-16", "iPhone 16", True),
        ("mobile-repair", "apple", "Apple iPhone 15 Pro Max", "apple-iphone-15-pro-max", "iPhone 15", True),
        ("mobile-repair", "apple", "Apple iPhone 15 Pro", "apple-iphone-15-pro", "iPhone 15", True),
        ("mobile-repair", "apple", "Apple iPhone 15 Plus", "apple-iphone-15-plus", "iPhone 15", False),
        ("mobile-repair", "apple", "Apple iPhone 15", "apple-iphone-15", "iPhone 15", True),
        ("mobile-repair", "apple", "Apple iPhone 14 Pro", "apple-iphone-14-pro", "iPhone 14", False),
        ("mobile-repair", "apple", "Apple iPhone 14", "apple-iphone-14", "iPhone 14", True),
        ("mobile-repair", "apple", "Apple iPhone 13", "apple-iphone-13", "iPhone 13", True),
        ("mobile-repair", "apple", "Apple iPhone 12", "apple-iphone-12", "iPhone 12", False),
        # Samsung
        ("mobile-repair", "samsung", "Samsung Galaxy S24 Ultra", "samsung-galaxy-s24-ultra", "Galaxy S", True),
        ("mobile-repair", "samsung", "Samsung Galaxy S24", "samsung-galaxy-s24", "Galaxy S", True),
        ("mobile-repair", "samsung", "Samsung Galaxy S23", "samsung-galaxy-s23", "Galaxy S", False),
        ("mobile-repair", "samsung", "Samsung Galaxy A55 5G", "samsung-galaxy-a55", "Galaxy A", False),
        # OnePlus / Google / Xiaomi / Nothing
        ("mobile-repair", "oneplus", "OnePlus 12", "oneplus-12", "Flagship", True),
        ("mobile-repair", "oneplus", "OnePlus 11R", "oneplus-11r", "R Series", False),
        ("mobile-repair", "google", "Google Pixel 9 Pro", "google-pixel-9-pro", "Pixel 9", True),
        ("mobile-repair", "google", "Google Pixel 8", "google-pixel-8", "Pixel 8", False),
        ("mobile-repair", "xiaomi", "Xiaomi 14", "xiaomi-14", "Xiaomi Flagship", False),
        ("mobile-repair", "nothing", "Nothing Phone (2)", "nothing-phone-2", "Phone Series", False),
        # Tablets
        ("tablet-repair", "apple", "Apple iPad Pro 11 (M4)", "apple-ipad-pro-11-m4", "iPad Pro", True),
        ("tablet-repair", "apple", "Apple iPad Air (M2)", "apple-ipad-air-m2", "iPad Air", True),
        ("tablet-repair", "samsung", "Samsung Galaxy Tab S9", "samsung-galaxy-tab-s9", "Galaxy Tab", False),
        # MacBooks
        ("macbook-repair", "apple", "Apple MacBook Air 13 (M3)", "apple-macbook-air-13-m3", "MacBook Air", True),
        ("macbook-repair", "apple", "Apple MacBook Pro 14 (M3)", "apple-macbook-pro-14-m3", "MacBook Pro", True),
        # Smartwatches
        ("smartwatch-repair", "apple", "Apple Watch Series 9", "apple-watch-series-9", "Series 9", True),
        ("smartwatch-repair", "apple", "Apple Watch Ultra 2", "apple-watch-ultra-2", "Ultra", True),
    ]
    model_objs: list[DeviceModel] = []
    for idx, (cat_slug, b_slug, name, slug, series, popular) in enumerate(models_data):
        m = DeviceModel(
            category_id=cat_map[cat_slug].id,
            brand_id=brand_map[b_slug].id,
            name=name,
            slug=slug,
            series=series,
            is_popular=popular,
            sort_order=idx,
        )
        db.add(m)
        db.flush()
        model_objs.append(m)

    # 5. Repair Issues
    issues_data = [
        ("Screen Replacement", "screen-replacement", "Complete display assembly replacement with precision calibration and touch testing.", "monitor-smartphone", 45, 90, True, False),
        ("Battery Replacement", "battery-replacement", "High-cycle capacity battery replacement with thermal adhesive seal.", "battery-charging", 40, 90, True, False),
        ("Charging Port Repair", "charging-port-repair", "Fixes loose cable connections, slow charging, or non-responsive USB-C / Lightning ports.", "plug", 45, 90, True, False),
        ("Back Panel Replacement", "back-panel-replacement", "Precision rear glass replacement restoring structural finish.", "smartphone", 60, 60, True, False),
        ("Receiver & Speaker Issue", "receiver-speaker-issue", "Resolves muffled call audio, distorted loudspeaker, or microphone faults.", "volume-2", 45, 60, True, False),
        ("Camera Module / Glass", "camera-module-glass", "Fixes cracked camera lens glass, focus issues, or sensor spots.", "camera", 45, 90, True, False),
        ("Face ID / Biometric Repair", "face-id-biometric", "Precision sensor alignment and biometric flex diagnostics.", "scan-face", 120, 90, False, True),
        ("Motherboard Repair", "motherboard-repair", "Component-level IC, power rail, and logic board micro-soldering.", "cpu", 240, 90, False, True),
        ("Water Damage & Diagnostics", "water-damage-diagnostics", "Ultrasonic board cleaning, corrosion treatment, and full hardware inspection.", "droplets", 120, 30, False, True),
        ("Software & OS Recovery", "software-os-recovery", "Boot-loop recovery, firmware restore, and system stability diagnostics.", "settings", 45, 30, True, False),
    ]
    issue_objs: list[tuple[RepairIssue, bool, bool]] = []
    for idx, (name, slug, desc, icon, dur, war, doorstep, pickup) in enumerate(issues_data):
        ri = RepairIssue(
            name=name,
            slug=slug,
            description=desc,
            icon_name=icon,
            estimated_duration_mins=dur,
            warranty_days=war,
            sort_order=idx,
        )
        db.add(ri)
        db.flush()
        issue_objs.append((ri, doorstep, pickup))

    # 6. Model-Specific Pricing (Development Fixtures)
    base_prices = {
        "screen-replacement": (Decimal("22000"), Decimal("14500")),
        "battery-replacement": (Decimal("5200"), Decimal("3900")),
        "charging-port-repair": (Decimal("4800"), Decimal("3600")),
        "back-panel-replacement": (Decimal("9500"), Decimal("4600")),
        "receiver-speaker-issue": (Decimal("4500"), Decimal("3500")),
        "camera-module-glass": (Decimal("6500"), Decimal("4800")),
        "face-id-biometric": (Decimal("8500"), Decimal("6500")),
        "motherboard-repair": (Decimal("11000"), Decimal("7900")),
        "water-damage-diagnostics": (Decimal("1499"), Decimal("999")),
        "software-os-recovery": (Decimal("1499"), Decimal("999")),
    }
    for m in model_objs:
        multiplier = Decimal("1.15") if "Pro Max" in m.name or "Ultra" in m.name or "MacBook" in m.name else Decimal("1.0")
        for ri, doorstep, pickup in issue_objs:
            mrp, sale = base_prices[ri.slug]
            db.add(
                DeviceIssuePrice(
                    device_model_id=m.id,
                    repair_issue_id=ri.id,
                    city_id=None,
                    mrp_inr=(mrp * multiplier).quantize(Decimal("1")),
                    sale_price_inr=(sale * multiplier).quantize(Decimal("1")),
                    doorstep_available=doorstep,
                    pickup_available=True if pickup else False,
                    is_active=True,
                )
            )

    # 7. Appointment Slots (Next 7 days for first 5 major cities)
    slot_windows = [
        (time(10, 0), time(12, 0), "10:00 AM – 12:00 PM"),
        (time(12, 0), time(14, 0), "12:00 PM – 02:00 PM"),
        (time(14, 0), time(17, 0), "02:00 PM – 05:00 PM"),
        (time(17, 0), time(20, 0), "05:00 PM – 08:00 PM"),
    ]
    today = date.today()
    for c in city_objs:
        for d_off in range(7):
            s_date = today + timedelta(days=d_off)
            for st, et, label in slot_windows:
                db.add(
                    AppointmentSlot(
                        city_id=c.id,
                        slot_date=s_date,
                        start_time=st,
                        end_time=et,
                        label=label,
                        max_capacity=5,
                        booked_count=0,
                        is_active=True,
                    )
                )

    # 8. Coupons
    now = datetime.now(timezone.utc)
    db.add(
        Coupon(
            code="FIXSURE200",
            description="Flat ₹200 off on repairs above ₹2,000",
            discount_type="flat",
            discount_value=Decimal("200.00"),
            min_order_inr=Decimal("2000.00"),
            valid_from=now - timedelta(days=1),
            valid_until=now + timedelta(days=365),
        )
    )
    db.add(
        Coupon(
            code="WELCOME10",
            description="10% off up to ₹500 on your first doorstep repair",
            discount_type="percent",
            discount_value=Decimal("10.00"),
            min_order_inr=Decimal("1000.00"),
            max_discount_inr=Decimal("500.00"),
            valid_from=now - timedelta(days=1),
            valid_until=now + timedelta(days=365),
        )
    )

    # 9. Dev Users (Admin, Technician, Customer)
    admin_user = User(phone="+919999900001", name="FixSure Operations Admin", email="admin@fixsure.example", role="admin")
    tech_user = User(phone="+919999900002", name="Arjun Mehta", email="arjun.tech@fixsure.example", role="technician")
    cust_user = User(phone="+919999900003", name="Rohan Sharma", email="rohan@fixsure.example", role="customer")
    db.add_all([admin_user, tech_user, cust_user])
    db.flush()

    db.add(
        TechnicianProfile(
            user_id=tech_user.id,
            employee_code="FS-TECH-001",
            city_id=city_objs[0].id,
            specialties="iPhone, Samsung Flagships, iPad & MacBook",
            is_available=True,
        )
    )

    # 10. Blogs
    blogs = [
        (
            "How to Prepare Your Device Before a Doorstep Repair",
            "prepare-device-before-doorstep-repair",
            "Simple 3-minute checklist—backing up data, disabling Find My temporarily when required, and verifying repair scope.",
            "### 1. Back Up Important Data\nBefore any hardware service, sync your photos and messages to cloud storage.\n\n### 2. Keep Battery Above 20%\nA partially charged device helps our technician run post-repair touch and charging diagnostics smoothly.\n\n### 3. Inspect Together\nAt FixSure, repairs happen right in front of you at your doorstep—you can verify every function before paying.",
            "Customer Guide",
        ),
        (
            "OLED vs. Standard Displays: Understanding Smartphone Screen Quality",
            "oled-vs-standard-displays-smartphone-repair",
            "Why display panel technology affects brightness, True Tone, battery efficiency, and long-term touch response.",
            "Modern flagship phones rely on precision OLED panels with calibrated color profiles and thin bezels. Choosing the right display assembly preserves outdoor visibility, haptic feedback, and battery life.",
            "Technical Insights",
        ),
        (
            "5 Clear Signs Your Smartphone Battery Needs Replacement",
            "signs-smartphone-battery-needs-replacement",
            "Unexpected shutdowns, rapid percentage drops, and thermal throttling explained.",
            "Lithium-ion cells naturally degrade after 500+ charge cycles. When battery health drops below 80%, voltage spikes can throttle your processor. A 40-minute doorstep battery replacement restores peak performance.",
            "Device Care",
        ),
    ]
    for title, slug, excerpt, md, cat in blogs:
        db.add(
            BlogPost(
                title=title,
                slug=slug,
                excerpt=excerpt,
                content_md=md,
                category=cat,
                is_published=True,
                published_at=now,
            )
        )

    # 11. Configurable Site Settings (Official FixSure Contact & Copy)
    db.add(
        SiteSetting(
            key="company",
            value_json={
                "name": "FixSure",
                "tagline": "WE COME. WE FIX. YOU RELAX.",
                "support_phone": "+91 9152613559",
                "support_phone_raw": "9152613559",
                "support_email": "support@fixsure.in",
                "whatsapp_number": "919152613559",
                "website_url": "https://www.fixsure.in",
                "office_address": "Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083",
                "operating_hours": "9:00 AM – 8:00 PM",
                "pay_after_service_enabled": True,
                "online_payment_enabled": False,
                "warranty_summary": "Warranty on Repairs · 100% Satisfaction Guaranteed",
                "social_links": {"instagram": "fixsure.india", "facebook": "fixsure.india", "linkedin": "", "youtube": ""},
            },
        )
    )
    db.add(SiteSetting(key="testimonials", value_json={"enabled": False, "items": []}))
    db.add(
        SiteSetting(
            key="faqs",
            value_json={
                "items": [
                    {"q": "How does FixSure doorstep repair work?", "a": "Select your device model and repair issue, choose a convenient date and time slot, and a verified technician arrives at your address with precision tools."},
                    {"q": "Do I need to pay before the repair?", "a": "When Pay after Service is enabled, you pay only after your device is repaired and tested in front of you."},
                    {"q": "What if my device requires motherboard or water-damage work?", "a": "Complex diagnostics and micro-soldering repairs support Pick & Drop service so our lab specialists can use microscope and ultrasonic equipment."},
                    {"q": "Is my personal data safe during repair?", "a": "For doorstep repairs, your device never leaves your sight. We do not ask for device passcodes unless post-repair diagnostic testing requires your supervision."},
                    {"q": "Can I cancel or reschedule my appointment?", "a": "Yes. You can cancel an upcoming booking directly from your Customer Dashboard before repair work begins."},
                ]
            },
        )
    )

    db.commit()
    ensure_brand_directory(db)


if __name__ == "__main__":
    with SessionLocal() as session:
        run_seed(session)
        print("Database seeded successfully.")
