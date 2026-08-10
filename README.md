# BillProds AI

An intelligent, full-stack bill tracking, product management, and financial assistant application powered by Google Gemini AI, FastAPI, React PWA, and PostgreSQL.

---

## Key Features

- **AI-Powered Bill Processing:** Scan physical/digital receipts or invoices using Google Gemini (`gemini-3.1-flash-lite-preview`) multimodal AI to automatically extract merchant names, dates, line-item products, unit prices, and totals.
- **Smart Product Auto-Categorization:** Automatically categorizes products based on keyword detection and custom user rules in real time.
- **Modular Backend Architecture:** Clean separation of concerns with a modern FastAPI package layout (`app/core`, `app/models`, `app/routers`, `app/schemas`, `app/services`).
- **Cursor-Based Pagination & Virtualization:** High-performance list rendering for bills and products powered by `@tanstack/react-virtual`.
- **Progressive Web App (PWA):** Installable web application supporting offline assets, responsive mobile views, and background notification polling.
- **Atomic Data Import & Export:** Bulk backup restoration with server-side deduplication and single-transaction rollback safety.
- **Production-Ready Docker Deployment:** Pre-configured Docker Compose, Nginx reverse proxy, and multi-stage Containerfiles in `deploy/`.

---

## Repository Structure

```text
billprods-ai/
├── AGENTS.md               # AI assistant & codebase guidance
├── LICENSE                 # MIT License
├── README.md               # Root documentation
├── deploy/                 # Docker Compose & Nginx production deployment configs
│   ├── Containerfile.billprod-ai-backend
│   ├── Containerfile.billprod-ai-frontend
│   ├── compose.yaml
│   └── nginx.conf
├── docs/                   # Deep architecture documentation
│   ├── backend_architecture.md
│   ├── frontend_architecture.md
│   └── key_topics.md
├── backend/                # FastAPI Python application
│   ├── app/                # Core modular Python package
│   │   ├── core/           # Config, database session, dependencies
│   │   ├── models/         # SQLAlchemy ORM models (User, Bill, Product, etc.)
│   │   ├── routers/        # FastAPI APIRouter endpoints
│   │   ├── schemas/        # Pydantic validation & serialization models
│   │   └── services/       # Business logic layer
│   ├── scripts/            # Helper scripts & CLI utilities
│   ├── requirements.txt
│   └── .env.example
└── frontend/               # React (Vite + TypeScript + Tailwind) PWA
    ├── components/         # Reusable React UI components
    ├── contexts/           # Authentication & global context providers
    ├── services/           # Network API client (apiService.ts)
    ├── views/              # Main page views (Dashboard, Bills, Products, Chat, Settings)
    ├── public/             # PWA manifest, icons & service workers
    └── package.json
```

---

## Quick Start

### Prerequisites
- Python 3.9+
- Node.js 18+
- PostgreSQL 15+ (or Docker)

---

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your PostgreSQL credentials and GEMINI_API_KEY

# Start FastAPI development server
uvicorn app.main:app --reload --port 8000
```
Interactive API documentation available at `http://localhost:8000/docs`.

---

### 2. Frontend Setup

```bash
cd frontend
npm install

# Start Vite development server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

### 3. Docker Production Deployment

Run the full production stack (PostgreSQL, FastAPI Backend, React Frontend, Nginx Reverse Proxy):

```bash
cd deploy
docker compose up -d --build
```
Application accessible at `http://localhost:8080`.

---

## Documentation

For technical details regarding architecture, state management, ORM models, and network flows:

- [Backend Architecture Guide](docs/backend_architecture.md)
- [Frontend Architecture Guide](docs/frontend_architecture.md)

---

## License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.
