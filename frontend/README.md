# BillProd AI - Frontend

## Introduction
The BillProd AI frontend application serves as the graphical interface and interaction hub for our advanced financial ledger and item tracker. It provides a cohesive mechanism for managing Bills and Products, chatting with our AI models, and retrieving intelligent statistical updates.

## What Was Added & Why?
1. **The `AuthContext.tsx` API Flow:** To connect functionally with the backend, the whole application lacked a concept of a "secured user". We added `AuthContext` to provide application-wide memory of authentication states (`isAuthenticated`, `isLoading`) alongside easy-access functions (`login`, `logout`, `register`).
2. **Global Network Manager (`apiService.ts`):** Added to centralize our configuration of network requests. Specifically, it attaches Authorization bearer tokens to calls requiring user identity without repeating boilerplate code in every React view.
3. **`LoginView.tsx` Integration:** Placed cleanly as an interception layer inside `App.tsx` ensuring un-credentialed users cannot hit backend-constrained data views.

## What Was Removed & Why?
- **`LocalStorage` Data Dependences:** The file `storageService.ts` and all synchronous calls involving `localStorage` parsing/formatting have been completely eradicated. This ensures the data truth relies squarely on the database.
- **The Clear Application Data Button:** Was removed from `SettingsView.tsx` as full application wipes should not be facilitated client-side in a production grade full-stack application. It was replaced with a `Logout` button.

## Architecture Overview
The app heavily relies on React Hooks and context encapsulation. 
1. `App.tsx` behaves as the primary orchestrator mapping View ENUM strings to loaded `.tsx` components and enforcing Auth boundaries.
2. Changes to Views (like saving a bill or importing) will call `fetchBills` on the root, drilling down fresh component state properties into the visual models.
*For deeply technical information regarding States, network intercepts, Storage mappings, and Component trees, please consult the `frontend_architecture.md` file located at the project root.*

## Setup Requirements
Ensure Node.js is installed. Before running, the Backend Server must also be alive at `http://localhost:8000` for authentication and data.

```bash
cd frontend
npm install
npm run dev
```
