# BillProd AI - Backend

## Introduction
The backend logic structure of BillProd AI facilitates the core operations required for an intelligent bill tracking and financial assistance application. This repository replaces the original local-storage architecture used exclusively by the early frontend prototyping phase. It introduces a reliable, relational approach emphasizing data-integrity, security, and scalability.

## What Was Added & Why?
1. **The Product Entity (`models.py` / `schemas.py`):** Added to resolve the mismatch between business-use constraints and database limitations. A single bill may contain multiple products. A `Product` entity with a foreign key back to the `Bill` (`bill_id`) allows for proper structuring of items within an invoice.
2. **Products Relationship on Bill Endpoint:** Modifying the `POST /api/bills` and `PUT` routers automatically ingests list shapes (via Pydantic schemas) and maps them cleanly into `models.Product` creations.
3. **BillProd AI Name Changes:** Found everywhere from API health checks to Markdown files, shifting the branding accurately.

## What Was Removed & Why?
- **Unclear / Broad App Titles:** The old "BillMind AI" nomenclature was entirely removed to focus on the application's intent around Bills & *Products*. 

## Architecture Overview
The backend functions on the **FastAPI** web framework paired with **Uvicorn** for ASGI running. Here is a high-level visual of how operations flow:
1. **Network Request:** Intercepted by FastAPI router endpoints.
2. **Dependency Injection & Validation:** The token and data schemas are analyzed by Pydantic and the `Depends` system.
3. **ORM Execution:** SQLAlchemy operates against real **PostgreSQL** indices.
4. **Resolution:** The `db.commit()` finalizes data integrity.
*For deeply technical information regarding routing, the ORM, or JWT generation logic, please consult the `backend_architecture.md` file located at the project root.*

## Setup Requirements
Ensure PostgreSQL is active and running. Ensure Python 3.9+ is installed.

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env # IMPORTANT: Edit with real credentials here!
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
