# FixSure — Premium Doorstep Electronics Repair Platform

Full-stack electronics repair & doorstep booking platform built with **Next.js App Router (TypeScript + Tailwind CSS)**, **Python FastAPI (SQLAlchemy 2.x + Alembic)**, and **PostgreSQL**.

---

## Project Structure

- `branding/` — Approved brand identity, logo/asset analysis, design system, and homepage creative direction
- `architecture/` — System architecture, PostgreSQL ERD/schema, and FixSure route & feature matrix
- `backend/` — FastAPI application, Alembic migrations, development seed script, and Pytest suite
- `frontend/` — Next.js App Router public catalog, booking engine, and Customer/Admin/Technician dashboards

---

## Local Development Setup

### 1. Database & Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Configure backend/.env (see .env.example)
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
API docs are available at `http://127.0.0.1:8000/api/docs`.

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### 3. Development Test Accounts (Seeded)
*(Active only when `APP_ENV=development` and `ENABLE_DEV_OTP_PREVIEW=true`)*
- **Admin:** `+919999900001`
- **Technician:** `+919999900002`
- **Customer:** `+919999900003` (or any 10-digit number)

### 4. Running Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v

cd ..\frontend
npm run typecheck
npm run build
```

---

## Docker Deployment
```bash
cp .env.example .env
# Set strong SECRET_KEY, OTP_PEPPER, APP_ENV=production, ENABLE_DEV_OTP_PREVIEW=false
docker compose up --build -d
```

