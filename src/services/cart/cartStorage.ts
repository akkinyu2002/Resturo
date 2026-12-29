import type { CartSelection } from '../../types/domain';

const KEY_PREFIX = 'patan_hearth_cart_';

export function loadStoredCart(tableId: string): CartSelection[] {
  if (!tableId) return [];
  try {
    const raw = window.localStorage.getItem(`${KEY_PREFIX}${tableId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartSelection[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredCart(tableId: string, items: CartSelection[]): void {
  if (!tableId) return;
  try {
    window.localStorage.setItem(`${KEY_PREFIX}${tableId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearStoredCart(tableId: string): void {
  if (!tableId) return;
  try {
    window.localStorage.removeItem(`${KEY_PREFIX}${tableId}`);
  } catch {
    // Ignore
  }
}
