# BillProds AI - Frontend Architecture

## Overview
The BillProds AI frontend is a modern Single-Page Application (SPA) and **Progressive Web App (PWA)** built using **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS**. It provides a responsive, mobile-first interface for receipt scanning, bill tracking, AI chat assistance, and financial reporting.

---

## Key Architecture Components

```text
frontend/
├── components/           # Reusable React components
│   ├── AddBillModal.tsx  # Multi-file bill upload & receipt scanning modal
│   ├── BillCard.tsx      # Interactive bill summary card
│   ├── BottomNav.tsx     # Mobile-friendly navigation bar
│   ├── Icons.tsx         # SVG iconography & Lucide icons
│   └── NotificationPoller.tsx # Real-time notification background poller
├── contexts/
│   └── AuthContext.tsx   # Global authentication state, JWT storage, login/logout
├── services/
│   ├── apiService.ts     # Centralized REST API client (authFetch, import, export, etc.)
│   └── storageService.ts # Token persistence helpers
├── views/                # Page-level view components
│   ├── Dashboard.tsx     # Summary stats, recent bills & quick actions
│   ├── BillListView.tsx  # Virtualized list of bills (@tanstack/react-virtual)
│   ├── ProductListView.tsx # Virtualized product list & category manager
│   ├── ChatView.tsx      # Google Gemini AI financial assistant chat
│   ├── SettingsView.tsx # Backup export/import & account settings
│   └── LoginView.tsx    # Auth forms (login, signup, password reset)
├── public/
│   ├── manifest.json     # PWA Web App Manifest
│   ├── service-worker.js # Cache management & offline service worker
│   └── logo.webp         # Optimized application branding logo
└── App.tsx               # Primary view router & layout orchestrator
```

---

## Technical Highlights

### 1. Progressive Web App (PWA) Support
- Registered Service Worker (`service-worker.js`) supporting offline asset caching and PWA installation on iOS, Android, and Desktop.
- Web App Manifest (`manifest.json`) configured for standalone display mode.

### 2. Centralized Network Layer (`apiService.ts`)
- Utilizes `authFetch` wrapper around native `fetch` API.
- Automatically attaches `Authorization: Bearer <token>` to outbound requests.
- Intercepts `401 Unauthorized` responses to clear local tokens and trigger seamless authentication re-routing.

### 3. High-Performance List Virtualization
- `BillListView.tsx` and `ProductListView.tsx` leverage `@tanstack/react-virtual` for virtualized doom scrolling.
- Renders only visible DOM items, enabling smooth scrolling over thousands of bill items without memory strain.

### 4. Atomic Backup Import & Export
- **Export (`SettingsView.tsx`):** Triggers `API.exportAllBills()` to fetch complete bill trees with nested products and downloads a structured `.json` backup file.
- **Import (`App.tsx`):** Sends `API.importBackup(bills)` in a single bulk request to `POST /api/bills/import`. Handled server-side with deduplication and transactional rollback.

### 5. View Routing & State Management
- Lightweight view routing using `AppView` enum inside `App.tsx`'s `renderView()` instead of heavy routing packages.
- Unauthenticated users are automatically intercepted and shown `LoginView.tsx`.

---

## Setup & Running

```bash
cd frontend
npm install

# Start Vite dev server
npm run dev

# Build for production
npm run build
```
Development server runs at: `http://localhost:5173`
