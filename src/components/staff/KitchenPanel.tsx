import { useState } from 'react';
import { Clock, ChefHat } from 'lucide-react';
import { toast } from 'sonner';
import { ORDER_STATUS_LABELS } from '../../constants/domain';
import { restaurantApi } from '../../services/api/client';
import type { OrderRecord, OrderStatus } from '../../types/domain';
import { formatElapsedMinutes } from '../../utils/workflow';
import { OrderStatusBadge } from '../common/OrderStatusBadge';

interface KitchenPanelProps {
  orders: OrderRecord[];
  token: string;
  onRefresh: () => Promise<void>;
}

/**
 * Simplified high-contrast Kitchen Display System (KDS) optimized for tablets.
 */
export function KitchenPanel({ orders, token, onRefresh }: KitchenPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeTickets = orders
    .filter((o) => o.order_status === 'pending' || o.order_status === 'accepted' || o.order_status === 'preparing' || o.order_status === 'ready')
    .sort((a, b) => new Date(a.order_timestamp).getTime() - new Date(b.order_timestamp).getTime());

  const advance = async (order: OrderRecord, next: OrderStatus) => {
    setBusyId(order.order_id);
    try {
      await restaurantApi.updateOrder(token, order.order_id, { order_status: next });
      toast.success(`Table ${order.table_number ?? order.table_id}: ${ORDER_STATUS_LABELS[next]}`);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update ticket.');
    } finally {
      setBusyId(null);
    }
  };

  if (activeTickets.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E4DFD5] bg-white px-6 py-20 text-center">
        <ChefHat className="mx-auto h-10 w-10 stroke-[1.4] text-[#8E897F]" aria-hidden="true" />
        <p className="mt-3 font-display text-2xl font-semibold text-[#1F1F1D]">Kitchen queue is clear</p>
        <p className="mt-1 text-sm text-[#5E5B55]">
          New dine-in tickets will appear here oldest-first with large tablet controls.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {activeTickets.map((order) => {
        const isPending = order.order_status === 'pending';
        const isReady = order.order_status === 'ready';
        const ageMin = Math.floor((Date.now() - new Date(order.order_timestamp).getTime()) / 60000);
        const nextAction: { status: OrderStatus; label: string } =
          order.order_status === 'pending'
            ? { status: 'preparing', label: 'Start preparing' }
            : order.order_status === 'accepted'
              ? { status: 'preparing', label: 'Start preparing' }
              : order.order_status === 'preparing'
                ? { status: 'ready', label: 'Mark ready to serve' }
                : { status: 'served', label: 'Mark served' };

        return (
          <article
            key={order.order_id}
            className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white ${
              isPending
                ? 'border-[#B45309]'
                : isReady
                  ? 'border-[#2F4F3E]'
                  : 'border-[#E4DFD5]'
            }`}
          >
            <header className="flex items-center justify-between border-b border-[#E4DFD5] bg-[#FAF8F5] px-5 py-4">
              <div>
                <p className="font-display text-2xl font-bold text-[#1F1F1D]">
                  Table {order.table_number ?? order.table_id}
                </p>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-[#5E5B55]">
                  {order.order_id}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <OrderStatusBadge status={order.order_status} />
                <span
                  className={`flex items-center gap-1 font-mono text-xs font-medium tabular-nums ${
                    ageMin >= 15 ? 'text-[#B91C1C]' : 'text-[#5E5B55]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatElapsedMinutes(order.order_timestamp)}
                </span>
              </div>
            </header>

            <ul className="flex-1 divide-y divide-[#F0ECE4] px-5 py-3">
              {(order.items ?? []).map((item) => (
                <li key={item.item_id} className="py-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xl font-bold tabular-nums text-[#2F4F3E]">
                      {item.quantity}×
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold leading-snug text-[#1F1F1D]">
                        {item.product_name}
                      </p>
                      {item.customization && (
                        <p className="mt-0.5 text-sm text-[#5E5B55]">{item.customization}</p>
                      )}
                      {item.special_instruction && (
                        <p className="mt-1 text-sm font-medium text-[#B45309]">
                          Note: {item.special_instruction}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {order.customer_note && (
              <div className="mx-5 mb-3 rounded-lg bg-[#B45309]/10 px-3.5 py-2.5 text-sm font-medium text-[#78350F]">
                Kitchen note: {order.customer_note}
              </div>
            )}

            <div className="p-4 pt-2">
              <button
                type="button"
                disabled={busyId === order.order_id}
                onClick={() => void advance(order, nextAction.status)}
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#2F4F3E] px-4 text-base font-semibold text-white transition-colors hover:bg-[#233C2E] disabled:opacity-60"
              >
                {busyId === order.order_id ? 'Updating…' : nextAction.label}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
