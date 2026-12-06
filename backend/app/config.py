import os
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_SECRET_PLACEHOLDER = "dev-only-fixsure-secret-key-change-in-production-32b"
_DEV_PEPPER_PLACEHOLDER = "dev-only-fixsure-otp-pepper-change-in-production"


class Settings(BaseSettings):
    app_env: str = "development"
    app_name: str = "FixSure API"
    secret_key: str = "dev-only-fixsure-secret-key-change-in-production-32b"
    otp_pepper: str = "dev-only-fixsure-otp-pepper-change-in-production"
    enable_dev_otp_preview: bool = True

    database_url: str = "postgresql+psycopg://fixsure:fixsure@localhost:5432/fixsure"
    frontend_origin: str = "http://localhost:3000"

    jwt_algorithm: str = "HS256"
    session_ttl_hours: int = 72
    otp_ttl_seconds: int = 300
    otp_max_attempts: int = 5
    otp_rate_limit_seconds: int = 30
    login_max_attempts: int = 5
    login_lockout_seconds: int = 900

    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_secure: bool = False
    smtp_user: str = ""
    smtp_pass: str = ""
    smtp_from_name: str = "FixSure"
    smtp_from_email: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def is_hosted(self) -> bool:
        return bool(os.environ.get("VERCEL")) or self.app_env.lower() in ("production", "preview", "staging")

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def allow_dev_otp(self) -> bool:
        # Strictly disabled in any hosted or production/preview environment
        return (not self.is_hosted) and self.enable_dev_otp_preview


settings = Settings()

if settings.is_hosted:
    if settings.secret_key == _DEV_SECRET_PLACEHOLDER or len(settings.secret_key) < 32:
        raise RuntimeError("SECRET_KEY must be configured with a strong secret in hosted environments.")
    if settings.otp_pepper == _DEV_PEPPER_PLACEHOLDER or len(settings.otp_pepper) < 16:
        raise RuntimeError("OTP_PEPPER must be configured with a strong secret in hosted environments.")
