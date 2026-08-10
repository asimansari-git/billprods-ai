# BillProds AI - Backend Architecture

## Overview
The BillProds AI backend is built using **FastAPI** (Python 3.9+) providing an asynchronous, high-performance RESTful API. Persistence is managed via **PostgreSQL** using **SQLAlchemy** for ORM operations and **Pydantic v2** for schema validation and response serialization.

The backend follows a modular package pattern in `backend/app/` separating concerns into `core`, `models`, `schemas`, `routers`, and `services`.

---

## Package Layout & Components

```text
backend/app/
├── core/
│   ├── config.py           # BaseSettings configuration (.env loader)
│   ├── database.py         # SQLAlchemy engine, session maker, get_db dependency
│   ├── dependencies.py     # get_current_user JWT dependency & security guards
│   └── security.py         # Password hashing (bcrypt) & JWT access token helpers
├── models/
│   ├── user.py             # User model
│   ├── bill.py             # Bill & BillProduct models with real_total_amount & real_price properties
│   └── product.py          # Product, ProductCategory, & CategoryKeyword models
├── schemas/
│   ├── auth.py             # UserLogin, UserCreate, Token schemas
│   ├── bill.py             # BillCreate, BillResponse, BillListResponse, BillImportItem, etc.
│   └── product.py          # ProductResponse, CategoryCreate, CategoryResponse schemas
├── routers/
│   ├── auth.py             # Auth endpoints (/api/auth/*)
│   ├── bills.py            # Bills endpoints (/api/bills/*)
│   ├── products.py         # Product management & categories (/api/products/*)
│   ├── ai.py               # AI multimodal receipt scanning & assistant chat (/api/ai/*)
│   ├── admin.py            # Admin operations & coupon management (/api/admin/*)
│   └── notifications.py    # Polling & user notifications (/api/notifications/*)
└── services/
    ├── bill_service.py     # Bill creation, cursor pagination, bulk import/export logic
    ├── ai_service.py       # Google Gemini 2.5 Flash multimodal integration
    └── email_service.py    # SMTP email verification & password reset routines
```

---

## Key Technical Features

### 1. Multimodal AI Receipt Scanning (`ai_service.py`)
- Ingests base64-encoded image/PDF uploads.
- Communicates with Google Gemini (`gemini-3.1-flash-lite-preview`) using structured JSON prompts.
- Extracts merchant name, date, itemized product list (prices, quantities, decimal precision), and currency.

### 2. Smart Product Auto-Categorization
- `ProductCategory` and `CategoryKeyword` models map keywords to custom categories.
- During bill creation/import, incoming products are matched against existing user products by `(name, code, user_id)`.
- If matched, `total_quantity` is updated; otherwise, a new `Product` entity is created.

### 3. Cursor-Based Pagination & Performance Optimization
- `GET /api/bills` utilizes cursor-based pagination (`id < cursor`) with a configurable `limit`.
- Returns lightweight `BillListResponse` containing `product_count` instead of fetching full product trees.
- `GET /api/bills/export` returns full `BillResponse` objects including complete `products` lists.

### 4. Atomic Bulk Backup Import (`POST /api/bills/import`)
- Accepts bulk backup arrays from the frontend.
- Performs server-side deduplication against `(user_id, merchant_name, date, total_amount)`.
- Existing bills are skipped without duplicating records or inflating product quantities.
- Executes inside a single SQLAlchemy transaction (`db.commit()`), rolling back cleanly on errors.

### 5. Security & Authentication
- Password hashing with **PassLib (Bcrypt)**.
- Authentication via **JWT (HS256)** Bearer tokens extracted by `OAuth2PasswordBearer`.
- Admin endpoints protected by `X-Admin-Secret` header validation.

---

## Setup & Running

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```
Open API Docs: `http://localhost:8000/docs`
