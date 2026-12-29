# Patan Hearth — Smart QR Restaurant Ordering & Management System (Full Project README)

**Date:** December 29, 2026  
**Project Name:** Patan Hearth QR Ordering  
**Primary Purpose:** Production-oriented QR table ordering, one-click table service requests, tablet Kitchen Display System (KDS), and Google Sheets owner management platform designed for small and medium-sized cafes and restaurants in Nepal (multi-restaurant ready via `restaurant_id`).

This document records **every single request, architectural decision, file created, dependency installed, security safeguard, test executed, UI polish fix, and remaining deployment step** completed so far.

---

## Table of Contents

1. [Chronological Request & Execution Log](#1-chronological-request--execution-log)
2. [Requirements Coverage Matrix](#2-requirements-coverage-matrix)
3. [Technology Stack & Exact Dependencies](#3-technology-stack--exact-dependencies)
4. [Architecture & Dual-Adapter Strategy](#4-architecture--dual-adapter-strategy)
5. [Complete Project File Inventory](#5-complete-project-file-inventory)
6. [Design System & Visual Identity](#6-design-system--visual-identity)
7. [Google Sheets 9-Worksheet Database Schema](#7-google-sheets-9-worksheet-database-schema)
8. [Seeded Pilot Cafe Data (`Patan Hearth`)](#8-seeded-pilot-cafe-data-patan-hearth)
9. [Complete API Contract (Express & Google Apps Script)](#9-complete-api-contract-express--google-apps-script)
10. [Security Safeguards & Known Limitations](#10-security-safeguards--known-limitations)
11. [Testing, Browser Verification & Polish Log](#11-testing-browser-verification--polish-log)
12. [Environment Variables & Deployment Guide](#12-environment-variables--deployment-guide)
13. [Download Folder Contents](#13-download-folder-contents)
14. [Remaining User Actions Before Production Launch](#14-remaining-user-actions-before-production-launch)

---

## 1. Chronological Request & Execution Log

### Turn 1 — Initial Project Brief & Phase 1 Request
- **User asked:** Build a production-quality Smart QR Restaurant Ordering & Management System targeting cafes/restaurants in Nepal using React, Vite, Tailwind CSS, React Router, Lucide React, Context API, React Hook Form, Zod, QR generation (`qrcode`), `date-fns`, Recharts, Sonner, and Google Apps Script + Google Sheets (explicitly no Firebase, Supabase, MongoDB, or PostgreSQL). Required starting with **Phase 1: Audit and Planning** without overwriting files or dumping code immediately.
- **Completed:**
  - Audited the entire starter workspace (`package.json`, `index.html`, `metadata.json`, `src/App.tsx`, `src/index.css`, `src/main.tsx`, `tsconfig.json`, `vite.config.ts`, `.env.example`, `.gitignore`).
  - Documented technical risks (Apps Script CORS/redirect handling, Sheets quotas & latency, staff password security, table/order spoofing, payment verification honesty).
  - Created the approved Phase 1 plan artifact (`implementation_plan.md`) detailing architecture, dual-adapter strategy, 9-worksheet schema, design system, security model, and Phases 1–6 roadmap.
  - Modified zero application source files during Phase 1.

### Turn 2 — Plan Approval (`Proceed`) & Full Implementation (Phases 2–6)
- **User asked:** `Proceed` with the approved implementation plan.
- **Completed:**
  1. **Installed all required packages** in one batched install (`react-router-dom`, `react-hook-form`, `zod`, `@hookform/resolvers`, `qrcode`, `@types/qrcode`, `date-fns`, `recharts`, `sonner`).
  2. **Generated 6 cohesive editorial cafe/food images** saved under `src/assets/images/` (`cafe_hero_interior`, `dish_steamed_momo`, `dish_woodfired_pizza`, `dish_masala_chiya`, `dish_specialty_latte`, `dish_avocado_breakfast`).
  3. **Configured project metadata & design system** (`metadata.json`, `index.html` with Google Fonts & synced meta tags, `.env.example`, `package.json` scripts updated to `tsx server.ts` / `node server.ts`, `src/index.css` with Tailwind v4 `@theme` tokens and QR print stylesheet).
  4. **Built decoupled domain layer** (`src/types/domain.ts`, `src/constants/domain.ts`, `src/utils/pricing.ts`, `src/utils/workflow.ts`, `src/utils/analytics.ts`, `src/utils/validation.ts`) plus **11 deterministic `node:test` unit tests** (`src/utils/pricing.test.ts`).
  5. **Built local Express API adapter** (`server/store.ts`, `server/auth.ts`, `server.ts`) mirroring all 9 Google Sheets worksheets with persistent JSON storage (`.data/restaurant-store.json`), `scrypt` salted password hashing, timing-safe comparisons, one-time first-run Owner password setup, in-memory Bearer token sessions, rate limiting, idempotency keys, and Vite dev middleware on port 3000.
  6. **Built complete modular Google Apps Script backend** (`backend/*.gs` — all 11 modules: `Config.gs`, `Utilities.gs`, `Validation.gs`, `Security.gs`, `MenuService.gs`, `TableService.gs`, `OrderService.gs`, `RequestService.gs`, `StaffService.gs`, `AnalyticsService.gs`, `Router.gs`).
  7. **Built frontend API adapter, contexts, and hooks** (`src/services/api/client.ts`, `src/services/cart/cartStorage.ts`, `src/context/StaffAuthContext.tsx`, `src/context/CartContext.tsx`, `src/hooks/useVisibilityPolling.ts`).
  8. **Built common & customer QR ordering UI** (`SafeImage`, `OrderStatusBadge`, `ServiceStatusBadge`, `TableStateBadge`, `DietaryMark`, `LoadingSkeleton`, `MenuCard`, `ItemCustomizeModal`, `CartDrawer`, `OrderTracker`, `ServiceRequestPanel`).
  9. **Built staff & kitchen operations UI** (`OrdersPanel`, `KitchenPanel`, `ServiceRequestsPanel`, `TablesPanel`, `QrManagerPanel`, `AnalyticsPanel`, `SheetsGuidePanel`).
  10. **Built all routes & pages** (`/` DirectoryPage, `/t/:token` CustomerOrderPage, `/staff/login` StaffLoginPage, `/staff` StaffDashboardPage, `*` NotFoundPage, `src/App.tsx`).
  11. **Created utility scripts & documentation** (`scripts/setup-spreadsheet.js`, `scripts/generate-qr.js`, `docs/architecture.md`, `docs/api-documentation.md`, `docs/deployment-guide.md`, `docs/security.md`, `docs/owner-guide.md`, `README.md`).
  12. **Verified & polished:** Passed 11/11 unit tests, `tsc --noEmit`, `vite build`, 6 server-side security API curl tests, and real headless Chromium checks (desktop `1440x900` and mobile `390x844`). Fixed 2 mobile polish defects caught in Round 1 screenshots (header truncation of `"Patan Hearth"` and clipped search placeholder), then re-tested, rebuilt, and re-captured in Round 2.

### Turn 3 — Downloadable Single File & Comprehensive README Request
- **User asked:** Create a new full README documenting everything done so far (every request, every feature, every detail for later analysis), create a `download/` folder, and package everything into a single downloadable file.
- **Completed:**
  - Created `/FULL_PROJECT_README.md` (this document).
  - Created `/download/` folder containing:
    - `/download/patan-hearth-qr-system.zip` (single downloadable archive of the entire clean codebase, scripts, docs, Apps Script backend, and generated images).
    - `/download/FULL_PROJECT_README.md` (standalone copy of this README).

---

## 2. Requirements Coverage Matrix

| Requirement | Status | Implementation Details |
| :--- | :--- | :--- |
| Customer QR table routing (`/t/:token`) | Implemented | Validates unpredictable 24-char token on backend before showing menu; invalid codes show clear recovery screen. |
| Digital menu (search, categories, featured, NPR, veg/non-veg, spice, availability) | Implemented | Loaded from backend API (never hardcoded in UI components), debounced search, Veg & drinks filter, customization modal. |
| Shopping cart & checkout | Implemented | Table-scoped `localStorage` persistence, add/remove/step qty, special notes, server-aligned Nepali VAT (13%) + Service Charge (10%), blocks sold-out items, server ignores client prices. |
| Payment methods (`Pay at counter` + integration-ready digital) | Implemented | `Pay at counter` active; `eSewa` & `Khalti` explicitly locked and server-rejected until official merchant credentials and server-side verification are configured. |
| Order tracking (`ORD-YYYYMMDD-NNN`) | Implemented | 5-step visual progress tracker (`Pending → Accepted → Preparing → Ready → Served` / `Cancelled`) with visibility-aware polling (pauses when tab hidden) and session ownership validation. |
| One-click service requests (Water, Waiter, Bill, Tissues, Cleaning, Cutlery) | Implemented | Immediate feedback, 2-minute backend duplicate guard, live statuses (`New`, `Acknowledged`, `Completed`, `Cancelled`), customer cancel allowed before acknowledgement. |
| Staff authentication & RBAC (`Owner`, `Manager`, `Kitchen`, `Service`) | Implemented | First-run Owner setup/claim on local Express when `STAFF_INITIAL_PASSWORD` is unset; `scrypt` hashes + timing-safe comparison + in-memory Bearer tokens; Script Properties hashes on Apps Script. |
| Order management & filterable queue | Implemented | Filter tabs for All + all 6 statuses, new-order highlight, validated next-step transitions, counter payment confirmation. |
| Kitchen view (KDS) | Implemented | High-contrast tablet-optimized cards sorted oldest-first, elapsed order age indicator, oversized touch action buttons. |
| Service request management | Implemented | Separate panel distinguishing active vs completed/cancelled requests, elapsed timers, Acknowledge/Complete buttons. |
| Table & session management | Implemented | States: `Available`, `Occupied`, `Active order`, `Bill requested`, `Needs assistance`. Served tables remain occupied until staff explicitly confirm **End session & reset**. |
| Google Sheets 9-worksheet schema | Implemented | Full schema in `scripts/setup-spreadsheet.js`, `src/constants/domain.ts`, `backend/*.gs`, and `SheetsGuidePanel.tsx`. |
| Google Apps Script modular backend (11 `.gs` files) | Implemented | Uses `LockService`, `CacheService`, batch reads/writes, formula-injection sanitization, CORS-safe `text/plain` POST routing. |
| QR code generation, PNG download, printable PDF, token regeneration | Implemented | Built with `qrcode` library inside `/staff` QR Codes tab + `@media print` grid layout + `scripts/generate-qr.js` CLI batch generator. Regenerating deactivates old QR and ends linked session. |
| Analytics dashboard | Implemented | `Recharts` 7-day revenue bar chart, weekly/monthly totals, average order value, total vs cancelled orders, popular items table, payment breakdown, service request stats. |
| Live Google Sheet & Apps Script connection | Ready for deployment | Requires user to create the Google Sheet, paste `backend/*.gs`, set Script Properties, deploy Web App, and configure `VITE_APPS_SCRIPT_URL`. |
| eSewa / Khalti live verification | Ready for credentials | Interface and server-side rejection guard in place; requires official provider credentials and server callback verification. |
| Vercel deployment | Ready for deployment | Standard `npm run build` / `dist` output with `.env.example` documenting `VITE_APPS_SCRIPT_URL` and `VITE_RESTAURANT_ID`. |

---

## 3. Technology Stack & Exact Dependencies

### Runtime Dependencies (`package.json`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `react` | `^19.0.1` | Core UI framework |
| `react-dom` | `^19.0.1` | DOM renderer |
| `react-router-dom` | `^7.18.8` | Client-side routing (`/`, `/t/:token`, `/staff/login`, `/staff`) |
| `react-hook-form` | `^7.94.0` | Form handling (checkout, login, first-run owner setup) |
| `@hookform/resolvers` | `^7.1.0` | Zod integration resolver for React Hook Form |
| `zod` | `^4.6.7` | Shared client & server input validation |
| `lucide-react` | `^0.546.0` | Clean consistent UI iconography |
| `qrcode` | `^1.5.4` | QR PNG data URL & CLI batch PNG generation |
| `@types/qrcode` | `^1.5.6` | TypeScript definitions for `qrcode` |
| `date-fns` | `^4.4.0` | Date formatting utilities |
| `recharts` | `^3.11.3` | Sales & revenue analytics charts |
| `sonner` | `^2.0.8` | Non-intrusive toast notifications |
| `express` | `^4.21.2` | Local API adapter server & Vite dev middleware host |
| `dotenv` | `^17.2.3` | Environment variable loading in `server.ts` |
| `vite` | `^8.3.0` | Dev bundler and production build tool |
| `@vitejs/plugin-react` | `^6.1.1` | Vite React plugin |
| `@tailwindcss/vite` | `^4.3.3` | Tailwind CSS v4 Vite integration |
| `@google/genai` | `^2.4.0` | Pre-installed starter dependency (not used in ordering app) |

### Dev Dependencies (`package.json`)
`typescript ^7.0.2`, `tsx ^4.21.0`, `tailwindcss ^4.3.3`, `autoprefixer ^10.4.21`, `esbuild ^0.25.0`, `@types/express ^4.17.21`, `@types/node ^22.14.0`, `@types/react ^19.3.0`, `@types/react-dom ^19.3.0`.

### Scripts (`package.json`)
- `npm run dev` → `tsx server.ts` (Express API + Vite middleware on port `3000`)
- `npm run build` → `vite build` (compiles frontend to `dist/` and copies `src/assets/` via Vite plugin)
- `npm start` → `node server.ts`
- `npm run lint` → `tsc --noEmit`
- `npm run clean` → `rm -rf dist server.js`
- Unit tests → `npx --yes tsx --test src/utils/pricing.test.ts`

### Database Constraint Check
- **Zero** Firebase, Supabase, MongoDB, or PostgreSQL packages were added.

---

## 4. Architecture & Dual-Adapter Strategy

```text
┌──────────────────────────────┐     ┌────────────────────────────────┐
│   Customer Mobile Browser    │     │   Staff & Kitchen Tablet/Web   │
│   /t/:token  (QR Ordering)   │     │   /staff  (RBAC Console & KDS) │
└──────────────┬───────────────┘     └───────────────┬────────────────┘
               │                                     │
               ▼                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│        React 19 + Vite 8 + Tailwind v4 + Router + Hook Form + Zod   │
│     Context State (StaffAuth, Cart) · Recharts · qrcode · Sonner    │
│          Swappable API Adapter (src/services/api/client.ts)         │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼ (Default when env unset)        ▼ (When VITE_APPS_SCRIPT_URL set)
┌──────────────────────────┐      ┌───────────────────────────────────┐
│   Express API Server     │      │   Google Apps Script Web App      │
│   server.ts (/api/*)     │      │   backend/*.gs (11 modules)       │
│   scrypt auth · Bearer   │      │   LockService · CacheService      │
│   Zod · Rate limit       │      │   text/plain POST (CORS-safe)     │
│   .data/restaurant-store │      │   302 redirect follow             │
└──────────────────────────┘      └─────────────────┬─────────────────┘
                                                    ▼
                                  ┌───────────────────────────────────┐
                                  │   Google Sheets (9 Worksheets)    │
                                  │   Settings · Menu · Categories    │
                                  │   Tables · Orders · Order_Items   │
                                  │   Service_Requests · Staff        │
                                  │   Analytics                       │
                                  └───────────────────────────────────┘
```

**Why Dual-Adapter?**
Google Apps Script Web Apps cannot be provisioned automatically without your Google account and Spreadsheet ID. Having `src/services/api/client.ts` transparently switch between the local Express adapter (using the exact same 9-table schema and server-side validation) and the deployed Google Apps Script Web App ensures zero fake frontend mocks while letting you run and test everything right away.

---

## 5. Complete Project File Inventory

### Root Configuration & Entry Points
- `package.json` — Dependencies and npm scripts (`dev`, `build`, `start`, `lint`, `clean`)
- `tsconfig.json` — TypeScript configuration
- `vite.config.ts` — Vite + React + Tailwind v4 + `copy-unbundled-src-assets` plugin
- `metadata.json` — `"Patan Hearth QR Ordering"` name and description
- `index.html` — Google Fonts (`Fraunces`, `DM Sans`, `JetBrains Mono`) and synced SEO/OpenGraph metadata
- `.env.example` — Environment variable template (`GEMINI_API_KEY`, `APP_URL`, `STAFF_INITIAL_PASSWORD`, `VITE_APPS_SCRIPT_URL`, `VITE_RESTAURANT_ID`)
- `README.md` — Concise quick-start README
- `FULL_PROJECT_README.md` — This exhaustive project record
- `server.ts` — Express API server + Vite dev middleware / static `dist` host on port 3000

### Local Server Modules (`server/`)
- `server/store.ts` — Persistent JSON store (`.data/restaurant-store.json`) mirroring all 9 worksheets with deterministic Patan Hearth seed data and secure token generator
- `server/auth.ts` — `scrypt` salted password hashing, `crypto.timingSafeEqual`, one-time first-run Owner claim (`.data/auth-secrets.json`), `STAFF_INITIAL_PASSWORD` override, and in-memory 12h Bearer session store

### Google Apps Script Production Backend (`backend/` — 11 modules)
- `backend/Config.gs` — Sheet names, cache TTLs, lock timeout, Script Properties spreadsheet resolver
- `backend/Utilities.gs` — Batch `getValues()`/`setValues()`, JSON response envelope, formula-injection sanitization, date-sequenced `ORD-YYYYMMDD-NNN` generator, token generator, cache invalidation, logging
- `backend/Validation.gs` — Order/request payload checks and state transition rules
- `backend/Security.gs` — Salted SHA-256 credential hashing in Script Properties (`setStaffCredential_`), constant-time compare, session token cache, RBAC role permission map
- `backend/MenuService.gs` — Cached reads for `Settings`, `Categories`, and `Menu`
- `backend/TableService.gs` — Token validation with `LockService`, public directory, derived staff table statuses, explicit reset, QR token regeneration
- `backend/OrderService.gs` — Concurrency-safe order creation, idempotency check, price/availability verification, batch `Order_Items` write with price snapshots, session-scoped tracking, staff status updates
- `backend/RequestService.gs` — Service request creation with 2-minute duplicate window, customer cancel before acknowledgement, staff updates
- `backend/StaffService.gs` — Staff authentication and bootstrap status (reads zero plaintext passwords from Sheets)
- `backend/AnalyticsService.gs` — Revenue (daily 7-day, weekly, monthly), cancelled orders, popular items, payment breakdown, service request stats
- `backend/Router.gs` — `doGet` and `doPost` Web App router accepting CORS-safe `text/plain;charset=utf-8` JSON bodies

### Frontend Core (`src/`)
- `src/main.tsx` — React root mount
- `src/App.tsx` — React Router routes (`/`, `/t/:token`, `/staff/login`, `/staff`, `*`), `StaffAuthProvider`, `CartProvider`, Sonner `<Toaster />`
- `src/index.css` — Tailwind v4 `@import "tailwindcss"`, `@theme` design tokens, scrollbar utility, `@media print` QR PDF grid layout
- `src/types/domain.ts` — All TypeScript interfaces for the 9 worksheets, API payloads, and UI states
- `src/constants/domain.ts` — Order transition map, service request metadata, role permission matrix (`ROLE_PERMISSIONS`), payment metadata, spice labels, `SHEET_SCHEMA_SPEC`

### Pure Domain Utilities & Tests (`src/utils/`)
- `src/utils/pricing.ts` — NPR formatting, `roundMoney`, Nepali service charge + VAT calculation, cart key & subtotal helpers, unavailable item detector
- `src/utils/workflow.ts` — Order/request state transition validators, `deriveTableState`, `isSafeUrl`, elapsed time formatter, `generateOrderId`
- `src/utils/analytics.ts` — Pure analytics aggregation engine
- `src/utils/validation.ts` — Zod schemas for checkout, orders, service requests, staff login, owner setup, status updates
- `src/utils/pricing.test.ts` — 11 deterministic `node:test` unit tests

### API, State & Hooks
- `src/services/api/client.ts` — Dual-adapter client (`express` vs `apps_script`) with typed error handling (`ApiError`)
- `src/services/cart/cartStorage.ts` — Table-scoped `localStorage` cart persistence
- `src/context/StaffAuthContext.tsx` — In-memory Bearer token session management (never stored in browser storage)
- `src/context/CartContext.tsx` — Shopping cart actions (add, update quantity, update note, remove, clear)
- `src/hooks/useVisibilityPolling.ts` — Adaptive polling hook that pauses when `document.visibilityState === 'hidden'`

### Pages (`src/pages/`)
- `src/pages/DirectoryPage.tsx` (`/`) — Editorial hub with cafe hero photo, live table QR session cards, staff console link, and 3-part workflow overview
- `src/pages/CustomerOrderPage.tsx` (`/t/:token`) — Full mobile-first QR ordering experience (`Menu`, `Orders`, `Service` tabs, debounced search, category tabs, Veg filter, sticky mobile cart bar)
- `src/pages/StaffLoginPage.tsx` (`/staff/login`) — Automatic inline first-run Owner password setup when unconfigured, plus role-based staff login & active role email directory
- `src/pages/StaffDashboardPage.tsx` (`/staff`) — Protected tablet/desktop sidebar console with role-scoped tabs (`Orders`, `Kitchen view`, `Requests`, `Tables`, `QR codes`, `Analytics`, `Sheets setup`)
- `src/pages/NotFoundPage.tsx` (`*`) — Clean 404 fallback page

### Modular UI Components (`src/components/`)
- **Common:** `SafeImage.tsx`, `OrderStatusBadge.tsx` (also exports `ServiceStatusBadge`, `TableStateBadge`, `DietaryMark`), `LoadingSkeleton.tsx` (`MenuGridSkeleton`, `TableRowsSkeleton`)
- **Customer:** `menu/MenuCard.tsx`, `menu/ItemCustomizeModal.tsx`, `cart/CartDrawer.tsx`, `orders/OrderTracker.tsx`, `service/ServiceRequestPanel.tsx`
- **Staff:** `staff/OrdersPanel.tsx`, `staff/KitchenPanel.tsx`, `staff/ServiceRequestsPanel.tsx`, `staff/TablesPanel.tsx`, `staff/QrManagerPanel.tsx`, `staff/AnalyticsPanel.tsx`, `staff/SheetsGuidePanel.tsx`

### Generated Local Image Assets (`src/assets/images/`)
- `cafe_hero_interior_1798558659266.jpg` (16:9) — Sunlit Patan specialty cafe interior
- `dish_avocado_breakfast_1798558661565.jpg` (4:3) — Avocado sourdough & poached eggs
- `dish_steamed_momo_1798558661035.jpg` (4:3) — Hand-pleated steamed momo with sesame-tomato achar
- `dish_woodfired_pizza_1798558659587.jpg` (4:3) — Blistered sourdough wood-fired margherita pizza
- `dish_specialty_latte_1798558660382.jpg` (4:3) — Single-origin Nepali flat white with croissant
- `dish_masala_chiya_1798558660444.jpg` (4:3) — Spiced Himalayan masala chiya with cardamom

### Utility Scripts (`scripts/`) & Documentation (`docs/`)
- `scripts/setup-spreadsheet.js` — Apps Script function `setupSpreadsheet()` initializing all 9 tabs + starter settings/categories/tables
- `scripts/generate-qr.js` — Batch CLI QR PNG exporter using `qrcode`
- `docs/architecture.md` — Architecture & multi-restaurant overview
- `docs/api-documentation.md` — Public & protected endpoint tables
- `docs/deployment-guide.md` — Google Sheets, Apps Script, and Vercel instructions
- `docs/security.md` — Safeguards and Apps Script limitations
- `docs/owner-guide.md` — Non-technical owner instructions

---

## 6. Design System & Visual Identity

- **Palette (Warm Specialty Cafe Aesthetic, 60–30–10 discipline):**
  - Dominant canvas: `#FAF8F5` (warm off-white)
  - Structural surface: `#F2EFE9` (soft stone)
  - Card surface: `#FFFFFF`
  - Primary ink: `#1F1F1D` (deep charcoal)
  - Muted ink: `#5E5B55`
  - Hairline border: `#E4DFD5`
  - Primary accent: `#2F4F3E` (forest olive, hover `#233C2E`)
  - Semantic states (always paired with explicit text labels): Amber `#B45309`, Forest `#2F4F3E`, Crimson `#B91C1C`, Slate `#475569`
- **Typography:**
  - Display / Brand / Headings: `Fraunces` (editorial serif)
  - Body / UI / Navigation: `DM Sans`
  - Prices, Order IDs, Timers, Analytics tables: `JetBrains Mono` with `tabular-nums`
- **Restraint Rules Applied:** No static pill badge clutter, no pulsing decorative dots, no thick left accent borders, no fake telemetry bars, single-level card elevation with hairline borders, consistent 4:3 food photography frames, and safe fallback icons/surfaces on items without photos.

---

## 7. Google Sheets 9-Worksheet Database Schema

| Worksheet | Columns | Purpose |
| :--- | :--- | :--- |
| `Settings` | `setting_key \| setting_value` | Restaurant name, address, contact, currency (`NPR`), tax %, service charge %, hours, status, payment methods |
| `Menu` | `product_id \| name \| description \| category \| price \| image_url \| available \| featured \| preparation_time \| dietary_type \| sort_order` | Dynamic product catalog synced to customers |
| `Categories` | `category_id \| category_name \| image_url \| active \| sort_order` | Menu tabs and display order |
| `Tables` | `table_id \| table_number \| unique_token \| active \| current_session_id` | Unpredictable QR tokens & active dining sessions |
| `Orders` | `order_id \| restaurant_id \| table_id \| session_id \| order_timestamp \| subtotal \| tax \| service_charge \| total \| payment_method \| payment_status \| order_status \| customer_note` | Order headers with server-calculated totals |
| `Order_Items` | `item_id \| order_id \| product_id \| product_name \| quantity \| unit_price \| customization \| special_instruction \| line_total` | Price snapshots preserving historical accuracy |
| `Service_Requests` | `request_id \| restaurant_id \| table_id \| session_id \| request_type \| timestamp \| status \| staff_note` | Table assistance alerts |
| `Staff` | `staff_id \| name \| email \| role \| active` | Role directory (zero plaintext passwords) |
| `Analytics` | `metric_key \| metric_value \| updated_at` | Aggregated business metrics |

---

## 8. Seeded Pilot Cafe Data (`Patan Hearth`)

- **Settings:** `Patan Hearth`, `Mangal Bazaar Lane, Patan, Lalitpur 44700`, `+977 1-5524810`, `NPR`, `13% VAT`, `10% Service Charge`, `07:30 AM – 09:30 PM`.
- **Categories (9):** Breakfast, Momo, Pizza, Snacks, Burgers, Main Course, Coffee, Drinks, Desserts.
- **Menu Items (18):** Includes 5 featured items with bespoke photography, customizable sizes/spice/add-ons, and **1 intentionally sold-out item** (`P-402 Roasted Timur Peanut Sadeko`) to verify unavailability enforcement end-to-end.
- **Tables (8):** Tables `01`–`08` across Window, Courtyard, Main Hall, and Terrace zones, each with a unique unpredictable token (`ph_tXX_...`). Tables 01, 02, 04, and 07 start with active seeded dining sessions to demonstrate live staff/kitchen/request states immediately.
- **Sample Orders (7) & Service Requests (4):** Seeded historical and live records powering the Orders Queue, Kitchen Display, Service Requests panel, and 7-day Analytics charts.
- **Staff Accounts (4, no plaintext passwords):**
  - `owner@patanhearth.np` — Owner
  - `manager@patanhearth.np` — Manager
  - `kitchen@patanhearth.np` — Kitchen Staff
  - `service@patanhearth.np` — Service Staff

---

## 9. Complete API Contract (Express & Google Apps Script)

All responses use the envelope `{ "success": boolean, "data": T | null, "message": string }`.

### Public Endpoints
| Express Route | Apps Script Action | Purpose |
| :--- | :--- | :--- |
| `GET /api/settings` | `GET ?action=settings` | Restaurant settings |
| `GET /api/directory` | `GET ?action=directory` | Active tables & derived states |
| `GET /api/menu` | `GET ?action=menu` | Categories and full menu |
| `POST /api/table/validate` | `POST validate_table` | Validate QR token, return/open `session_id` |
| `POST /api/orders` | `POST create_order` | Server-verified order creation (`idempotency_key`) |
| `GET /api/orders/session` | `GET ?action=session_orders` | Session-scoped order tracking |
| `GET /api/requests/session` | `GET ?action=session_requests` | Session-scoped service requests |
| `POST /api/requests` | `POST create_request` | One-click service request with duplicate guard |
| `POST /api/requests/:id/cancel` | `POST cancel_request` | Customer cancellation while `new` |

### Auth & Protected Staff Endpoints
| Express Route | Apps Script Action | Required Role |
| :--- | :--- | :--- |
| `GET /api/staff/bootstrap-status` | `GET ?action=staff_bootstrap` | Public (returns `needs_setup` & role emails) |
| `POST /api/staff/setup-owner` | *(Apps Script: run `setStaffCredential_()`)* | One-time setup when unset |
| `POST /api/staff/login` | `POST staff_login` | Public |
| `POST /api/staff/logout` | `POST staff_logout` | Any staff |
| `GET /api/staff/me` | `POST staff_me` | Any authenticated staff |
| `POST /api/staff/set-password` | *(Apps Script: run `setStaffCredential_()`)* | Owner |
| `GET /api/staff/orders` | `POST staff_orders` | Owner, Manager, Kitchen, Service |
| `PATCH /api/staff/orders/:id` | `POST staff_update_order` | Owner, Manager, Kitchen, Service (`payment_status`: Owner, Manager, Service) |
| `GET /api/staff/requests` | `POST staff_requests` | Owner, Manager, Kitchen, Service |
| `PATCH /api/staff/requests/:id` | `POST staff_update_request` | Owner, Manager, Service |
| `GET /api/staff/tables` | `POST staff_tables` | Any authenticated staff |
| `POST /api/staff/tables/:id/reset` | `POST staff_reset_table` | Owner, Manager, Service |
| `POST /api/staff/tables/:id/regenerate-token` | `POST staff_regenerate_token` | Owner, Manager |
| `GET /api/staff/analytics` | `POST staff_analytics` | Owner, Manager |
| `PATCH /api/staff/menu/:id/availability` | *(Edit `Menu` sheet directly)* | Owner, Manager |

---

## 10. Security Safeguards & Known Limitations

### Implemented Safeguards
- Unpredictable random table QR tokens verified server-side on every read/write.
- Server-side price, customization, tax, service charge, and availability recomputation (frontend totals are never trusted).
- Session-scoped order tracking (`table_token` + `session_id`) blocking order ID guessing.
- Order idempotency keys and 2-minute duplicate service request blocking.
- Per-IP sliding-window rate limiting on Express API routes.
- No plaintext passwords stored anywhere (`scrypt` + timing-safe comparison on Express; salted SHA-256 in Apps Script `PropertiesService`).
- Staff Bearer tokens held strictly in React memory (never `localStorage` / `sessionStorage`).
- Role-based access enforcement on every protected endpoint.
- Spreadsheet formula-injection sanitization in `backend/Utilities.gs`.
- Safe URL validation (`isSafeUrl`) blocking `javascript:` and `data:` schemes; zero `dangerouslySetInnerHTML`.
- Digital payments (`eSewa`/`Khalti`) strictly blocked server-side until merchant verification is wired.

### Known Platform Limitations
- **Apps Script CORS:** Web Apps do not reliably respond to browser `OPTIONS` preflights; POST calls use `Content-Type: text/plain;charset=utf-8` and carry session tokens inside the JSON body.
- **Apps Script Quotas & Latency:** ~6-minute execution limit, ~30 concurrent executions, ~0.5–1.5s sheet read latency. Mitigated via `CacheService`, batch `getValues()`/`setValues()`, `LockService`, and visibility-aware polling.
- **Multi-branch high-volume scaling:** For >500 concurrent orders/hour, swap behind `src/services/api/client.ts` to a dedicated relational backend.
- **Interactive Staff Dashboard visual pass:** Automated browser capture inspected the first-run Owner setup screen cleanly without claiming a pre-seeded password (leaving `.data/auth-secrets.json` unclaimed for you). All staff API routes and TypeScript builds passed.

---

## 11. Testing, Browser Verification & Polish Log

### Automated Unit Tests (`npx --yes tsx --test src/utils/pricing.test.ts`)
- **Result:** `11 / 11 passed`
  1. `calculateOrderTotals` applies Nepali service charge then VAT accurately
  2. `calculateOrderTotals` handles zero tax and service charge safely
  3. `formatNpr` formats NPR values cleanly
  4. `calculateCartSubtotal` includes size and add-on price deltas
  5. `findUnavailableCartItems` catches sold-out and removed items
  6. Order status transitions block reverting `served` or `cancelled` orders
  7. Customers can only cancel unacknowledged (`new`) service requests
  8. `deriveTableState` keeps served session `occupied` until explicitly reset
  9. `generateOrderId` increments sequence per calendar date
  10. `isSafeUrl` blocks `javascript:`, `data:`, and protocol-relative URLs
  11. `computeAnalytics` excludes cancelled orders from revenue and popular products

### TypeScript & Production Build
- `tsc --noEmit` (`npm run lint`) → **Passed (0 errors)**
- `vite build` (`compile_applet`) → **Passed**

### Live Express API Security & Workflow Tests
- Invalid table token (`POST /api/table/validate`) → `404`
- Unauthenticated staff orders (`GET /api/staff/orders`) → `401`
- Valid Table 03 token (`POST /api/table/validate`) → `200` (returns session ID)
- Sold-out item order (`P-402`) → `409`
- Online wallet payment bypass (`payment_method: "esewa"`) → `400`
- Service request create → `201`, duplicate within 2 min → `409`, customer cancel while `new` → `200`

### Real Browser Verification (`playwright-cli`, Headless Chromium)
- **Round 1 Captures:**
  - `/` Directory (`1440x900`) — Hero cafe photo, 3-zone header, 8 live table cards, zero console errors.
  - `/t/ph_t03_...` Customer Menu (`1440x900`) — Food photography, category strip, veg/non-veg marks, clean NPR alignment, zero console errors.
  - `/staff/login` (`1440x900`) — Clean first-run Owner password setup form, zero console errors.
  - `/t/ph_t01_...` Customer Menu (`390x844` mobile) — Zero horizontal overflow (`scrollWidth <= innerWidth`), caught 2 visual polish defects:
    1. Header truncated `"Patan Hearth"` to `"Patan Hea..."` on narrow 390px screens.
    2. Search input placeholder clipped mid-word (`"Search momo, wood-fired pizza, chiya, c"`).
- **Round 1 Fixes Applied (`src/pages/CustomerOrderPage.tsx`):**
  - Replaced redundant mobile bell icon in top bar with compact `T-01` badge (keeping full `Patan Hearth` wordmark untruncated; `Service` tab sits right below).
  - Shortened search placeholder to `"Search momo, pizza, coffee…"`.
- **Round 2 Re-verification:**
  - Re-ran unit tests (11/11), `tsc --noEmit`, `vite build`, restarted dev server, re-captured `390x844` mobile view — confirmed zero truncation, zero clipping, zero horizontal scroll, zero console errors.

---

## 12. Environment Variables & Deployment Guide

### `.env.example` Keys
- `GEMINI_API_KEY` — Pre-existing template key (unused by QR ordering workflows).
- `APP_URL` — Public URL of hosted applet.
- `STAFF_INITIAL_PASSWORD` — Optional server-side password override for the local Express adapter.
- `VITE_APPS_SCRIPT_URL` — Deployed Google Apps Script Web App `/exec` URL (enables live Google Sheets mode).
- `VITE_RESTAURANT_ID` — Restaurant identifier for multi-tenant deployments (default: `patan-hearth`).

### Quick Local Run
```bash
npm install
npm run dev
```

### Connecting Live Google Sheets + Apps Script
1. Create a blank Google Sheet → **Extensions → Apps Script**.
2. Paste `scripts/setup-spreadsheet.js` and run `setupSpreadsheet()` once.
3. Add all 11 files from `backend/` into the Apps Script project.
4. Set `SPREADSHEET_ID` in **Project Settings → Script Properties**.
5. Run `setStaffCredential_('owner@yourcafe.np', 'StrongPassword!')` once per staff account listed in the `Staff` worksheet.
6. Deploy as a **Web App** (Execute as: **Me**, Access: **Anyone**).
7. Copy the `/exec` URL into `VITE_APPS_SCRIPT_URL` on Vercel and redeploy (`npm run build` → `dist/`).

### Batch CLI QR Code Generation
```bash
BASE_URL=https://your-domain.vercel.app node scripts/generate-qr.js
```

---

## 13. Download Folder Contents

Located at `/download/`:
- **`/download/patan-hearth-qr-system.zip`** — Single downloadable archive containing the entire clean project source code, 11 Google Apps Script `.gs` modules, Express server, setup & QR scripts, docs, 6 generated food/cafe photos, and `FULL_PROJECT_README.md` (excludes `node_modules`, `dist`, `.git`, `.data`, `.playwright-cli`, and `download`).
- **`/download/FULL_PROJECT_README.md`** — Standalone copy of this complete project README for quick reading and sharing.

---

## 14. Remaining User Actions Before Production Launch

1. **Claim Owner Password (Local Preview):** Open `/staff/login` and set your Owner password (or configure `STAFF_INITIAL_PASSWORD` in server secrets).
2. **Provision Live Google Sheet:** Create your production spreadsheet, run `setupSpreadsheet()`, populate real dishes/prices/tables, and deploy `backend/*.gs` as a Web App.
3. **Configure Vercel Environment:** Set `VITE_APPS_SCRIPT_URL` and `VITE_RESTAURANT_ID` in Vercel and deploy the frontend.
4. **Print Physical Table QR Codes:** Open `/staff` → **QR codes** → **Print all QR codes (PDF)** (or run `scripts/generate-qr.js` with your production URL).
5. **Digital Wallet Integration (Optional):** When you obtain official eSewa or Khalti merchant credentials, wire server-side signature/lookup verification before enabling those buttons in `CartDrawer.tsx` and the backend adapters.
