import type { CartSelection, MenuItemRecord } from '../types/domain.ts';

export function formatNpr(amount: number, currency = 'NPR'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0;
  const formatted = new Intl.NumberFormat('en-NP', {
    minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${currency} ${formatted}`;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface OrderTotals {
  subtotal: number;
  service_charge: number;
  tax: number;
  total: number;
}

/**
 * Computes authoritative order totals:
 * - service_charge = subtotal * (serviceChargePct / 100)
 * - tax = (subtotal + service_charge) * (taxPct / 100)  [standard Nepali VAT treatment]
 * - total = subtotal + service_charge + tax
 */
export function calculateOrderTotals(
  subtotal: number,
  taxPercentage: number,
  serviceChargePercentage: number,
): OrderTotals {
  const safeSubtotal = Math.max(0, roundMoney(subtotal));
  const safeServicePct = Math.max(0, serviceChargePercentage);
  const safeTaxPct = Math.max(0, taxPercentage);

  const service_charge = roundMoney((safeSubtotal * safeServicePct) / 100);
  const taxableBase = safeSubtotal + service_charge;
  const tax = roundMoney((taxableBase * safeTaxPct) / 100);
  const total = roundMoney(safeSubtotal + service_charge + tax);

  return {
    subtotal: safeSubtotal,
    service_charge,
    tax,
    total,
  };
}

export function calculateSelectionUnitPrice(item: CartSelection): number {
  const sizeDelta = item.selected_size?.price_delta ?? 0;
  const addonsDelta = item.selected_addons.reduce((sum, addon) => sum + addon.price_delta, 0);
  return roundMoney(item.unit_base_price + sizeDelta + addonsDelta);
}

export function calculateCartSubtotal(items: CartSelection[]): number {
  return roundMoney(
    items.reduce((sum, item) => sum + calculateSelectionUnitPrice(item) * item.quantity, 0),
  );
}

export function formatCustomizationSummary(
  sizeLabel?: string,
  addonLabels: string[] = [],
  spicePreference?: string,
): string {
  const parts: string[] = [];
  if (sizeLabel) parts.push(sizeLabel);
  if (spicePreference && spicePreference !== 'none') parts.push(`Spice: ${spicePreference}`);
  if (addonLabels.length > 0) parts.push(addonLabels.join(', '));
  return parts.join(' · ');
}

export function buildCartKey(
  productId: string,
  sizeId?: string,
  addonIds: string[] = [],
  spicePreference?: string,
  note?: string,
): string {
  const sortedAddons = [...addonIds].sort().join(',');
  const cleanNote = (note ?? '').trim().toLowerCase();
  return `${productId}|${sizeId ?? 'std'}|${sortedAddons}|${spicePreference ?? 'none'}|${cleanNote}`;
}

export function findUnavailableCartItems(
  cartItems: CartSelection[],
  menu: MenuItemRecord[],
): CartSelection[] {
  const byId = new Map(menu.map((item) => [item.product_id, item]));
  return cartItems.filter((cartItem) => {
    const record = byId.get(cartItem.product_id);
    return !record || !record.available;
  });
}
