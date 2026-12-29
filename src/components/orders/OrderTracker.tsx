import { Check, Clock, ReceiptText, RefreshCw } from 'lucide-react';
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS } from '../../constants/domain';
import type { OrderRecord } from '../../types/domain';
import { formatNpr } from '../../utils/pricing';
import { formatElapsedMinutes } from '../../utils/workflow';
import { OrderStatusBadge } from '../common/OrderStatusBadge';

interface OrderTrackerProps {
  orders: OrderRecord[];
  currency: string;
  onRefresh: () => void;
  refreshing: boolean;
}

export function OrderTracker({ orders, currency, onRefresh, refreshing }: OrderTrackerProps) {
  return (
    <section aria-labelledby="orders-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="orders-heading" className="font-display text-2xl font-semibold text-[#1F1F1D]">
            Order tracking
          </h2>
          <p className="mt-0.5 text-sm text-[#5E5B55]">
            Updates automatically while this tab stays open.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-[#E4DFD5] bg-white px-6 py-12 text-center">
          <ReceiptText className="mx-auto h-9 w-9 stroke-[1.3] text-[#8E897F]" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-medium text-[#1F1F1D]">No orders placed yet</p>
          <p className="mt-1 text-sm text-[#5E5B55]">
            Once you submit an order from the menu, live kitchen progress appears here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currentIdx = ORDER_STATUS_FLOW.indexOf(order.order_status);
            const isCancelled = order.order_status === 'cancelled';

            return (
              <article
                key={order.order_id}
                className="overflow-hidden rounded-xl border border-[#E4DFD5] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F0ECE4] pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#1F1F1D]">
                        {order.order_id}
                      </span>
                      <OrderStatusBadge status={order.order_status} />
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5E5B55]">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{formatElapsedMinutes(order.order_timestamp)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Payment: {order.payment_status === 'paid' ? 'Paid' : 'Pay at counter'}
                      </span>
                    </p>
                  </div>
                  <p className="font-mono text-base font-semibold tabular-nums text-[#1F1F1D]">
                    {formatNpr(order.total, currency)}
                  </p>
                </div>

                {!isCancelled ? (
                  <ol className="mt-4 grid grid-cols-5 gap-1.5" aria-label="Order progress">
                    {ORDER_STATUS_FLOW.map((step, idx) => {
                      const done = idx < currentIdx || order.order_status === 'served';
                      const active = idx === currentIdx && order.order_status !== 'served';
                      return (
                        <li key={step} className="flex flex-col items-center text-center">
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-medium ${
                              done
                                ? 'border-[#2F4F3E] bg-[#2F4F3E] text-white'
                                : active
                                  ? 'border-[#2F4F3E] bg-[#2F4F3E]/10 text-[#2F4F3E]'
                                  : 'border-[#E4DFD5] bg-[#FAF8F5] text-[#8E897F]'
                            }`}
                          >
                            {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                          </div>
                          <span
                            className={`mt-1.5 text-[11px] leading-tight ${
                              active || done ? 'font-medium text-[#1F1F1D]' : 'text-[#8E897F]'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[step]}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="mt-3 text-xs text-[#B91C1C]">
                    This order was cancelled. Ask our team if you need assistance.
                  </p>
                )}

                {order.items && order.items.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-[#F0ECE4] pt-3.5 text-sm">
                    {order.items.map((item) => (
                      <li key={item.item_id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-xs text-[#5E5B55] tabular-nums">{item.quantity}×</span>{' '}
                          <span className="text-[#1F1F1D]">{item.product_name}</span>
                          {item.customization && (
                            <p className="text-xs text-[#5E5B55]">{item.customization}</p>
                          )}
                          {item.special_instruction && (
                            <p className="text-xs italic text-[#5E5B55]">Note: {item.special_instruction}</p>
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
                    Table note: {order.customer_note}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
