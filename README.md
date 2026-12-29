# Patan Hearth — Smart QR Restaurant Ordering & Management System

Production-oriented QR table ordering, one-click service requests, kitchen display system (KDS), and Google Sheets owner management platform designed for cafes and restaurants in Nepal.

## What's Included

- **Customer QR Ordering (`/t/:token`)**: Token validation, categorized digital menu, live search, Veg/Non-Veg & spice metadata, customization modal, offline-resilient cart, server-verified NPR checkout, live order tracking, and one-click service requests (Water, Waiter, Bill, Tissues, Cleaning, Extra Plates/Cutlery).
- **Staff & Kitchen Dashboard (`/staff/login`, `/staff`)**: Role-scoped auth (`owner`, `manager`, `kitchen`, `service`), order queue, tablet KDS, service request console, explicit table session reset, QR code generator (individual PNG, printable PDF, token rotation), sales analytics (`Recharts`), and Google Sheets schema guide.
- **Modular Google Apps Script Backend (`backend/`)**: 11 `.gs` modules using `LockService`, `CacheService`, batch reads/writes, formula-injection sanitization, and salted credential hashes in Script Properties.
- **Local Express Adapter (`server.ts`)**: Mirrors the exact 9-worksheet schema so all end-to-end flows run immediately with `scrypt` password hashing, Bearer token auth, idempotency keys, and Zod validation.

## Quick Start

```bash
npm install
npm run dev
```

On first visit to `/staff/login`, if `STAFF_INITIAL_PASSWORD` is unset, you'll be prompted to create the Owner password securely once.

## Documentation

- [Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md)
- [Deployment Guide (Google Sheets + Apps Script + Vercel)](docs/deployment-guide.md)
- [Security & Limitations](docs/security.md)
- [Owner Guide](docs/owner-guide.md)
