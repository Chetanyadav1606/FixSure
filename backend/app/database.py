import os
from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import settings


def _normalize_db_url(url: str) -> str:
    clean = url.strip()
    if clean.startswith("postgres://"):
        return "postgresql+psycopg://" + clean[len("postgres://"):]
    if clean.startswith("postgresql://") and "+psycopg" not in clean:
        return "postgresql+psycopg://" + clean[len("postgresql://"):]
    return clean


engine_kwargs: dict = {
    "pool_pre_ping": True,
    "future": True,
}
if os.environ.get("VERCEL"):
    engine_kwargs["poolclass"] = NullPool

engine = create_engine(
    _normalize_db_url(settings.database_url),
    **engine_kwargs,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
    class_=Session,
)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
