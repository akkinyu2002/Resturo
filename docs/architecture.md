# System Architecture

The Smart QR Restaurant Ordering & Management System separates presentation, domain logic, and persistence so small cafes can launch on Google Sheets + Apps Script today and swap to a dedicated relational database later without rewriting the frontend.

## High-Level Layers

1. **Customer Web App (`/t/:token`)**
   - Mobile-first React + Vite + Tailwind interface.
   - Validates an unpredictable table token with the backend before rendering menu controls.
   - Maintains table-scoped cart persistence in `localStorage` and refreshes order/request statuses via visibility-aware polling (stops when tabs are hidden).

2. **Staff & Kitchen Operations Console (`/staff/login`, `/staff`)**
   - Role-scoped workspace (`owner`, `manager`, `kitchen`, `service`).
   - Supports filterable order queues, high-contrast tablet Kitchen Display System (KDS), separate service request alerts, explicit table session resets, QR generation/printing/rotation, and sales analytics (`Recharts`).

3. **Swappable API Adapter (`src/services/api/client.ts`)**
   - **Built-in Express adapter** (`server.ts`, default when `VITE_APPS_SCRIPT_URL` is unset): Persists all 9 normalized tables in `.data/restaurant-store.json` with `scrypt` password hashing, timing-safe comparison, Zod input validation, idempotency keys, and rate limiting.
   - **Google Apps Script adapter** (active when `VITE_APPS_SCRIPT_URL` is configured): Routes all operations to `backend/Router.gs` using `text/plain;charset=utf-8` POST payloads to avoid browser CORS preflight failures.

4. **Google Sheets Primary Database**
   - 9 normalized worksheets: `Settings`, `Menu`, `Categories`, `Tables`, `Orders`, `Order_Items`, `Service_Requests`, `Staff`, `Analytics`.
   - Price snapshots stored inside `Order_Items` preserve historical totals even when menu prices change.

## Multi-Restaurant Readiness

All order headers, service requests, and settings include `restaurant_id`, enabling tenant isolation in future multi-location deployments.
