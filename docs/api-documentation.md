# API Documentation

Every endpoint returns a consistent JSON envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed"
}
```

## Public Endpoints

| Express Route | Apps Script Action | Purpose |
| :--- | :--- | :--- |
| `GET /api/settings` | `GET ?action=settings` | Restaurant identity, currency, tax %, service charge %, hours |
| `GET /api/directory` | `GET ?action=directory` | Active tables and derived availability state |
| `GET /api/menu` | `GET ?action=menu` | Active categories and full menu items |
| `POST /api/table/validate` | `POST validate_table` | Verifies table token and returns/opens active `session_id` |
| `POST /api/orders` | `POST create_order` | Server-verified order creation with idempotency key |
| `GET /api/orders/session` | `GET ?action=session_orders` | Session-scoped order tracking (requires `table_token` + `session_id`) |
| `GET /api/requests/session` | `GET ?action=session_requests` | Session-scoped service request status |
| `POST /api/requests` | `POST create_request` | Creates Water/Waiter/Bill/Tissues/Cleaning/Cutlery request |
| `POST /api/requests/:id/cancel` | `POST cancel_request` | Cancels customer's own request while status is `new` |

## Protected Staff Endpoints

Require a server-issued Bearer token (`Authorization: Bearer <token>` on Express, or `body.token` on Apps Script).

| Express Route | Apps Script Action | Required Role |
| :--- | :--- | :--- |
| `GET /api/staff/orders` | `POST staff_orders` | owner, manager, kitchen, service |
| `PATCH /api/staff/orders/:id` | `POST staff_update_order` | owner, manager, kitchen, service (payments: owner/manager/service) |
| `GET /api/staff/requests` | `POST staff_requests` | owner, manager, kitchen, service |
| `PATCH /api/staff/requests/:id` | `POST staff_update_request` | owner, manager, service |
| `GET /api/staff/tables` | `POST staff_tables` | any authenticated staff |
| `POST /api/staff/tables/:id/reset` | `POST staff_reset_table` | owner, manager, service |
| `POST /api/staff/tables/:id/regenerate-token` | `POST staff_regenerate_token` | owner, manager |
| `GET /api/staff/analytics` | `POST staff_analytics` | owner, manager |
