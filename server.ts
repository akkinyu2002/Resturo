import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  generateSecureToken,
  loadDatabase,
  saveDatabase,
} from './server/store.ts';
import {
  claimOwnerPassword,
  createStaffSession,
  getStaffSession,
  isEnvPasswordConfigured,
  needsFirstRunSetup,
  revokeStaffSession,
  setStaffPasswordHash,
  verifyStaffCredentials,
} from './server/auth.ts';
import {
  createOrderSchema,
  createServiceRequestSchema,
  staffLoginSchema,
  staffOwnerSetupSchema,
  updateOrderStatusSchema,
  updateRequestStatusSchema,
} from './src/utils/validation.ts';
import {
  calculateOrderTotals,
  formatCustomizationSummary,
  roundMoney,
} from './src/utils/pricing.ts';
import {
  canCustomerCancelRequest,
  canTransitionOrderStatus,
  canTransitionRequestStatus,
  deriveTableState,
  generateOrderId,
} from './src/utils/workflow.ts';
import { computeAnalytics } from './src/utils/analytics.ts';
import { ROLE_PERMISSIONS } from './src/constants/domain.ts';
import type {
  OrderItemRecord,
  OrderRecord,
  ServiceRequestRecord,
  StaffMember,
  StaffTableOverview,
} from './src/types/domain.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '1mb' }));

// Simple per-IP sliding window rate limiter for abuse mitigation
const rateBuckets = new Map<string, { count: number; resetMs: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'unknown';
    const key = `${ip}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetMs) {
      rateBuckets.set(key, { count: 1, resetMs: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({
        success: false,
        data: null,
        message: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function sendOk<T>(res: Response, data: T, message = 'Operation completed', status = 200) {
  res.status(status).json({ success: true, data, message });
}

function sendError(res: Response, message: string, status = 400) {
  res.status(status).json({ success: false, data: null, message });
}

interface AuthedRequest extends Request {
  staff?: StaffMember;
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction) {
  const staff = getStaffSession(req.headers.authorization);
  if (!staff) {
    sendError(res, 'Authentication required. Please sign in.', 401);
    return;
  }
  req.staff = staff;
  next();
}

function requirePermission(
  check: (role: StaffMember['role']) => boolean,
  message = 'You do not have permission for this action.',
) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.staff || !check(req.staff.role)) {
      sendError(res, message, 403);
      return;
    }
    next();
  };
}

// =============================================================================
// PUBLIC APIs
// =============================================================================

app.get('/api/settings', (_req, res) => {
  const db = loadDatabase();
  sendOk(res, db.settings, 'Settings loaded');
});

app.get('/api/directory', (_req, res) => {
  const db = loadDatabase();
  const tables = db.tables
    .filter((t) => t.active)
    .map((t) => {
      const derived = deriveTableState(t, db.orders, db.service_requests);
      return {
        table_id: t.table_id,
        table_number: t.table_number,
        unique_token: t.unique_token,
        zone: t.zone ?? 'Main Hall',
        seats: t.seats ?? 4,
        state: derived.state,
      };
    });
  sendOk(res, { settings: db.settings, tables }, 'Directory loaded');
});

app.get('/api/menu', (_req, res) => {
  const db = loadDatabase();
  const categories = [...db.categories]
    .filter((c) => c.active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const items = [...db.menu].sort((a, b) => a.sort_order - b.sort_order);
  sendOk(res, { categories, items }, 'Menu loaded');
});

app.post('/api/table/validate', rateLimit(60, 60_000), (req, res) => {
  const token = typeof req.body?.table_token === 'string' ? req.body.table_token.trim() : '';
  if (!token || token.length < 12) {
    sendError(res, 'Invalid or missing table QR code.', 404);
    return;
  }

  const db = loadDatabase();
  const table = db.tables.find((t) => t.unique_token === token && t.active);
  if (!table) {
    sendError(res, 'This table QR code is inactive or has been replaced. Please scan the latest code on your table.', 404);
    return;
  }

  let sessionId = table.current_session_id;
  if (!sessionId) {
    sessionId = `SESS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString('hex')}`;
    table.current_session_id = sessionId;
    saveDatabase(db);
  }

  sendOk(res, {
    restaurant: db.settings,
    table: {
      table_id: table.table_id,
      table_number: table.table_number,
      zone: table.zone,
      seats: table.seats,
    },
    session_id: sessionId,
  }, 'Table verified');
});

app.post('/api/orders', rateLimit(20, 60_000), (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, parsed.error.issues[0]?.message || 'Invalid order data.', 400);
    return;
  }

  const input = parsed.data;
  const db = loadDatabase();

  // Idempotency check to prevent duplicate submissions on flaky mobile connections
  const existingOrderId = db.idempotency_keys[input.idempotency_key];
  if (existingOrderId) {
    const existing = db.orders.find((o) => o.order_id === existingOrderId);
    if (existing) {
      const existingItems = db.order_items.filter((i) => i.order_id === existing.order_id);
      sendOk(res, { ...existing, items: existingItems }, 'Order already received');
      return;
    }
  }

  const table = db.tables.find((t) => t.unique_token === input.table_token && t.active);
  if (!table) {
    sendError(res, 'Table QR code is invalid or expired.', 403);
    return;
  }
  if (!table.current_session_id || table.current_session_id !== input.session_id) {
    sendError(res, 'Your table session has changed. Please refresh the menu and try again.', 409);
    return;
  }

  // Never allow client to fake digital payment verification
  if (input.payment_method !== 'pay_at_counter') {
    sendError(
      res,
      'Online wallet payments (eSewa/Khalti) require merchant credentials and server-side verification. Please choose Pay at Counter.',
      400,
    );
    return;
  }

  // Server-side price & availability verification (ignore any client-sent prices/totals)
  const verifiedItems: OrderItemRecord[] = [];
  let subtotal = 0;

  for (const item of input.items) {
    const product = db.menu.find((m) => m.product_id === item.product_id);
    if (!product) {
      sendError(res, 'One of the items in your cart is no longer on the menu.', 400);
      return;
    }
    if (!product.available) {
      sendError(res, `"${product.name}" is currently sold out. Please remove it from your cart.`, 409);
      return;
    }

    let unitPrice = product.price;
    let sizeLabel: string | undefined;
    if (item.selected_size_id && product.sizes) {
      const matchedSize = product.sizes.find((s) => s.id === item.selected_size_id);
      if (matchedSize) {
        unitPrice += matchedSize.price_delta;
        sizeLabel = matchedSize.label;
      }
    }

    const addonLabels: string[] = [];
    if (item.selected_addon_ids?.length && product.addons) {
      for (const addonId of item.selected_addon_ids) {
        const matchedAddon = product.addons.find((a) => a.id === addonId);
        if (matchedAddon) {
          unitPrice += matchedAddon.price_delta;
          addonLabels.push(matchedAddon.label);
        }
      }
    }

    unitPrice = roundMoney(Math.max(0, unitPrice));
    const lineTotal = roundMoney(unitPrice * item.quantity);
    subtotal = roundMoney(subtotal + lineTotal);

    verifiedItems.push({
      item_id: `OI-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      order_id: '', // assigned below
      product_id: product.product_id,
      product_name: product.name,
      quantity: item.quantity,
      unit_price: unitPrice,
      customization: formatCustomizationSummary(sizeLabel, addonLabels, item.spice_preference),
      special_instruction: (item.special_instruction ?? '').trim(),
      line_total: lineTotal,
    });
  }

  const totals = calculateOrderTotals(
    subtotal,
    db.settings.tax_percentage,
    db.settings.service_charge_percentage,
  );
  const orderId = generateOrderId(db.orders.map((o) => o.order_id));

  const newOrder: OrderRecord = {
    order_id: orderId,
    restaurant_id: db.settings.restaurant_id,
    table_id: table.table_id,
    table_number: table.table_number,
    session_id: table.current_session_id,
    order_timestamp: new Date().toISOString(),
    subtotal: totals.subtotal,
    tax: totals.tax,
    service_charge: totals.service_charge,
    total: totals.total,
    payment_method: input.payment_method,
    payment_status: 'unpaid',
    order_status: 'pending',
    customer_note: (input.customer_note ?? '').trim(),
  };

  for (const vi of verifiedItems) {
    vi.order_id = orderId;
    db.order_items.push(vi);
  }
  db.orders.unshift(newOrder);
  db.idempotency_keys[input.idempotency_key] = orderId;
  saveDatabase(db);

  sendOk(res, { ...newOrder, items: verifiedItems }, `Order ${orderId} placed`, 201);
});

// Session-scoped customer order tracking prevents guessing another table's order ID
app.get('/api/orders/session', rateLimit(60, 60_000), (req, res) => {
  const token = typeof req.query.table_token === 'string' ? req.query.table_token.trim() : '';
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
  const db = loadDatabase();
  const table = db.tables.find((t) => t.unique_token === token && t.active);
  if (!table || !table.current_session_id || table.current_session_id !== sessionId) {
    sendOk(res, [], 'No active session orders');
    return;
  }

  const orders = db.orders
    .filter((o) => o.table_id === table.table_id && o.session_id === sessionId)
    .map((o) => ({
      ...o,
      items: db.order_items.filter((i) => i.order_id === o.order_id),
    }));

  sendOk(res, orders, 'Session orders loaded');
});

app.get('/api/requests/session', rateLimit(60, 60_000), (req, res) => {
  const token = typeof req.query.table_token === 'string' ? req.query.table_token.trim() : '';
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
  const db = loadDatabase();
  const table = db.tables.find((t) => t.unique_token === token && t.active);
  if (!table || !table.current_session_id || table.current_session_id !== sessionId) {
    sendOk(res, [], 'No active session requests');
    return;
  }

  const requests = db.service_requests.filter(
    (r) => r.table_id === table.table_id && r.session_id === sessionId,
  );
  sendOk(res, requests, 'Service requests loaded');
});

app.post('/api/requests', rateLimit(25, 60_000), (req, res) => {
  const parsed = createServiceRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, parsed.error.issues[0]?.message || 'Invalid service request.', 400);
    return;
  }

  const input = parsed.data;
  const db = loadDatabase();
  const table = db.tables.find((t) => t.unique_token === input.table_token && t.active);
  if (!table || !table.current_session_id || table.current_session_id !== input.session_id) {
    sendError(res, 'Table session is invalid or has ended. Please rescan the QR code.', 403);
    return;
  }

  // Duplicate guard: reject identical open request created within last 2 minutes
  const twoMinAgo = Date.now() - 2 * 60 * 1000;
  const duplicate = db.service_requests.find(
    (r) =>
      r.table_id === table.table_id &&
      r.session_id === table.current_session_id &&
      r.request_type === input.request_type &&
      (r.status === 'new' || r.status === 'acknowledged') &&
      new Date(r.timestamp).getTime() > twoMinAgo,
  );
  if (duplicate) {
    sendError(res, 'A matching request is already active for your table. Our team is on the way.', 409);
    return;
  }

  const newReq: ServiceRequestRecord = {
    request_id: `REQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex')}`,
    restaurant_id: db.settings.restaurant_id,
    table_id: table.table_id,
    table_number: table.table_number,
    session_id: table.current_session_id,
    request_type: input.request_type,
    timestamp: new Date().toISOString(),
    status: 'new',
    staff_note: (input.staff_note ?? '').trim(),
  };

  db.service_requests.unshift(newReq);
  saveDatabase(db);
  sendOk(res, newReq, 'Request sent to our team', 201);
});

app.post('/api/requests/:requestId/cancel', rateLimit(25, 60_000), (req, res) => {
  const token = typeof req.body?.table_token === 'string' ? req.body.table_token.trim() : '';
  const sessionId = typeof req.body?.session_id === 'string' ? req.body.session_id.trim() : '';
  const db = loadDatabase();
  const table = db.tables.find((t) => t.unique_token === token && t.active);
  if (!table || table.current_session_id !== sessionId) {
    sendError(res, 'Unauthorized request cancellation.', 403);
    return;
  }

  const request = db.service_requests.find(
    (r) =>
      r.request_id === req.params.requestId &&
      r.table_id === table.table_id &&
      r.session_id === sessionId,
  );
  if (!request) {
    sendError(res, 'Service request not found.', 404);
    return;
  }
  if (!canCustomerCancelRequest(request.status)) {
    sendError(res, 'This request has already been acknowledged and cannot be cancelled here.', 409);
    return;
  }

  request.status = 'cancelled';
  saveDatabase(db);
  sendOk(res, request, 'Request cancelled');
});

// =============================================================================
// STAFF AUTHENTICATION APIs
// =============================================================================

app.get('/api/staff/bootstrap-status', (_req, res) => {
  const db = loadDatabase();
  sendOk(res, {
    needs_setup: needsFirstRunSetup(),
    mode: 'express',
    configured_via_env: isEnvPasswordConfigured(),
    staff_directory: db.staff
      .filter((s) => s.active)
      .map((s) => ({
        staff_id: s.staff_id,
        name: s.name,
        email: s.email,
        role: s.role,
      })),
  });
});

app.post('/api/staff/setup-owner', rateLimit(10, 60_000), (req, res) => {
  if (!needsFirstRunSetup()) {
    sendError(res, 'Owner account has already been configured.', 409);
    return;
  }
  const parsed = staffOwnerSetupSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, parsed.error.issues[0]?.message || 'Invalid setup fields.', 400);
    return;
  }

  const db = loadDatabase();
  const email = parsed.data.email.trim().toLowerCase();
  const claimed = claimOwnerPassword(email, parsed.data.password);
  if (!claimed) {
    sendError(res, 'Owner account has already been configured.', 409);
    return;
  }

  let owner = db.staff.find((s) => s.email.toLowerCase() === email);
  if (!owner) {
    // Also link the primary owner entry so all seeded roles remain usable
    owner = {
      staff_id: 'STF-01',
      name: parsed.data.name.trim(),
      email,
      role: 'owner',
      active: true,
    };
    const existingIdx = db.staff.findIndex((s) => s.role === 'owner');
    if (existingIdx >= 0) {
      db.staff[existingIdx] = owner;
    } else {
      db.staff.unshift(owner);
    }
    saveDatabase(db);
  } else {
    owner.name = parsed.data.name.trim();
    owner.role = 'owner';
    owner.active = true;
    saveDatabase(db);
  }

  const session = createStaffSession(owner);
  sendOk(res, session, 'Owner account configured', 201);
});

app.post('/api/staff/login', rateLimit(15, 60_000), (req, res) => {
  const parsed = staffLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, parsed.error.issues[0]?.message || 'Invalid login credentials.', 400);
    return;
  }

  const db = loadDatabase();
  const member = verifyStaffCredentials(parsed.data.email, parsed.data.password, db.staff);
  if (!member) {
    sendError(res, 'Invalid email or password.', 401);
    return;
  }

  const session = createStaffSession(member);
  sendOk(res, session, `Signed in as ${member.name}`);
});

app.post('/api/staff/logout', (req, res) => {
  revokeStaffSession(req.headers.authorization);
  sendOk(res, null, 'Signed out');
});

app.get('/api/staff/me', requireStaff, (req: AuthedRequest, res) => {
  sendOk(res, req.staff, 'Authenticated');
});

// Optional owner helper to set credentials for team roles (never plaintext in store)
app.post(
  '/api/staff/set-password',
  requireStaff,
  requirePermission((role) => role === 'owner', 'Only the owner can assign staff passwords.'),
  (req: AuthedRequest, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || password.length < 8) {
      sendError(res, 'Valid staff email and password (8+ characters) are required.', 400);
      return;
    }
    const db = loadDatabase();
    if (!db.staff.some((s) => s.email.toLowerCase() === email)) {
      sendError(res, 'Staff email not found.', 404);
      return;
    }
    setStaffPasswordHash(email, password);
    sendOk(res, { email }, 'Staff password updated securely');
  },
);

// =============================================================================
// PROTECTED STAFF OPERATIONS APIs
// =============================================================================

app.get(
  '/api/staff/orders',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canViewOrders),
  (_req, res) => {
    const db = loadDatabase();
    const enriched = db.orders.map((o) => ({
      ...o,
      table_number: o.table_number ?? db.tables.find((t) => t.table_id === o.table_id)?.table_number ?? o.table_id,
      items: db.order_items.filter((i) => i.order_id === o.order_id),
    }));
    sendOk(res, enriched, 'Orders loaded');
  },
);

app.patch(
  '/api/staff/orders/:orderId',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canUpdateOrders),
  (req: AuthedRequest, res) => {
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, parsed.error.issues[0]?.message || 'Invalid status update.', 400);
      return;
    }

    const db = loadDatabase();
    const order = db.orders.find((o) => o.order_id === req.params.orderId);
    if (!order) {
      sendError(res, 'Order not found.', 404);
      return;
    }

    if (parsed.data.order_status) {
      if (!canTransitionOrderStatus(order.order_status, parsed.data.order_status)) {
        sendError(
          res,
          `Cannot move order from "${order.order_status}" to "${parsed.data.order_status}".`,
          409,
        );
        return;
      }
      order.order_status = parsed.data.order_status;
    }

    if (parsed.data.payment_status) {
      if (!ROLE_PERMISSIONS[req.staff!.role].canMarkPaid) {
        sendError(res, 'Only managers, owners, or service staff can update payment status.', 403);
        return;
      }
      order.payment_status = parsed.data.payment_status;
    }

    saveDatabase(db);
    sendOk(
      res,
      { ...order, items: db.order_items.filter((i) => i.order_id === order.order_id) },
      'Order updated',
    );
  },
);

app.get(
  '/api/staff/requests',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canViewRequests),
  (_req, res) => {
    const db = loadDatabase();
    const enriched = db.service_requests.map((r) => ({
      ...r,
      table_number: r.table_number ?? db.tables.find((t) => t.table_id === r.table_id)?.table_number ?? r.table_id,
    }));
    sendOk(res, enriched, 'Service requests loaded');
  },
);

app.patch(
  '/api/staff/requests/:requestId',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canUpdateRequests),
  (req, res) => {
    const parsed = updateRequestStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, parsed.error.issues[0]?.message || 'Invalid service request update.', 400);
      return;
    }

    const db = loadDatabase();
    const request = db.service_requests.find((r) => r.request_id === req.params.requestId);
    if (!request) {
      sendError(res, 'Service request not found.', 404);
      return;
    }

    if (!canTransitionRequestStatus(request.status, parsed.data.status)) {
      sendError(res, `Cannot move request from "${request.status}" to "${parsed.data.status}".`, 409);
      return;
    }

    request.status = parsed.data.status;
    if (typeof parsed.data.staff_note === 'string') {
      request.staff_note = parsed.data.staff_note.trim();
    }
    saveDatabase(db);
    sendOk(res, request, 'Service request updated');
  },
);

app.get(
  '/api/staff/tables',
  requireStaff,
  (_req, res) => {
    const db = loadDatabase();
    const overview: StaffTableOverview[] = db.tables.map((t) => {
      const derived = deriveTableState(t, db.orders, db.service_requests);
      return {
        table_id: t.table_id,
        table_number: t.table_number,
        unique_token: t.unique_token,
        active: t.active,
        current_session_id: t.current_session_id,
        seats: t.seats ?? 4,
        zone: t.zone ?? 'Main Hall',
        state: derived.state,
        active_order_count: derived.activeOrderCount,
        active_order_total: derived.activeOrderTotal,
        open_request_count: derived.openRequestCount,
        bill_requested: derived.billRequested,
      };
    });
    sendOk(res, overview, 'Tables loaded');
  },
);

app.post(
  '/api/staff/tables/:tableId/reset',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canManageTables),
  (req, res) => {
    const db = loadDatabase();
    const table = db.tables.find((t) => t.table_id === req.params.tableId);
    if (!table) {
      sendError(res, 'Table not found.', 404);
      return;
    }

    const oldSessionId = table.current_session_id;
    table.current_session_id = null;

    // Close out any lingering bill/service requests from the ended session
    if (oldSessionId) {
      for (const r of db.service_requests) {
        if (
          r.table_id === table.table_id &&
          r.session_id === oldSessionId &&
          (r.status === 'new' || r.status === 'acknowledged')
        ) {
          r.status = 'completed';
          r.staff_note = r.staff_note || 'Closed on table reset';
        }
      }
    }

    saveDatabase(db);
    sendOk(res, table, `Table ${table.table_number} session ended and reset to available`);
  },
);

app.post(
  '/api/staff/tables/:tableId/regenerate-token',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canManageQr),
  (req, res) => {
    const db = loadDatabase();
    const table = db.tables.find((t) => t.table_id === req.params.tableId);
    if (!table) {
      sendError(res, 'Table not found.', 404);
      return;
    }

    const newToken = `ph_t${table.table_number}_${generateSecureToken(12)}`;
    table.unique_token = newToken;
    table.current_session_id = null; // Invalidate active session tied to compromised QR
    saveDatabase(db);

    sendOk(res, table, `New QR token generated for Table ${table.table_number}. Previous QR code is now inactive.`);
  },
);

app.get(
  '/api/staff/analytics',
  requireStaff,
  requirePermission((r) => ROLE_PERMISSIONS[r].canViewAnalytics),
  (_req, res) => {
    const db = loadDatabase();
    const summary = computeAnalytics(db.orders, db.order_items, db.service_requests);
    sendOk(res, summary, 'Analytics computed');
  },
);

// Toggle menu availability quickly from Staff dashboard if needed
app.patch(
  '/api/staff/menu/:productId/availability',
  requireStaff,
  requirePermission((r) => r === 'owner' || r === 'manager'),
  (req, res) => {
    const available = Boolean(req.body?.available);
    const db = loadDatabase();
    const item = db.menu.find((m) => m.product_id === req.params.productId);
    if (!item) {
      sendError(res, 'Menu item not found.', 404);
      return;
    }
    item.available = available;
    saveDatabase(db);
    sendOk(res, item, `${item.name} marked ${available ? 'available' : 'sold out'}`);
  },
);

// =============================================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVING
// =============================================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));
  const forceDev = process.argv.includes('--dev') || process.env.npm_lifecycle_event === 'dev';

  if (forceDev || !isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Patan Hearth server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
