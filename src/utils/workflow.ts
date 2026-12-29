import { ALLOWED_ORDER_TRANSITIONS } from '../constants/domain.ts';
import type {
  OrderRecord,
  OrderStatus,
  ServiceRequestRecord,
  ServiceRequestStatus,
  TableDerivedState,
  TableRecord,
} from '../types/domain.ts';

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  const allowed = ALLOWED_ORDER_TRANSITIONS[from] ?? [];
  return allowed.includes(to);
}

export function canCustomerCancelRequest(status: ServiceRequestStatus): boolean {
  return status === 'new';
}

export function canTransitionRequestStatus(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  if (from === to) return true;
  if (from === 'completed' || from === 'cancelled') return false;
  if (from === 'new') return to === 'acknowledged' || to === 'completed' || to === 'cancelled';
  if (from === 'acknowledged') return to === 'completed' || to === 'cancelled';
  return false;
}

/**
 * Derives table state without falsely assuming a served order frees the table.
 * A table only returns to 'available' when staff explicitly end the session (current_session_id = null).
 */
export function deriveTableState(
  table: TableRecord,
  orders: OrderRecord[],
  requests: ServiceRequestRecord[],
): {
  state: TableDerivedState;
  activeOrderCount: number;
  activeOrderTotal: number;
  openRequestCount: number;
  billRequested: boolean;
} {
  if (!table.current_session_id) {
    return {
      state: 'available',
      activeOrderCount: 0,
      activeOrderTotal: 0,
      openRequestCount: 0,
      billRequested: false,
    };
  }

  const sessionOrders = orders.filter(
    (o) => o.table_id === table.table_id && o.session_id === table.current_session_id,
  );
  const activeOrders = sessionOrders.filter(
    (o) => o.order_status !== 'served' && o.order_status !== 'cancelled',
  );
  const nonCancelledOrders = sessionOrders.filter((o) => o.order_status !== 'cancelled');
  const openRequests = requests.filter(
    (r) =>
      r.table_id === table.table_id &&
      r.session_id === table.current_session_id &&
      (r.status === 'new' || r.status === 'acknowledged'),
  );
  const billRequested = openRequests.some((r) => r.request_type === 'bill');
  const needsAssistance = openRequests.some((r) => r.request_type !== 'bill');

  let state: TableDerivedState = 'occupied';
  if (billRequested) {
    state = 'bill_requested';
  } else if (needsAssistance) {
    state = 'needs_assistance';
  } else if (activeOrders.length > 0) {
    state = 'active_order';
  }

  const activeOrderTotal = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0);

  return {
    state,
    activeOrderCount: activeOrders.length,
    activeOrderTotal,
    openRequestCount: openRequests.length,
    billRequested,
  };
}

export function isSafeUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatElapsedMinutes(isoTimestamp: string, nowMs = Date.now()): string {
  const createdMs = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(createdMs)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - createdMs) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `${hours}h ${mins}m ago`;
}

export function generateOrderId(existingOrderIds: string[], date = new Date()): string {
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const prefix = `ORD-${yyyy}${mm}${dd}-`;
  let maxSeq = 0;
  for (const id of existingOrderIds) {
    if (id.startsWith(prefix)) {
      const seq = Number.parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}
