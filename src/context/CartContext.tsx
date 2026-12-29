import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { CartSelection, CustomizationOption, MenuItemRecord, SpiceLevel } from '../types/domain';
import { buildCartKey, calculateCartSubtotal } from '../utils/pricing';
import { clearStoredCart, loadStoredCart, saveStoredCart } from '../services/cart/cartStorage';

interface AddToCartInput {
  item: MenuItemRecord;
  quantity: number;
  selectedSize?: CustomizationOption;
  selectedAddons: CustomizationOption[];
  spicePreference?: SpiceLevel;
  specialInstruction: string;
}

interface CartContextValue {
  tableId: string;
  setActiveTableId: (tableId: string) => void;
  items: CartSelection[];
  itemCount: number;
  subtotal: number;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  updateInstruction: (cartKey: string, instruction: string) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [tableId, setTableId] = useState<string>('');
  const [items, setItems] = useState<CartSelection[]>([]);

  const setActiveTableId = useCallback((nextId: string) => {
    setTableId((prev) => {
      if (prev === nextId) return prev;
      setItems(nextId ? loadStoredCart(nextId) : []);
      return nextId;
    });
  }, []);

  useEffect(() => {
    if (tableId) saveStoredCart(tableId, items);
  }, [tableId, items]);

  const addItem = useCallback((input: AddToCartInput) => {
    if (!input.item.available) return;
    const key = buildCartKey(
      input.item.product_id,
      input.selectedSize?.id,
      input.selectedAddons.map((a) => a.id),
      input.spicePreference,
      input.specialInstruction,
    );
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.cart_key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(30, next[idx].quantity + input.quantity) };
        return next;
      }
      return [
        ...prev,
        {
          cart_key: key,
          product_id: input.item.product_id,
          name: input.item.name,
          unit_base_price: input.item.price,
          selected_size: input.selectedSize,
          selected_addons: input.selectedAddons,
          spice_preference: input.spicePreference,
          quantity: Math.max(1, Math.min(30, input.quantity)),
          special_instruction: input.specialInstruction.trim(),
          image_url: input.item.image_url,
          category: input.item.category,
          dietary_type: input.item.dietary_type,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((cartKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cart_key === cartKey
            ? { ...item, quantity: Math.min(30, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const updateInstruction = useCallback((cartKey: string, instruction: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.cart_key === cartKey ? { ...item, special_instruction: instruction } : item,
      ),
    );
  }, []);

  const removeItem = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((item) => item.cart_key !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    if (tableId) clearStoredCart(tableId);
  }, [tableId]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );
  const subtotal = useMemo(() => calculateCartSubtotal(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      tableId,
      setActiveTableId,
      items,
      itemCount,
      subtotal,
      addItem,
      updateQuantity,
      updateInstruction,
      removeItem,
      clearCart,
    }),
    [tableId, setActiveTableId, items, itemCount, subtotal, addItem, updateQuantity, updateInstruction, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
