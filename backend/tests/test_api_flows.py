import secrets
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login_verified_customer(client: TestClient, phone: str) -> dict:
    from app.database import SessionLocal
    from app.models import User
    from app.security import hash_password, normalize_phone, utcnow

    email = f"cust_{secrets.token_hex(5)}@example.com"
    pw = "StrongPass1"
    with SessionLocal() as db:
        u = User(
            name="Verified Test Customer",
            email=email,
            phone=normalize_phone(phone),
            password_hash=hash_password(pw),
            role="customer",
            email_verified=True,
            email_verified_at=utcnow(),
            is_active=True,
            terms_accepted_at=utcnow(),
        )
        db.add(u)
        db.commit()
    v = client.post("/api/v1/auth/login", json={"email": email, "password": pw})
    assert v.status_code == 200, v.text
    return v.json()


def test_health_and_catalog(client: TestClient):
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    cats = client.get("/api/v1/catalog/categories").json()
    assert len(cats) == 4
    brands = client.get("/api/v1/catalog/brands").json()
    assert len(brands) >= 17

    search = client.get("/api/v1/catalog/search", params={"q": "iPhone 15"}).json()
    assert any(m["slug"] == "apple-iphone-15" for m in search)

    detail = client.get("/api/v1/catalog/models/apple-iphone-15").json()
    assert detail["model"]["name"] == "Apple iPhone 15"
    assert len(detail["issues"]) >= 8


def test_locations_and_pincode_validation(client: TestClient):
    cities = client.get("/api/v1/locations/cities").json()
    assert len(cities) >= 9
    mumbai = next(c for c in cities if c["slug"] == "mumbai")

    ok_pin = client.get("/api/v1/locations/pincodes/400050/check").json()
    assert ok_pin["serviceable"] is True
    assert ok_pin["city_id"] == mumbai["id"]

    bad_pin = client.get("/api/v1/locations/pincodes/999999/check").json()
    assert bad_pin["serviceable"] is False

    slots = client.get("/api/v1/locations/slots", params={"city_id": mumbai["id"]}).json()
    assert len(slots) >= 4


def test_full_booking_lifecycle_and_rbac(client: TestClient):
    # Use a fresh customer phone so rate limit never collides across test runs
    rand_phone = f"98{secrets.randbelow(89999999) + 10000000}"
    cust_auth = _login_verified_customer(client, rand_phone)
    cust_headers = {"Authorization": f"Bearer {cust_auth['access_token']}"}

    # Legacy /admin & /auth/otp/* endpoints must be completely removed (404)
    assert client.get("/api/v1/admin/overview", headers=cust_headers).status_code == 404
    assert client.post("/api/v1/auth/otp/request", json={"phone": rand_phone}).status_code == 404

    # Customer cannot access management overview
    forbidden = client.get("/api/v1/management/overview", headers=cust_headers)
    assert forbidden.status_code == 403

    # Fetch model, issues, city, slot
    model_detail = client.get("/api/v1/catalog/models/apple-iphone-15").json()
    model_id = model_detail["model"]["id"]
    first_issue = model_detail["issues"][0]
    cities = client.get("/api/v1/locations/cities").json()
    mumbai = next(c for c in cities if c["slug"] == "mumbai")
    slots = client.get("/api/v1/locations/slots", params={"city_id": mumbai["id"]}).json()
    slot_id = slots[0]["id"]

    idem = f"test-idem-{secrets.token_hex(8)}"
    payload = {
        "idempotency_key": idem,
        "device_model_id": model_id,
        "issue_ids": [first_issue["issue_id"]],
        "city_id": mumbai["id"],
        "slot_id": slot_id,
        "service_mode": "doorstep",
        "payment_method": "pay_after_service",
        "coupon_code": "FIXSURE200",
        "customer_name": "Test Customer",
        "customer_email": "test@fixsure.example",
        "address": {
            "label": "Home",
            "flat_no": "402",
            "building_name": "Sea Breeze",
            "street_address": "Pali Hill",
            "landmark": "Near Park",
            "area": "Bandra West",
            "city_id": mumbai["id"],
            "pincode": "400050",
            "state": "Maharashtra",
            "is_default": True,
        },
        "save_address": True,
    }
    b_res = client.post("/api/v1/bookings", json=payload, headers=cust_headers)
    assert b_res.status_code == 201, b_res.text
    booking = b_res.json()
    assert booking["booking_code"].startswith("FS-")
    assert float(booking["discount_inr"]) == 200.0

    # Idempotency returns same booking without double-charging slot
    b_dup = client.post("/api/v1/bookings", json=payload, headers=cust_headers)
    assert b_dup.status_code == 201
    assert b_dup.json()["booking_code"] == booking["booking_code"]

    # Customer cancels booking
    cancel_res = client.post(
        f"/api/v1/bookings/{booking['booking_code']}/cancel",
        json={"reason": "Rescheduling for next week"},
        headers=cust_headers,
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"


def test_custom_email_signup_login_recovery_and_security(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    import app.routers.auth as auth_router

    sent_emails: list[dict] = []

    def _capture_signup_otp(to_email: str, name: str, otp_code: str) -> bool:
        sent_emails.append({"type": "signup_otp", "to": to_email, "name": name, "otp": otp_code})
        return True

    def _capture_reset_otp(to_email: str, name: str, otp_code: str) -> bool:
        sent_emails.append({"type": "reset_otp", "to": to_email, "name": name, "otp": otp_code})
        return True

    monkeypatch.setattr(auth_router, "send_signup_otp_email", _capture_signup_otp)
    monkeypatch.setattr(auth_router, "send_welcome_email", lambda *_args, **_kw: True)
    monkeypatch.setattr(auth_router, "send_password_reset_otp_email", _capture_reset_otp)
    monkeypatch.setattr(auth_router, "send_password_changed_email", lambda *_args, **_kw: True)

    email = f"customer_{secrets.token_hex(4)}@example.com"
    phone = f"94{secrets.randbelow(89999999) + 10000000}"

    # 1. Register new customer
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Rahul Sharma",
            "email": email.upper(),  # tests email normalization
            "phone": phone,
            "password": "StrongPass1",
            "confirm_password": "StrongPass1",
            "accept_terms": True,
        },
    )
    assert reg.status_code == 201, reg.text
    assert reg.json()["email"] == email

    # 2. Unverified account cannot log in
    unverified_login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "StrongPass1", "remember_me": True},
    )
    assert unverified_login.status_code == 403

    # 3. Verify email with OTP
    signup_otp = next(m["otp"] for m in reversed(sent_emails) if m["type"] == "signup_otp")
    ver = client.post("/api/v1/auth/email/verify", json={"email": email, "otp": signup_otp})
    assert ver.status_code == 200, ver.text

    # 4. Duplicate registration rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Another User",
            "email": email,
            "phone": f"93{secrets.randbelow(89999999) + 10000000}",
            "password": "StrongPass1",
            "confirm_password": "StrongPass1",
            "accept_terms": True,
        },
    )
    assert dup.status_code == 409

    # 5. Wrong password & unregistered email return generic 401
    bad_pw = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPass1"})
    unreg = client.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": "WrongPass1"})
    assert bad_pw.status_code == 401
    assert unreg.status_code == 401
    assert bad_pw.json()["detail"] == unreg.json()["detail"]

    # 6. Successful login
    ok_login = client.post("/api/v1/auth/login", json={"email": email, "password": "StrongPass1"})
    assert ok_login.status_code == 200, ok_login.text
    token_v1 = ok_login.json()["access_token"]
    assert ok_login.json()["user"]["name"] == "Rahul Sharma"
    assert ok_login.json()["user"]["email_verified"] is True

    # 6b. Logout -> fresh session login with the exact same email & password must succeed
    out_res = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {token_v1}"})
    assert out_res.status_code == 200
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_v1}"}).status_code == 401

    with TestClient(app) as fresh_client:
        relogin = fresh_client.post(
            "/api/v1/auth/login",
            json={"email": f"  {email.upper()} ", "password": "StrongPass1", "remember_me": True},
        )
        assert relogin.status_code == 200, relogin.text
        token_v1_re = relogin.json()["access_token"]
        me_re = fresh_client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_v1_re}"})
        assert me_re.status_code == 200
        assert me_re.json()["email"] == email

    # 7. Forgot password + reset invalidates old session
    fg = client.post("/api/v1/auth/password/forgot", json={"email": email})
    assert fg.status_code == 200
    reset_otp = next(m["otp"] for m in reversed(sent_emails) if m["type"] == "reset_otp")

    rst = client.post(
        "/api/v1/auth/password/reset",
        json={
            "email": email,
            "otp": reset_otp,
            "new_password": "NewStrongPass2",
            "confirm_password": "NewStrongPass2",
        },
    )
    assert rst.status_code == 200, rst.text

    # Old token must now be rejected because session_version incremented
    stale_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_v1_re}"})
    assert stale_me.status_code == 401

    # Old password rejected, new password works
    assert client.post("/api/v1/auth/login", json={"email": email, "password": "StrongPass1"}).status_code == 401
    ok_login2 = client.post("/api/v1/auth/login", json={"email": email, "password": "NewStrongPass2"})
    assert ok_login2.status_code == 200


def test_customer_addresses_devices_and_warranties(client: TestClient):
    phone_a = f"96{secrets.randbelow(89999999) + 10000000}"
    auth_a = _login_verified_customer(client, phone_a)
    headers_a = {"Authorization": f"Bearer {auth_a['access_token']}"}

    prof = client.patch(
        "/api/v1/auth/me",
        json={"name": "Priya Nair", "accept_terms": True},
        headers=headers_a,
    )
    assert prof.status_code == 200, prof.text
    assert prof.json()["name"] == "Priya Nair"

    cities = client.get("/api/v1/locations/cities").json()
    mumbai = next(c for c in cities if c["slug"] == "mumbai")

    addr_create = client.post(
        "/api/v1/customer/addresses",
        json={
            "label": "Home",
            "flat_no": "12B",
            "building_name": "Palm Court",
            "street_address": "Link Road",
            "area": "Andheri West",
            "city_id": mumbai["id"],
            "pincode": "400053",
            "state": "Maharashtra",
            "is_default": True,
        },
        headers=headers_a,
    )
    assert addr_create.status_code == 201, addr_create.text
    addr_id = addr_create.json()["id"]

    addr_patch = client.patch(
        f"/api/v1/customer/addresses/{addr_id}",
        json={
            "label": "Office",
            "flat_no": "501",
            "building_name": "Tech Hub",
            "street_address": "Veera Desai Road",
            "area": "Andheri West",
            "city_id": mumbai["id"],
            "pincode": "400053",
            "state": "Maharashtra",
            "is_default": True,
        },
        headers=headers_a,
    )
    assert addr_patch.status_code == 200, addr_patch.text
    assert addr_patch.json()["label"] == "Office"

    dev_create = client.post(
        "/api/v1/customer/devices",
        json={
            "brand_name": "Apple",
            "model_name": "iPhone 15 Pro",
            "nickname": "Primary Phone",
            "serial_last4": "4821",
        },
        headers=headers_a,
    )
    assert dev_create.status_code == 201, dev_create.text
    dev_id = dev_create.json()["id"]

    warr = client.get("/api/v1/customer/warranties", headers=headers_a)
    assert warr.status_code == 200
    assert isinstance(warr.json(), list)

    assert client.delete(f"/api/v1/customer/devices/{dev_id}", headers=headers_a).status_code == 200
    assert client.delete(f"/api/v1/customer/addresses/{addr_id}", headers=headers_a).status_code == 200


def test_super_admin_security_catalog_enquiries_and_cms(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    from sqlalchemy import select
    from sqlalchemy.exc import IntegrityError
    import app.routers.enquiries as enq_router
    import app.routers.management as mgmt_router
    from app.database import SessionLocal
    from app.models import AdminSecurityProfile, User
    from app.security import hash_password, utcnow
    from app.totp import _totp_at, generate_totp_secret

    monkeypatch.setattr(enq_router, "send_enquiry_owner_notification_email", lambda **_kw: True)
    monkeypatch.setattr(enq_router, "send_enquiry_customer_ack_email", lambda **_kw: True)
    monkeypatch.setattr(mgmt_router, "send_enquiry_reply_email", lambda **_kw: True)
    monkeypatch.setattr(mgmt_router, "send_suspicious_admin_login_email", lambda *_a, **_kw: True)

    # 1. Anonymous & customer requests to /management/* are rejected
    client.cookies.clear()
    assert client.get("/api/v1/management/overview").status_code == 401
    cust_phone = f"92{secrets.randbelow(89999999) + 10000000}"
    cust_auth = _login_verified_customer(client, cust_phone)
    cust_headers = {"Authorization": f"Bearer {cust_auth['access_token']}"}
    assert client.get("/api/v1/management/overview", headers=cust_headers).status_code == 403
    assert client.get("/api/v1/management/enquiries", headers=cust_headers).status_code == 403
    assert client.get("/api/v1/management/customers", headers=cust_headers).status_code == 403

    # 2. Provision temporary test Super Admin (if none exists) and verify DB single-super-admin constraint
    sa_email = f"owner_{secrets.token_hex(4)}@fixsure.test"
    sa_phone = f"+9191{secrets.randbelow(89999999) + 10000000}"
    sa_pass = "SuperOwnerPass99"
    totp_secret = generate_totp_secret()
    created_sa_id = None

    with SessionLocal() as db:
        existing = db.scalar(select(User).where(User.role == "super_admin"))
        if existing:
            created_sa_id = None
            existing.email = sa_email
            existing.password_hash = hash_password(sa_pass)
            sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == existing.id))
            if not sec:
                sec = AdminSecurityProfile(user_id=existing.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[])
                db.add(sec)
            else:
                sec.totp_secret = totp_secret
                sec.totp_enabled = True
            db.commit()
        else:
            sa = User(
                name="Test Owner",
                email=sa_email,
                phone=sa_phone,
                password_hash=hash_password(sa_pass),
                email_verified=True,
                email_verified_at=utcnow(),
                role="super_admin",
                is_active=True,
            )
            db.add(sa)
            db.flush()
            created_sa_id = sa.id
            db.add(AdminSecurityProfile(user_id=sa.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[]))
            db.commit()

        # Attempting to insert a second super_admin must fail at DB level
        dup_sa = User(
            name="Rogue Admin",
            email=f"rogue_{secrets.token_hex(4)}@fixsure.test",
            phone=f"+9190{secrets.randbelow(89999999) + 10000000}",
            role="super_admin",
            is_active=True,
        )
        db.add(dup_sa)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()

    try:
        # 3. Super Admin login requires TOTP 2FA when enabled
        step1 = client.post("/api/v1/management/login", json={"email": sa_email, "password": sa_pass})
        assert step1.status_code == 200
        assert step1.json()["requires_totp"] is True

        import time
        valid_totp = _totp_at(totp_secret, int(time.time()) // 30)
        step2 = client.post(
            "/api/v1/management/login",
            json={"email": sa_email, "password": sa_pass, "totp_code": valid_totp},
        )
        assert step2.status_code == 200, step2.text
        sa_headers = {"Authorization": f"Bearer {step2.json()['access_token']}"}

        # 4. Overview & Media upload
        ov = client.get("/api/v1/management/overview", headers=sa_headers)
        assert ov.status_code == 200
        assert "total_customers" in ov.json()

        tiny_png_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        up = client.post(
            "/api/v1/management/media/upload",
            json={"filename": "dot.png", "mime_type": "image/png", "data_base64": tiny_png_b64},
            headers=sa_headers,
        )
        assert up.status_code == 201, up.text
        media_url = up.json()["url"]
        assert client.get(media_url).status_code == 200

        # 5. Public enquiry -> Admin inbox -> Reply
        enq = client.post(
            "/api/v1/enquiries",
            json={
                "name": "Corporate Lead",
                "email": f"lead_{secrets.token_hex(3)}@company.test",
                "enquiry_type": "Corporate and bulk repairs",
                "company_name": "Acme Corp",
                "device_count": 25,
                "message": "Need bulk screen and battery repairs for 25 devices.",
                "privacy_consent": True,
            },
        )
        assert enq.status_code == 201, enq.text
        ref = enq.json()["reference_code"]
        assert ref.startswith("ENQ-")

        inbox = client.get("/api/v1/management/enquiries", params={"corporate_only": True}, headers=sa_headers)
        assert inbox.status_code == 200
        match = next(e for e in inbox.json() if e["reference_code"] == ref)
        rep = client.post(
            f"/api/v1/management/enquiries/{match['id']}/reply",
            json={"subject": f"Re: {ref}", "body": "We can service all 25 devices."},
            headers=sa_headers,
        )
        assert rep.status_code == 200

        # 6. CMS sanitization & reflection
        cms_res = client.put(
            "/api/v1/management/cms",
            json={
                "key": "announcement",
                "value_json": {"enabled": False, "text": "Safe banner<script>alert(1)</script>"},
            },
            headers=sa_headers,
        )
        assert cms_res.status_code == 200
        pub_cfg = client.get("/api/v1/content/config").json()
        assert "<script>" not in pub_cfg["announcement"]["text"]
    finally:
        if created_sa_id:
            with SessionLocal() as db:
                row = db.get(User, created_sa_id)
                if row:
                    db.delete(row)
                    db.commit()


def test_command_center_analytics_support_health_and_finance() -> None:
    import time
    import uuid
    from sqlalchemy import select
    from app.database import SessionLocal
    from app.models import AdminSecurityProfile, User
    from app.security import hash_password, utcnow
    from app.totp import _totp_at, generate_totp_secret

    client = TestClient(app)
    suffix = uuid.uuid4().hex[:8]
    c1_email = f"cc_c1_{suffix}@example.com"
    c2_email = f"cc_c2_{suffix}@example.com"
    pw = "StrongPass@123"
    sa_email = f"cc_sa_{suffix}@example.com"

    # 1. Visitor analytics tracking, dedupe, and /management exclusion
    v_sid = f"vs_{suffix}"
    dedupe = f"dk_{suffix}"
    t1 = client.post(
        "/api/v1/analytics/track",
        json={
            "session_id": v_sid,
            "page_path": "/",
            "event_name": "page_view",
            "dedupe_key": dedupe,
            "referrer": "https://google.com",
            "utm_source": "google",
        },
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"},
    )
    assert t1.status_code == 200
    assert t1.json().get("recorded") is True

    t_dup = client.post(
        "/api/v1/analytics/track",
        json={"session_id": v_sid, "page_path": "/", "event_name": "page_view", "dedupe_key": dedupe},
    )
    assert t_dup.status_code == 200
    assert t_dup.json().get("duplicate") is True

    t_mgmt = client.post(
        "/api/v1/analytics/track",
        json={"session_id": v_sid, "page_path": "/management", "event_name": "page_view"},
    )
    assert t_mgmt.status_code == 200
    assert t_mgmt.json().get("recorded") is False
    assert t_mgmt.json().get("reason") == "internal_route"

    # 2. Register two verified customers via DB helper + login
    def _create_verified_customer(email: str) -> str:
        from app.security import normalize_phone

        with SessionLocal() as db:
            u = User(
                name="Command Customer",
                email=email.lower(),
                phone=normalize_phone(f"9{secrets.randbelow(899999999) + 100000000}"),
                password_hash=hash_password(pw),
                role="customer",
                email_verified=True,
                email_verified_at=utcnow(),
                is_active=True,
                terms_accepted_at=utcnow(),
            )
            db.add(u)
            db.commit()
        lres = client.post("/api/v1/auth/login", json={"email": email, "password": pw})
        assert lres.status_code == 200
        return lres.json()["access_token"]

    c1_token = _create_verified_customer(c1_email)
    c2_token = _create_verified_customer(c2_email)
    c1_headers = {"Authorization": f"Bearer {c1_token}"}
    c2_headers = {"Authorization": f"Bearer {c2_token}"}

    # 3. Customer support ticket creation + ownership isolation
    t_res = client.post(
        "/api/v1/support/tickets",
        json={
            "subject": "Display calibration question",
            "category": "Technical issue",
            "priority": "high",
            "description": "Is TrueTone calibrated after OLED replacement?",
        },
        headers=c1_headers,
    )
    assert t_res.status_code == 201
    ticket_code = t_res.json()["ticket_code"]
    assert ticket_code.startswith("TKT-")

    c1_get = client.get(f"/api/v1/support/tickets/{ticket_code}", headers=c1_headers)
    assert c1_get.status_code == 200
    assert len(c1_get.json()["messages"]) == 1

    c2_get = client.get(f"/api/v1/support/tickets/{ticket_code}", headers=c2_headers)
    assert c2_get.status_code == 404

    # 4. Customer must be rejected with 403 from Command Center admin endpoints
    for path in [
        "/api/v1/management/command/overview",
        "/api/v1/management/visitors/analytics",
        "/api/v1/management/visitors/live",
        "/api/v1/management/activity",
        "/api/v1/management/finance",
        "/api/v1/management/system/health",
        "/api/v1/management/system/performance",
        "/api/v1/management/errors",
        "/api/v1/management/security/events",
    ]:
        forbidden = client.get(path, headers=c1_headers)
        assert forbidden.status_code == 403, f"Expected 403 for {path}, got {forbidden.status_code}"

    # 5. Super admin token: internal note isolation + command center endpoints
    totp_secret = generate_totp_secret()
    created_sa_id: int | None = None
    orig_sa_state: tuple[int, str, str, str | None, bool] | None = None
    with SessionLocal() as db:
        existing_sa = db.scalar(select(User).where(User.role == "super_admin"))
        if existing_sa:
            sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == existing_sa.id))
            orig_sa_state = (
                existing_sa.id,
                existing_sa.email,
                existing_sa.password_hash or "",
                sec.totp_secret if sec else None,
                sec.totp_enabled if sec else False,
            )
            existing_sa.email = sa_email
            existing_sa.password_hash = hash_password("AdminStrong@123")
            if not sec:
                db.add(AdminSecurityProfile(user_id=existing_sa.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[]))
            else:
                sec.totp_secret = totp_secret
                sec.totp_enabled = True
            db.commit()
        else:
            sa = User(
                name="Command Super Admin",
                email=sa_email,
                phone=f"+919{secrets.randbelow(899999999) + 100000000}",
                password_hash=hash_password("AdminStrong@123"),
                role="super_admin",
                email_verified=True,
                email_verified_at=utcnow(),
                is_active=True,
            )
            db.add(sa)
            db.flush()
            db.add(AdminSecurityProfile(user_id=sa.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[]))
            db.commit()
            created_sa_id = sa.id

    try:
        sa_login = client.post(
            "/api/v1/management/login",
            json={
                "email": sa_email,
                "password": "AdminStrong@123",
                "totp_code": _totp_at(totp_secret, int(time.time()) // 30),
            },
        )
        assert sa_login.status_code == 200, sa_login.text
        sa_headers = {"Authorization": f"Bearer {sa_login.json()['access_token']}"}

        # Admin internal note (must stay hidden from customer) + public reply
        note_res = client.post(
            f"/api/v1/management/tickets/{ticket_code}/reply",
            json={"body": "Internal technician escalation note", "is_internal_note": True},
            headers=sa_headers,
        )
        assert note_res.status_code == 200, note_res.text

        pub_res = client.post(
            f"/api/v1/management/tickets/{ticket_code}/reply",
            json={"body": "Yes, TrueTone & FaceID sensors are preserved.", "is_internal_note": False},
            headers=sa_headers,
        )
        assert pub_res.status_code == 200, pub_res.text

        patch_res = client.patch(
            f"/api/v1/management/tickets/{ticket_code}",
            json={"status": "resolved"},
            headers=sa_headers,
        )
        assert patch_res.status_code == 200, patch_res.text

        c1_after = client.get(f"/api/v1/support/tickets/{ticket_code}", headers=c1_headers)
        assert c1_after.status_code == 200
        msgs = c1_after.json()["messages"]
        assert len(msgs) == 2
        assert all("Internal technician" not in m["body"] for m in msgs)

        # Verify Command Center endpoints succeed for super_admin
        for path in [
            "/api/v1/management/command/overview",
            "/api/v1/management/visitors/analytics",
            "/api/v1/management/visitors/live",
            "/api/v1/management/activity",
            "/api/v1/management/finance",
            "/api/v1/management/system/health",
            "/api/v1/management/system/performance",
            "/api/v1/management/errors",
            "/api/v1/management/security/events",
        ]:
            ok = client.get(path, headers=sa_headers)
            assert ok.status_code == 200, f"Expected 200 for {path}, got {ok.status_code}: {ok.text}"

        overview = client.get("/api/v1/management/command/overview", headers=sa_headers).json()
        assert "kpis" in overview and "funnel" in overview
        health = client.get("/api/v1/management/system/health", headers=sa_headers).json()
        assert health["database"]["status"] == "operational"

        # Inventory CRUD & stock adjustment
        inv_res = client.post(
            "/api/v1/management/inventory",
            json={"name": "iPhone 15 Pro OLED", "sku": f"OLED-{suffix}", "available_stock": 2, "low_stock_threshold": 5},
            headers=sa_headers,
        )
        assert inv_res.status_code == 201, inv_res.text
        part_id = inv_res.json()["id"]
        adj_res = client.post(
            f"/api/v1/management/inventory/{part_id}/adjust",
            json={"delta": 3, "reason": "Restocked batch"},
            headers=sa_headers,
        )
        assert adj_res.status_code == 200 and adj_res.json()["available_stock"] == 5

        # Business expenses
        exp_res = client.post(
            "/api/v1/management/finance/expenses",
            json={"category": "Parts", "description": "OLED supplier order", "amount_inr": 4500, "expense_date": "2026-12-05"},
            headers=sa_headers,
        )
        assert exp_res.status_code == 201, exp_res.text
        assert client.get("/api/v1/management/finance/expenses", headers=sa_headers).status_code == 200

        # Feature Control reauthentication
        bad_feat = client.put(
            "/api/v1/management/features",
            json={"flags": {"guest_enquiries": True}, "current_password": "WrongPassword"},
            headers=sa_headers,
        )
        assert bad_feat.status_code == 403
        ok_feat = client.put(
            "/api/v1/management/features",
            json={"flags": {"guest_enquiries": True}, "current_password": "AdminStrong@123"},
            headers=sa_headers,
        )
        assert ok_feat.status_code == 200
        assert client.get("/api/v1/management/models/export/csv", headers=sa_headers).status_code == 200
        assert client.get("/api/v1/management/finance/export/csv", headers=sa_headers).status_code == 200
    finally:
        with SessionLocal() as db:
            if created_sa_id:
                row = db.get(User, created_sa_id)
                if row:
                    db.delete(row)
            elif orig_sa_state:
                sid, o_email, o_pw, o_totp, o_enabled = orig_sa_state
                row = db.get(User, sid)
                if row:
                    row.email = o_email
                    row.password_hash = o_pw
                sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == sid))
                if sec:
                    sec.totp_secret = o_totp
                    sec.totp_enabled = o_enabled
            db.commit()


def test_phase1_security_hardening_mfa_replay_and_legacy_removal() -> None:
    import time
    import uuid
    from sqlalchemy import select
    from app.database import SessionLocal
    from app.models import AdminSecurityProfile, User
    from app.security import hash_password, utcnow
    from app.totp import _totp_at, generate_totp_secret

    client = TestClient(app)
    suffix = uuid.uuid4().hex[:8]
    sa_email = f"p1_sa_{suffix}@example.com"
    sa_pass = "Phase1AdminPass@99"
    totp_secret = generate_totp_secret()

    # 1. Legacy routes must return 404
    assert client.post("/api/v1/auth/otp/request", json={"phone": "9999900001"}).status_code == 404
    assert client.post("/api/v1/auth/otp/verify", json={"phone": "9999900001", "otp": "123456"}).status_code == 404
    assert client.get("/api/v1/admin/overview").status_code == 404

    created_sa_id: int | None = None
    orig_sa_state: tuple[int, str, str, str | None, bool] | None = None
    with SessionLocal() as db:
        existing_sa = db.scalar(select(User).where(User.role == "super_admin"))
        if existing_sa:
            sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == existing_sa.id))
            orig_sa_state = (
                existing_sa.id,
                existing_sa.email,
                existing_sa.password_hash or "",
                sec.totp_secret if sec else None,
                sec.totp_enabled if sec else False,
            )
            existing_sa.email = sa_email
            existing_sa.password_hash = hash_password(sa_pass)
            if not sec:
                db.add(AdminSecurityProfile(user_id=existing_sa.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[]))
            else:
                sec.totp_secret = totp_secret
                sec.totp_enabled = True
            db.commit()
        else:
            sa = User(
                name="Phase1 Super Admin",
                email=sa_email,
                phone=f"+919{secrets.randbelow(899999999) + 100000000}",
                password_hash=hash_password(sa_pass),
                role="super_admin",
                email_verified=True,
                email_verified_at=utcnow(),
                is_active=True,
            )
            db.add(sa)
            db.flush()
            db.add(AdminSecurityProfile(user_id=sa.id, totp_secret=totp_secret, totp_enabled=True, recovery_codes_hashes=[]))
            db.commit()
            created_sa_id = sa.id

    try:
        # 2. Customer-login (/auth/login) token for super_admin must NOT bypass MFA on /management/*
        cust_login = client.post("/api/v1/auth/login", json={"email": sa_email, "password": sa_pass})
        assert cust_login.status_code == 200, cust_login.text
        no_mfa_headers = {"Authorization": f"Bearer {cust_login.json()['access_token']}"}
        assert client.get("/api/v1/management/command/overview", headers=no_mfa_headers).status_code == 403

        # 3. Super Admin /management/login with valid TOTP succeeds, and immediate replay is rejected
        totp_now = _totp_at(totp_secret, int(time.time()) // 30)
        ok_login = client.post(
            "/api/v1/management/login",
            json={"email": sa_email, "password": sa_pass, "totp_code": totp_now},
        )
        assert ok_login.status_code == 200, ok_login.text
        sa_headers = {"Authorization": f"Bearer {ok_login.json()['access_token']}"}

        replay_login = client.post(
            "/api/v1/management/login",
            json={"email": sa_email, "password": sa_pass, "totp_code": totp_now},
        )
        assert replay_login.status_code == 401

        # 4. Invalid media upload mime type rejected
        bad_media = client.post(
            "/api/v1/management/media/upload",
            json={"filename": "evil.html", "mime_type": "text/html", "data_base64": "PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=="},
            headers=sa_headers,
        )
        assert bad_media.status_code in (400, 422)

        # 5. Incomplete MFA enrollment restricts access to security/totp endpoints only
        with SessionLocal() as db:
            sa_row = db.scalar(select(User).where(User.role == "super_admin"))
            sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == sa_row.id))
            sec.totp_enabled = False
            db.commit()

        unenrolled_login = client.post(
            "/api/v1/management/login",
            json={"email": sa_email, "password": sa_pass},
        )
        assert unenrolled_login.status_code == 200
        assert unenrolled_login.json()["totp_setup_required"] is True
        unenrolled_headers = {"Authorization": f"Bearer {unenrolled_login.json()['access_token']}"}
        assert client.get("/api/v1/management/security/status", headers=unenrolled_headers).status_code == 200
        assert client.get("/api/v1/management/command/overview", headers=unenrolled_headers).status_code == 403
    finally:
        with SessionLocal() as db:
            if created_sa_id:
                row = db.get(User, created_sa_id)
                if row:
                    db.delete(row)
            elif orig_sa_state:
                sid, o_email, o_pw, o_totp, o_enabled = orig_sa_state
                row = db.get(User, sid)
                if row:
                    row.email = o_email
                    row.password_hash = o_pw
                sec = db.scalar(select(AdminSecurityProfile).where(AdminSecurityProfile.user_id == sid))
                if sec:
                    sec.totp_secret = o_totp
                    sec.totp_enabled = o_enabled
            db.commit()
