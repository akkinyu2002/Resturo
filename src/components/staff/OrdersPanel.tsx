import { useState } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
  ROLE_PERMISSIONS,
} from '../../constants/domain';
import { restaurantApi } from '../../services/api/client';
import type { OrderRecord, OrderStatus, StaffRole } from '../../types/domain';
import { formatNpr } from '../../utils/pricing';
import { formatElapsedMinutes } from '../../utils/workflow';
import { OrderStatusBadge } from '../common/OrderStatusBadge';

const FILTERS: Array<'all' | OrderStatus> = [
  'all',
  'pending',
  'accepted',
  'preparing',
  'ready',
  'served',
  'cancelled',
];

interface OrdersPanelProps {
  orders: OrderRecord[];
  token: string;
  role: StaffRole;
  currency: string;
  onRefresh: () => Promise<void>;
}

export function OrdersPanel({ orders, token, role, currency, onRefresh }: OrdersPanelProps) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const perms = ROLE_PERMISSIONS[role];

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.order_status === filter);

  const countFor = (f: 'all' | OrderStatus) =>
    f === 'all' ? orders.length : orders.filter((o) => o.order_status === f).length;

  const updateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyId(orderId);
    try {
      await restaurantApi.updateOrder(token, orderId, { order_status: nextStatus });
      toast.success(`${orderId} moved to ${ORDER_STATUS_LABELS[nextStatus]}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setBusyId(null);
    }
  };

  const markPaid = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await restaurantApi.updateOrder(token, orderId, { payment_status: 'paid' });
      toast.success(`${orderId} marked paid`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update payment.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-[#F2EFE9] p-1.5">
        {FILTERS.map((f) => {
          const active = filter === f;
          const label = f === 'all' ? 'All orders' : ORDER_STATUS_LABELS[f];
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-white text-[#1F1F1D] shadow-xs'
                  : 'text-[#5E5B55] hover:text-[#1F1F1D]'
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[11px] tabular-nums opacity-75">{countFor(f)}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E4DFD5] bg-white px-6 py-12 text-center">
          <p className="font-display text-lg font-medium text-[#1F1F1D]">No orders in this filter</p>
          <p className="mt-1 text-sm text-[#5E5B55]">
            Incoming orders placed from table QR codes will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filtered.map((order) => {
            const isNew = order.order_status === 'pending';
            const transitions = ALLOWED_ORDER_TRANSITIONS[order.order_status];
            const isBusy = busyId === order.order_id;

            return (
              <article
                key={order.order_id}
                className={`flex flex-col rounded-xl border bg-white p-5 transition-colors ${
                  isNew ? 'border-[#B45309]/50 ring-1 ring-[#B45309]/15' : 'border-[#E4DFD5]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F0ECE4] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-semibold text-[#1F1F1D]">
                        Table {order.table_number ?? order.table_id}
                      </span>
                      <span aria-hidden="true" className="text-[#CBC4B6]">·</span>
                      <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
                        {order.order_id}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5E5B55]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{formatElapsedMinutes(order.order_timestamp)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Payment: {order.payment_status === 'paid' ? 'Paid' : 'Unpaid (Counter)'}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <OrderStatusBadge status={order.order_status} />
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#1F1F1D]">
                      {formatNpr(order.total, currency)}
                    </span>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <ul className="mt-3 flex-1 space-y-2 text-sm">
                    {order.items.map((item) => (
                      <li key={item.item_id} className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#2F4F3E]">
                            {item.quantity}×
                          </span>{' '}
                          <span className="font-medium text-[#1F1F1D]">{item.product_name}</span>
                          {item.customization && (
                            <p className="text-xs text-[#5E5B55]">{item.customization}</p>
                          )}
                          {item.special_instruction && (
                            <p className="text-xs italic text-[#B45309]">Note: {item.special_instruction}</p>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[#5E5B55]">
                          {formatNpr(item.line_total, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {order.customer_note && (
                  <p className="mt-3 rounded-lg bg-[#FAF8F5] px-3 py-2 text-xs text-[#5E5B55]">
                    Customer note: {order.customer_note}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0ECE4] pt-3">
                  {perms.canUpdateOrders &&
                    transitions.map((next) => (
                      <button
                        key={next}
                        type="button"
                        disabled={isBusy}
                        onClick={() => void updateOrderStatus(order.order_id, next)}
                        className={`inline-flex min-h-[36px] items-center whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors disabled:opacity-50 ${
                          next === 'cancelled'
                            ? 'border border-[#E4DFD5] bg-white text-[#5E5B55] hover:border-[#B91C1C] hover:text-[#B91C1C]'
                            : 'bg-[#2F4F3E] text-white hover:bg-[#233C2E]'
                        }`}
                      >
                        Mark {ORDER_STATUS_LABELS[next]}
                      </button>
                    ))}

                  {perms.canMarkPaid && order.payment_status !== 'paid' && order.order_status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void markPaid(order.order_id)}
                      className="ml-auto inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-lg border border-[#2F4F3E]/40 bg-white px-3 text-xs font-medium text-[#2F4F3E] hover:bg-[#2F4F3E]/5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark paid
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
