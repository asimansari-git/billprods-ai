# BillProds AI - Backend

The backend of BillProds AI is a modern, high-performance REST API built with **FastAPI**, **PostgreSQL**, and **Google Gemini AI**.

---

## Architecture Overview

The backend uses a modular Python package structure in `backend/app/`:

- **`app/core/`**: Environment configuration, database sessions, JWT dependencies, security.
- **`app/models/`**: SQLAlchemy ORM models (`User`, `Bill`, `BillProduct`, `Product`, `ProductCategory`, `CategoryKeyword`).
- **`app/routers/`**: FastAPI endpoints (`/api/auth`, `/api/bills`, `/api/products`, `/api/ai`, `/api/notifications`, `/api/admin`).
- **`app/schemas/`**: Pydantic v2 schemas for data validation and serialization.
- **`app/services/`**: Business logic for bill processing, AI scanning, and bulk backup import/export.

For deep technical details, see [docs/backend_architecture.md](../docs/backend_architecture.md).

---

## Setup & Local Development

### 1. Requirements
- Python 3.9+
- PostgreSQL 15+

### 2. Run Locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Create environment file
cp .env.example .env
# Edit .env with your PostgreSQL credentials and GEMINI_API_KEY

# Start server
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation available at `http://localhost:8000/docs`.
