import secrets
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login_phone(client: TestClient, phone: str) -> dict:
    r = client.post("/api/v1/auth/otp/request", json={"phone": phone})
    if r.status_code == 429:
        pytest.skip("Rate limit active on dev test phone")
    assert r.status_code == 200, r.text
    data = r.json()
    assert "dev_otp" in data
    v = client.post("/api/v1/auth/otp/verify", json={"phone": phone, "otp": data["dev_otp"]})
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
    cust_auth = _login_phone(client, rand_phone)
    cust_headers = {"Authorization": f"Bearer {cust_auth['access_token']}"}

    # Customer cannot access admin overview
    forbidden = client.get("/api/v1/admin/overview", headers=cust_headers)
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

    # Old token_v1 must now be rejected because session_version incremented
    stale_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token_v1}"})
    assert stale_me.status_code == 401

    # New password works
    ok_login2 = client.post("/api/v1/auth/login", json={"email": email, "password": "NewStrongPass2"})
    assert ok_login2.status_code == 200


def test_customer_addresses_devices_and_warranties(client: TestClient):
    phone_a = f"96{secrets.randbelow(89999999) + 10000000}"
    auth_a = _login_phone(client, phone_a)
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
