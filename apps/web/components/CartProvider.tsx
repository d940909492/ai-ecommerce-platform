"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  addToCart,
  CartError,
  fetchCart,
  removeCartItem,
  updateCartItem,
  type Cart,
} from "../lib/cart";
import { useAuth } from "./AuthProvider";

type CartContextValue = {
  cart: Cart | null;
  count: number;
  loading: boolean;
  add: (variantId: number, quantity?: number) => Promise<void>;
  setQuantity: (itemId: number, quantity: number) => Promise<void>;
  remove: (itemId: number) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState<{ userId: number; cart: Cart | null } | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    const userId = user.id;
    fetchCart()
      .then((cart) => {
        if (!cancelled) setState({ userId, cart });
      })
      .catch(() => {
        if (!cancelled) setState({ userId, cart: null });
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const cart = user && state?.userId === user.id ? state.cart : null;
  const loading = authLoading || (!!user && state?.userId !== user.id);

  const apply = useCallback(
    (next: Cart) => {
      if (user) setState({ userId: user.id, cart: next });
    },
    [user],
  );

  const add = useCallback(
    async (variantId: number, quantity = 1) => {
      if (!user) throw new CartError("Please log in first", 401);
      apply(await addToCart(variantId, quantity));
    },
    [user, apply],
  );

  const setQuantity = useCallback(
    async (itemId: number, quantity: number) => {
      apply(await updateCartItem(itemId, quantity));
    },
    [apply],
  );

  const remove = useCallback(
    async (itemId: number) => {
      apply(await removeCartItem(itemId));
    },
    [apply],
  );

  return (
    <CartContext.Provider
      value={{ cart, count: cart?.item_count ?? 0, loading, add, setQuantity, remove }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}