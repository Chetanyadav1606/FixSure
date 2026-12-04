"""One-time secure CLI provisioning for the single FixSure Super Admin account.

Usage:
    python -m app.provision_super_admin
"""
import getpass
import os
import sys

from sqlalchemy import select

from app.config import settings
from app.database import SessionLocal
from app.models import AdminSecurityProfile, User
from app.security import hash_password, normalize_email, normalize_phone, utcnow, validate_password_strength
from app.totp import build_otpauth_uri, generate_recovery_codes, generate_totp_secret, hash_recovery_code


def main() -> None:
    email_input = os.environ.get("SUPER_ADMIN_EMAIL") or input("Super Admin Email: ").strip()
    email = normalize_email(email_input)

    name_input = os.environ.get("SUPER_ADMIN_NAME") or input("Super Admin Full Name: ").strip()
    if len(name_input) < 2:
        print("Error: Full name must be at least 2 characters.")
        sys.exit(1)

    phone_input = os.environ.get("SUPER_ADMIN_PHONE") or input("Super Admin Mobile (+91): ").strip()
    phone = normalize_phone(phone_input)

    password = os.environ.get("SUPER_ADMIN_PASSWORD") or getpass.getpass("Super Admin Password: ")
    validate_password_strength(password)

    with SessionLocal() as db:
        existing_super = db.scalar(select(User).where(User.role == "super_admin"))
        if existing_super:
            print(f"A Super Admin account already exists ({existing_super.email}). Only one Super Admin is allowed.")
            sys.exit(1)

        conflict = db.scalar(select(User).where((User.email == email) | (User.phone == phone)))
        if conflict:
            print("Error: Email or phone is already registered to another user.")
            sys.exit(1)

        now = utcnow()
        user = User(
            name=name_input,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            email_verified=True,
            email_verified_at=now,
            terms_accepted_at=now,
            role="super_admin",
            is_active=True,
        )
        db.add(user)
        db.flush()

        totp_secret = generate_totp_secret()
        recovery_codes = generate_recovery_codes(8)
        hashed_codes = [hash_recovery_code(c, settings.otp_pepper) for c in recovery_codes]

        db.add(
            AdminSecurityProfile(
                user_id=user.id,
                totp_secret=totp_secret,
                totp_enabled=False,
                recovery_codes_hashes=hashed_codes,
            )
        )
        db.commit()

        print("\n=== FixSure Super Admin Provisioned ===")
        print(f"Email: {email}")
        print(f"TOTP Secret (Manual Entry): {totp_secret}")
        print(f"TOTP URI: {build_otpauth_uri(totp_secret, email)}")
        print("Single-Use Recovery Codes (save offline):")
        for code in recovery_codes:
            print(f"  - {code}")


if __name__ == "__main__":
    main()
