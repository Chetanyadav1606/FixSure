import os
import secrets
import httpx
import pytest


def test_live_customer_admin_technician_workflow():
    base_url = os.environ.get("FIXSURE_LIVE_API", "http://127.0.0.1:8000/api/v1")
    with httpx.Client(base_url=base_url, timeout=10.0) as c:
        # 1. Customer OTP login (fresh random number)
        phone = f"98{secrets.randbelow(89999999) + 10000000}"
        otp_req = c.post("/auth/otp/request", json={"phone": phone})
        assert otp_req.status_code == 200
        otp = otp_req.json()["dev_otp"]
        cust = c.post("/auth/otp/verify", json={"phone": phone, "otp": otp}).json()
        ch = {"Authorization": f"Bearer {cust['access_token']}"}

        # 2. Catalog & Slot lookup + Booking creation
        m = c.get("/catalog/models/apple-iphone-15").json()
        city = c.get("/locations/cities").json()[0]
        slot = c.get("/locations/slots", params={"city_id": city["id"]}).json()[0]
        booking_res = c.post(
            "/bookings",
            headers=ch,
            json={
                "idempotency_key": secrets.token_hex(8),
                "device_model_id": m["model"]["id"],
                "issue_ids": [m["issues"][0]["issue_id"]],
                "city_id": city["id"],
                "slot_id": slot["id"],
                "service_mode": "doorstep",
                "payment_method": "pay_after_service",
                "coupon_code": "FIXSURE200",
                "customer_name": "E2E Live Customer",
                "address": {
                    "label": "Home",
                    "flat_no": "101",
                    "street_address": "Hill Road",
                    "area": "Bandra West",
                    "city_id": city["id"],
                    "pincode": "400050",
                    "state": "Maharashtra",
                },
                "save_address": True,
            },
        )
        assert booking_res.status_code == 201, booking_res.text
        booking = booking_res.json()

        # 3. Admin assigns technician
        adm_otp = c.post("/auth/otp/request", json={"phone": "9999900001"}).json()["dev_otp"]
        adm = c.post("/auth/otp/verify", json={"phone": "9999900001", "otp": adm_otp}).json()
        ah = {"Authorization": f"Bearer {adm['access_token']}"}
        techs = c.get("/admin/technicians", headers=ah).json()
        assign = c.post(
            f"/admin/bookings/{booking['id']}/assign",
            headers=ah,
            json={"technician_user_id": techs[0]["user_id"]},
        ).json()
        assert assign["status"] == "assigned"

        # 4. Technician starts & completes job
        tech_otp = c.post("/auth/otp/request", json={"phone": "9999900002"}).json()["dev_otp"]
        tech = c.post("/auth/otp/verify", json={"phone": "9999900002", "otp": tech_otp}).json()
        th = {"Authorization": f"Bearer {tech['access_token']}"}
        assert (
            c.post(
                f"/technician/bookings/{booking['booking_code']}/update",
                headers=th,
                json={"status": "in_progress"},
            ).status_code
            == 200
        )
        done = c.post(
            f"/technician/bookings/{booking['booking_code']}/update",
            headers=th,
            json={"status": "completed", "mark_paid": True},
        ).json()
        assert done["status"] == "completed"

        # 5. Customer verifies completion in booking history
        mine = c.get("/bookings/mine", headers=ch).json()
        matched = next(x for x in mine if x["booking_code"] == booking["booking_code"])
        assert matched["status"] == "completed"
        assert matched["payment_status"] == "paid"
