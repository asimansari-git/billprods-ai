# BillProd AI - Backend Architecture

## Overview
The BillProd AI backend is built using **FastAPI**, providing a high-performance RESTful API. The application uses **PostgreSQL** for persistence and **SQLAlchemy** as its ORM. The architecture follows a typical MVC-like structure suitable for modern Python web services.

## Architecture Components

### 1. Object-Relational Mapping (ORM)
- **SQLAlchemy** is used for interacting with PostgreSQL.
- The `database.py` file manages the configuration, connection pooling (`create_engine`), and declarative base classes.
- A central `get_db()` dependency is used in routes to inject database sessions per request, ensuring connections are properly handled and closed.

### 2. Database Schema & Models
Defined in `models.py`:
- `User`: Handles authentication logic (email, hashed_password) and has a one-to-many relationship with `Bill`.
- `Bill`: Represents a transaction/invoice. It stores metadata like `merchant_name`, `date`, `total_amount`, `currency`, `category`, and a base64 encoded `image_data`. It links back to `User`.
- `Product`: (New Addition) Links to `Bill` via `bill_id`. Stores `name`, `code`, `price`, and `quantity`. Represents individual items parsed from or attached to a bill.

### 3. API Structure & Routing
- Handled by FastAPI `APIRouter` instances in the `routers/` directory to separate concerns.
- `routers/auth.py`: User registration, login, and profile fetching.
- `routers/bills.py`: CRUD operations for Bills and nested Products. Contains a `stats/summary` endpoint for aggregation.
- `routers/ai.py`: External integrations (e.g., Google Gemini) for scanning bills from images or interacting with a chat agent.

### 4. Authentication (JWT)
- **JSON Web Tokens (JWT)** are configured in `auth.py`.
- The system uses `passlib` (with bcrypt) for secure password hashing.
- `OAuth2PasswordBearer` is used to extract the token from the `Authorization` header.
- The `create_access_token` function generates short-lived tokens, while `get_current_user` acts as a route dependency to secure endpoints.

### 5. Data Validation & Schemas
Defined in `schemas.py`:
- **Pydantic** is used heavily here.
- It validates incoming request bodies (e.g., `BillCreate` with nested `List[ProductCreate]`) and serializes outgoing responses (`BillResponse`).
- Models use `from_attributes = True` to effortlessly convert SQLAlchemy objects into JSON via Pydantic.

### 6. Pagination & Filtering
- FastAPI’s dependency injection allows `skip` and `limit` query parameters on `GET /api/bills` to paginate database queries efficiently: `query.offset(skip).limit(limit)`.

### 7. Dependencies & Ecosystem
- `fastapi` & `uvicorn` for async web framework and server.
- `sqlalchemy` & `psycopg2-binary` for database interactions.
- `python-jose` & `passlib` for JWT and cryptography.
- `pydantic` for structured typing and data validation.
