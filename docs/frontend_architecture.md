# BillProd AI - Frontend Architecture

## Overview
The BillProd AI frontend is a single-page application (SPA) built using **React (v19)**, **Typescript**, and **Vite**. It incorporates **Tailwind CSS** for styling and uses modern React features (like hooks and context) to securely consume the BillProd REST APIs.

## Architecture Components

### 1. Component Structure
- **Views (`frontend/views/`)**: High-level page components such as `Dashboard.tsx`, `BillListView.tsx`, `ProductListView.tsx`, `LoginView.tsx`, and `ChatView.tsx`.
- **UI Components (`frontend/components/`)**: Modular visual pieces like `AddBillModal.tsx` and `BottomNav.tsx`. App uses **lucide-react** for iconography.

### 2. State Management & Context
- **React State / Hooks**: Global app state (like the current view or loaded bills) is maintained inside `App.tsx` using `useState`.
- **AuthContext (`contexts/AuthContext.tsx`)**: Global context utilizing the `createContext` and `useContext` hooks to manage user authentication state. 
    - Handles fetching user tokens (`api/auth/login`).
    - Validates an active session (`api/auth/me`) before allowing access to private routes.
    - Exposes properties like `isAuthenticated`, `isLoading`, and `user`.

### 3. API Calls & Network Layer
- **apiService (`services/apiService.ts`)**: Replaces local storage functions entirely.
    - Utilizes standard `fetch` syntax combined with async/await.
    - Contains an `authFetch` wrapper that automatically injects the `Bearer` token into headers and forces a reload/logout on `401 Unauthorized`.
- Calls are made for `getBills`, `saveBill`, and `deleteBill`, mirroring typical REST structures.

### 4. Routing Logic
- **Conditional Rendering**: Instead of complex routers like `react-router-dom`, the app handles lightweight view switching via the `AppView` enum inside `App.tsx`'s `renderView` function.
- If a user is not authenticated (`!isAuthenticated`), the app intercepts the normal view and forces the render of `LoginView.tsx`.

### 5. Storage Mechanisms
- **State Storage**: Most data required right away is stored in React memory (`const [bills, setBills] = useState([])`).
- **Secret Storage**: The JWT token strictly relies on `localStorage` (`billprod_token`). If the token is missing or deemed invalid, the system automatically flushes the local storage to keep state clean.

### 6. Hooks
- **useEffect**: Extensively utilized to trigger side-effects like initializing the authentication verification check on boot, or fetching fresh bills whenever the authentication state resolves to `true`.
- **useAuth**: Custom hook wrapper to cleanly pull properties from `AuthContext` into rendering components.

### 7. Extensibility
- Due to the decoupling of the UI from the network (`apiService`), modifying how data endpoints work requires zero adjustments to the individual component markup.
