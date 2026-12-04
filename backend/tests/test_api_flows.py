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
