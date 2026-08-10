# BillProds AI - Frontend

The frontend of BillProds AI is a Progressive Web App (PWA) built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS**.

> **Development Approach:** The frontend was built with AI assistance under human engineering direction. Core architectural decisions — including performance optimizations like caching dashboard state to eliminate redundant API calls, intelligent re-fetching, and API client design — were specified and guided by the developer. React served as the syntax layer, while the underlying logic and system design were human-directed.

---

## Key Features

- **PWA Ready:** Web App Manifest and Service Worker support for installation on iOS, Android, and Desktop.
- **Virtualized Scrolling:** Smooth performance using `@tanstack/react-virtual` for long bill and product lists.
- **Centralized API Client:** `apiService.ts` handles JWT authentication (`Bearer` headers) and automatic 401 redirect handling.
- **Bulk Import / Export:** Single-request atomic backup import and full bill export.

For deep technical details, see [docs/frontend_architecture.md](../docs/frontend_architecture.md).

---

## Setup & Local Development

### Requirements
- Node.js 18+

### Commands

```bash
cd frontend
npm install

# Start Vite dev server
npm run dev

# Build production distribution
npm run build
```

Dev server runs at `http://localhost:5173`.
