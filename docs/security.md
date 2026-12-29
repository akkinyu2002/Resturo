# Security Model & Known Limitations

## Implemented Safeguards

- **Unpredictable Table Tokens**: Each table QR encodes a random token verified server-side. Editing the URL cannot impersonate another table.
- **Server-Side Price & Availability Verification**: Client totals and unit prices are ignored on submission. Unavailable items are rejected before order creation.
- **Price Snapshots**: Line-item prices are copied into `Order_Items` at order time so historical bills remain accurate after menu edits.
- **Session-Scoped Order Tracking**: Customers must present both `table_token` and active `session_id` to view orders or cancel unacknowledged requests, preventing sequential order ID guessing.
- **Duplicate & Concurrency Guards**: Orders carry an `idempotency_key`; service requests block duplicates within 2 minutes; Apps Script writes run under `LockService.getScriptLock()`.
- **No Plaintext Passwords**: Local Express uses `scrypt` salted hashes with timing-safe comparison and in-memory Bearer tokens (never `localStorage`). Apps Script stores salted SHA-256 hashes in Script Properties, outside the spreadsheet.
- **Formula Injection Mitigation**: Apps Script sanitizes leading `=`, `+`, `-`, `@` characters in free-text customer notes before writing to Google Sheets.
- **Honest Payment Handling**: Digital payment methods (`eSewa`, `Khalti`) cannot be marked paid from the browser.

## Google Apps Script Platform Limitations

- Apps Script Web Apps do not support custom CORS preflight (`OPTIONS`) headers; the client therefore uses `text/plain;charset=utf-8` POST payloads and passes session tokens in the request body.
- Apps Script enforces execution time (~6 min) and concurrency quotas (~30 simultaneous executions). Menu/settings reads use `CacheService`, and frontend polling pauses when browser tabs are hidden.
- Because `CacheService` is short-lived (~12h max TTL), staff sessions expire gracefully and require re-authentication.
- For high-volume multi-branch restaurants (>500 concurrent orders/hour), migrate behind the existing `restaurantApi` adapter to a dedicated relational database.
