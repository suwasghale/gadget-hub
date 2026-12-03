"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import type { Cart, Wishlist } from "./types";

interface CartContextValue {
  cart: Cart | null;
  /** Product ids in the wishlist, for the heart buttons. */
  wishlistIds: Set<number>;
  loading: boolean;
  refresh: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  setQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Keeps the signed-in user's cart and wishlist in one place so the header
 * badge, product cards and the cart page always show the same numbers.
 * Every change goes to Django first; the provider then stores the cart the
 * API sends back, so totals are always calculated by the server.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setCart(null);
      setWishlistIds(new Set());
      return;
    }
    setLoading(true);
    try {
      const [cartData, wishlist] = await Promise.all([
        api<Cart>("carts/mine/"),
        api<Wishlist>("wishlists/mine/"),
      ]);
      setCart(cartData);
      setWishlistIds(new Set(wishlist.items.map((item) => item.product.id)));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh().catch(() => setCart(null));
  }, [refresh]);

  const addToCart = useCallback(async (productId: number, quantity = 1) => {
    setCart(await api<Cart>("carts/add/", { method: "POST", json: { product_id: productId, quantity } }));
  }, []);

  const setQuantity = useCallback(async (productId: number, quantity: number) => {
    setCart(
      await api<Cart>("carts/update-item/", { method: "POST", json: { product_id: productId, quantity } }),
    );
  }, []);

  const removeFromCart = useCallback(async (productId: number) => {
    setCart(await api<Cart>("carts/remove/", { method: "POST", json: { product_id: productId } }));
  }, []);

  const toggleWishlist = useCallback(async (productId: number) => {
    const data = await api<{ saved: boolean; product_ids: number[] }>("wishlists/toggle/", {
      method: "POST",
      json: { product_id: productId },
    });
    setWishlistIds(new Set(data.product_ids));
    return data.saved;
  }, []);

  const value = useMemo(
    () => ({ cart, wishlistIds, loading, refresh, addToCart, setQuantity, removeFromCart, toggleWishlist }),
    [cart, wishlistIds, loading, refresh, addToCart, setQuantity, removeFromCart, toggleWishlist],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>.");
  return context;
}
