import os
import secrets
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import SessionLocal
from app.models import ApiTelemetryLog, ErrorEvent
from app.routers import analytics, auth, bookings, catalog, command_center, content, control_center, customer, enquiries, locations, management, support, technician

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    docs_url=None if settings.is_hosted else "/api/docs",
    redoc_url=None if settings.is_hosted else "/api/redoc",
    openapi_url=None if settings.is_hosted else "/api/openapi.json",
)

allowed_origins = [
    settings.frontend_origin,
    "https://fixsure-zeta.vercel.app",
    "https://fixsure.in",
    "https://www.fixsure.in",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
]
if os.environ.get("VERCEL_URL"):
    allowed_origins.append(f"https://{os.environ['VERCEL_URL']}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://fixsure(-[a-z0-9-]+)?\.vercel\.app",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-FixSure-CSRF", "X-Correlation-ID"],
)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.app_name, "env": settings.app_env}


API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(catalog.router, prefix=API_PREFIX)
app.include_router(locations.router, prefix=API_PREFIX)
app.include_router(bookings.router, prefix=API_PREFIX)
app.include_router(customer.router, prefix=API_PREFIX)
app.include_router(technician.router, prefix=API_PREFIX)
app.include_router(content.router, prefix=API_PREFIX)
app.include_router(enquiries.router, prefix=API_PREFIX)
app.include_router(management.router, prefix=API_PREFIX)
app.include_router(analytics.router, prefix=API_PREFIX)
app.include_router(support.router, prefix=API_PREFIX)
app.include_router(command_center.router, prefix=API_PREFIX)
app.include_router(control_center.router, prefix=API_PREFIX)


@app.middleware("http")
async def telemetry_and_error_middleware(request: Request, call_next):
    path = request.url.path
    if not path.startswith("/api/v1") or path.startswith("/api/v1/analytics/track"):
        return await call_next(request)

    corr_id = request.headers.get("x-correlation-id") or f"REQ-{secrets.token_hex(4).upper()}"
    start = time.perf_counter()
    category = "auth" if "/auth" in path or "/management/login" in path else (
        "booking" if "/bookings" in path else ("management" if "/management" in path else "api")
    )
    try:
        response = await call_next(request)
        latency_ms = int((time.perf_counter() - start) * 1000)
        try:
            with SessionLocal() as db:
                db.add(
                    ApiTelemetryLog(
                        method=request.method[:12],
                        path=path[:180],
                        status_code=response.status_code,
                        latency_ms=latency_ms,
                        category=category,
                        correlation_id=corr_id[:40],
                    )
                )
                db.commit()
        except Exception:
            pass
        response.headers["X-Correlation-ID"] = corr_id
        if any(p in path for p in ("/auth", "/management", "/customer", "/bookings", "/support")):
            response.headers["Cache-Control"] = "no-store"
        return response
    except Exception as exc:
        latency_ms = int((time.perf_counter() - start) * 1000)
        safe_summary = f"{type(exc).__name__} on {request.method} {path}"
        try:
            with SessionLocal() as db:
                db.add(
                    ApiTelemetryLog(
                        method=request.method[:12],
                        path=path[:180],
                        status_code=500,
                        latency_ms=latency_ms,
                        category=category,
                        correlation_id=corr_id[:40],
                    )
                )
                db.add(
                    ErrorEvent(
                        correlation_id=corr_id[:40],
                        service=category,
                        severity="error",
                        category=type(exc).__name__[:60],
                        summary=safe_summary[:500],
                    )
                )
                db.commit()
        except Exception:
            pass
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error.", "correlation_id": corr_id},
            headers={"X-Correlation-ID": corr_id},
        )
