"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem } from "@/lib/types";
import { trackAddToCart } from "@/lib/analytics";

const STORAGE_KEY = "mj_cart_v1";

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotalCentsZar: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  updateQty: (sku: string, qty: number) => void;
  removeItem: (sku: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore malformed cart state
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const addItem = useCallback((incoming: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.sku === incoming.sku);
      if (existing) {
        const nextQty = Math.min(existing.qty + incoming.qty, incoming.maxStock || 20);
        return prev.map((i) =>
          i.sku === incoming.sku ? { ...i, qty: nextQty } : i
        );
      }
      return [...prev, { ...incoming, qty: Math.min(incoming.qty, incoming.maxStock || 20) }];
    });
    trackAddToCart({
      item_id: incoming.sku,
      item_name: incoming.productTitle,
      item_category: incoming.categorySlug,
      item_variant: incoming.variantLabel,
      price: incoming.priceCentsZar / 100,
      quantity: incoming.qty,
    });
    setIsDrawerOpen(true);
  }, []);

  const updateQty = useCallback((sku: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.sku !== sku));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.sku === sku ? { ...i, qty: Math.min(qty, i.maxStock || 20) } : i
      )
    );
  }, []);

  const removeItem = useCallback((sku: string) => {
    setItems((prev) => prev.filter((i) => i.sku !== sku));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const totalCount = items.reduce((acc, i) => acc + i.qty, 0);
    const subtotalCentsZar = items.reduce(
      (acc, i) => acc + i.priceCentsZar * i.qty,
      0
    );
    return {
      items,
      totalCount,
      subtotalCentsZar,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQty,
      removeItem,
      clearCart,
    };
  }, [items, isDrawerOpen, openDrawer, closeDrawer, addItem, updateQty, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
