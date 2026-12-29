import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Minus, Plus, Trash2, X, ShoppingBag, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { PAYMENT_METHOD_META } from '../../constants/domain';
import { useCart } from '../../context/CartContext';
import { restaurantApi } from '../../services/api/client';
import type { MenuItemRecord, OrderRecord, PaymentMethod, RestaurantSettings } from '../../types/domain';
import {
  calculateOrderTotals,
  calculateSelectionUnitPrice,
  findUnavailableCartItems,
  formatCustomizationSummary,
  formatNpr,
} from '../../utils/pricing';
import { checkoutFormSchema } from '../../utils/validation';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  restaurant: RestaurantSettings;
  tableToken: string;
  tableNumber: string;
  sessionId: string;
  menu: MenuItemRecord[];
  onOrderPlaced: (order: OrderRecord) => void;
}

interface CheckoutFields {
  payment_method: PaymentMethod;
  customer_note?: string;
}

export function CartDrawer({
  open,
  onClose,
  restaurant,
  tableToken,
  tableNumber,
  sessionId,
  menu,
  onOrderPlaced,
}: CartDrawerProps) {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(
    () => `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`,
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CheckoutFields>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      payment_method: 'pay_at_counter',
      customer_note: '',
    },
  });

  if (!open) return null;

  const selectedMethod = watch('payment_method');
  const totals = calculateOrderTotals(
    subtotal,
    restaurant.tax_percentage,
    restaurant.service_charge_percentage,
  );
  const unavailableItems = findUnavailableCartItems(items, menu);
  const unavailableIds = new Set(unavailableItems.map((u) => u.product_id));

  const onSubmit = async (values: CheckoutFields) => {
    setSubmitError(null);
    if (items.length === 0) {
      setSubmitError('Add at least one item before placing an order.');
      return;
    }
    if (unavailableItems.length > 0) {
      setSubmitError(`Remove unavailable item "${unavailableItems[0].name}" before continuing.`);
      return;
    }
    if (values.payment_method !== 'pay_at_counter') {
      setSubmitError('Digital wallet payments require merchant verification credentials. Please select Pay at Counter.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await restaurantApi.createOrder({
        table_token: tableToken,
        session_id: sessionId,
        idempotency_key: idempotencyKey,
        payment_method: values.payment_method,
        customer_note: values.customer_note?.trim() || '',
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          selected_size_id: item.selected_size?.id,
          selected_addon_ids: item.selected_addons.map((a) => a.id),
          spice_preference: item.spice_preference,
          special_instruction: item.special_instruction,
        })),
      });

      toast.success(`Order ${order.order_id} sent to the kitchen`);
      clearCart();
      reset({ payment_method: 'pay_at_counter', customer_note: '' });
      setIdempotencyKey(`idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);
      onOrderPlaced(order);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit your order right now.';
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1F1D]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Your order cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E4DFD5] bg-[#FAF8F5] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E4DFD5] bg-white px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1F1F1D]">Your order</h2>
            <p className="text-xs text-[#5E5B55]">Table {tableNumber} · Prices verified on submit</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4DFD5] text-[#1F1F1D] hover:bg-[#F2EFE9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <ShoppingBag className="h-10 w-10 stroke-[1.3] text-[#8E897F]" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-medium text-[#1F1F1D]">
                  Your basket is empty
                </p>
                <p className="mt-1 max-w-[240px] text-sm text-[#5E5B55]">
                  Select dishes or drinks from the menu to send directly to Table {tableNumber}.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {unavailableItems.length > 0 && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 p-3 text-xs text-[#B91C1C]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Some items are currently sold out ({unavailableItems.map((i) => i.name).join(', ')}).
                      Remove them to proceed.
                    </span>
                  </div>
                )}

                <ul className="divide-y divide-[#E4DFD5] rounded-xl border border-[#E4DFD5] bg-white">
                  {items.map((item) => {
                    const unit = calculateSelectionUnitPrice(item);
                    const line = unit * item.quantity;
                    const isSoldOut = unavailableIds.has(item.product_id);
                    const custom = formatCustomizationSummary(
                      item.selected_size?.label,
                      item.selected_addons.map((a) => a.label),
                      item.spice_preference,
                    );
                    return (
                      <li key={item.cart_key} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#1F1F1D]">{item.name}</p>
                            {custom && (
                              <p className="mt-0.5 text-xs text-[#5E5B55]">{custom}</p>
                            )}
                            {item.special_instruction && (
                              <p className="mt-1 text-xs italic text-[#5E5B55]">
                                Note: {item.special_instruction}
                              </p>
                            )}
                            {isSoldOut && (
                              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                                Currently sold out — remove to order
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-[#1F1F1D]">
                            {formatNpr(line, restaurant.currency)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#E4DFD5] bg-[#FAF8F5]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_key, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-[#1F1F1D] hover:bg-[#EFECE4]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[1.75rem] text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_key, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center text-[#1F1F1D] hover:bg-[#EFECE4]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.cart_key)}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex items-center gap-1 text-xs text-[#5E5B55] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div>
                  <label htmlFor="order-note" className="block text-xs font-semibold text-[#1F1F1D]">
                    Kitchen note for Table {tableNumber} (optional)
                  </label>
                  <textarea
                    id="order-note"
                    rows={2}
                    placeholder="Serve starters first, less ice, etc."
                    {...register('customer_note')}
                    className="mt-1.5 w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-2 text-sm text-[#1F1F1D] placeholder:text-[#8E897F] focus:border-[#2F4F3E] focus:outline-none"
                  />
                  {errors.customer_note && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.customer_note.message}</p>
                  )}
                </div>

                <fieldset>
                  <legend className="text-xs font-semibold text-[#1F1F1D]">Payment method</legend>
                  <div className="mt-2 space-y-2">
                    {(['pay_at_counter', 'esewa', 'khalti'] as PaymentMethod[]).map((method) => {
                      const meta = PAYMENT_METHOD_META[method];
                      const active = selectedMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          disabled={!meta.active}
                          onClick={() => setValue('payment_method', method)}
                          className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                            !meta.active
                              ? 'cursor-not-allowed border-[#E4DFD5] bg-[#F2EFE9]/70 opacity-70'
                              : active
                                ? 'border-[#2F4F3E] bg-[#2F4F3E]/5'
                                : 'border-[#E4DFD5] bg-white hover:border-[#CBC4B6]'
                          }`}
                        >
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-medium text-[#1F1F1D]">
                              {!meta.active && <Lock className="h-3.5 w-3.5 text-[#5E5B55]" aria-hidden="true" />}
                              {meta.label}
                            </p>
                            <p className="mt-0.5 text-xs text-[#5E5B55]">{meta.description}</p>
                          </div>
                          {meta.active && (
                            <span
                              className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${
                                active ? 'border-[#2F4F3E] bg-[#2F4F3E]' : 'border-[#CBC4B6]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <dl className="space-y-2 rounded-xl border border-[#E4DFD5] bg-white p-4 text-sm">
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>Subtotal</dt>
                    <dd className="font-mono tabular-nums">{formatNpr(totals.subtotal, restaurant.currency)}</dd>
                  </div>
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>Service charge ({restaurant.service_charge_percentage}%)</dt>
                    <dd className="font-mono tabular-nums">{formatNpr(totals.service_charge, restaurant.currency)}</dd>
                  </div>
                  <div className="flex justify-between text-[#5E5B55]">
                    <dt>VAT ({restaurant.tax_percentage}%)</dt>
                    <dd className="font-mono tabular-nums">{formatNpr(totals.tax, restaurant.currency)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E4DFD5] pt-2.5 font-semibold text-[#1F1F1D]">
                    <dt>Estimated total</dt>
                    <dd className="font-mono tabular-nums">{formatNpr(totals.total, restaurant.currency)}</dd>
                  </div>
                </dl>

                {submitError && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-3 text-xs text-[#B91C1C]" role="alert">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {items.length > 0 && (
            <div className="border-t border-[#E4DFD5] bg-white p-4">
              <button
                type="submit"
                disabled={submitting || unavailableItems.length > 0}
                className="flex min-h-[46px] w-full items-center justify-between rounded-lg bg-[#2F4F3E] px-5 text-sm font-medium text-white transition-colors hover:bg-[#233C2E] disabled:cursor-not-allowed disabled:bg-[#8E897F]"
              >
                <span>{submitting ? 'Placing order…' : `Place order · Table ${tableNumber}`}</span>
                <span className="font-mono tabular-nums">{formatNpr(totals.total, restaurant.currency)}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
