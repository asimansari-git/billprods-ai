# BillProd AI - Key Topics & Concepts

This document summarizes the core technical concepts and implementation strategies used across the BillProd AI application. Studying these topics will provide a deeper understanding of modern full-stack development.

## 1. REST API Design (Backend)
- **Concept:** Creating structured endpoints that correspond to CRUD (Create, Read, Update, Delete) operations.
- **Implementation:** FastAPI's `APIRouter` categorizes logic into distinct domains (`bills`, `auth`, `ai`). HTTP verbs (GET, POST, PUT, DELETE) signify intention.
- **Further Study:** Resource nesting (e.g., how Products are logically tied to Bills), Idempotency, and REST maturity models.

## 2. Authentication and Authorization (JWT)
- **Concept:** Securing application routes so only verified users are granted entry. JSON Web Tokens are stateless, meaning the backend doesn't store session data.
- **Implementation:** `OAuth2PasswordBearer` issues a token during `POST /login` using bcrypt for password security. React stores this in `localStorage` and appends it to subsequent API calls as a `Bearer` token.
- **Further Study:** XSS vs CSRF attacks in relation to token storage mechanisms, JWT verification strategies, Refresh Tokens.

## 3. Object-Relational Mapping (ORM) with SQLAlchemy
- **Concept:** Creating a conceptual bridge between an Object-Oriented paradigm (Python Classes) and Relational Databases (PostgreSQL tables).
- **Implementation:** `models.py` defines schemas. A Session object tracks changes, allowing you to manipulate Python records and then call `.commit()` to flush changes effectively as SQL queries.
- **Further Study:** Lazy loading vs Eager loading (`joinedload`), Foreign Key constraints, and Cascade behaviors (e.g., `delete-orphan`).

## 4. State Management and Context in React
- **Concept:** Passing data deeply down a component tree without manually threading "props" through intermediate components.
- **Implementation:** Utilizing `createContext` and `useContext` to build an `AuthContext`. It wraps the app (`index.tsx`) making the `user` and `isAuthenticated` states globally available alongside mutating functions (`login`, `logout`).
- **Further Study:** Redux vs Context API, Memoization (`useMemo`, `useCallback`) to prevent excessive re-renders when Context values update.

## 5. Asynchronous JavaScript & the Fetch API
- **Concept:** Non-blocking operations are essential for UI fluidity while making network requests.
- **Implementation:** The `apiService.ts` replaces synchronous local storage. Every function is labeled `async` and awaits `fetch` resolution before proceeding. If a fetch returns a status code of 401 (Unauthorized), it automatically orchestrates a hard reload to clear global memory.
- **Further Study:** Promises, Event loop execution, Axios vs Fetch, AbortControllers for cancelling requests.

## 6. Type Safety with TypeScript & Pydantic
- **Concept:** Enforcing strict data structures during runtime and compile-time to prevent unexpected exceptions.
- **Implementation:**
    - **Frontend:** TypeScript `interfaces` (`types.ts`) define the precise shape of `Bill` and `Product`. 
    - **Backend:** Pydantic `BaseModel` handles the serialization/deserialization and throws `422 Unprocessable Entity` if an endpoint is sent malformed data.
- **Further Study:** Type casting, Generics in TypeScript, Pydantic `field_validators`.
