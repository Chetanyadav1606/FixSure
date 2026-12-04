from pydantic_settings import BaseSettings, SettingsConfigDict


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
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def allow_dev_otp(self) -> bool:
        # Strictly disabled in production regardless of flag
        return (not self.is_production) and self.enable_dev_otp_preview


settings = Settings()
