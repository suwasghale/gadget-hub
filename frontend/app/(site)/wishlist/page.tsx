"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";

import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import { useCart } from "@/features/cart/CartProvider";
import type { Wishlist } from "@/features/cart/types";
import SignInPrompt from "@/features/cart/components/SignInPrompt";
import ProductGrid from "@/features/products/components/ProductGrid";
import { mapProduct } from "@/features/products/api/products";

export default function WishlistPage() {
  const { user, loading } = useAuth();
  const { wishlistIds } = useCart();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);

  // Reload whenever a heart is toggled, so removed products disappear.
  useEffect(() => {
    if (user) api<Wishlist>("wishlists/mine/").then(setWishlist).catch(() => setWishlist(null));
  }, [user, wishlistIds]);

  if (loading) return <div className="p-10 text-center text-gray-500">Loading…</div>;
  if (!user) {
    return (
      <div className="bg-gray-50 px-4 py-16">
        <SignInPrompt title="My wishlist" text="Sign in to save products you like." />
      </div>
    );
  }

  const products = (wishlist?.items ?? []).map((item) => mapProduct(item.product));

  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">My Wishlist</h1>
        {wishlist && products.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow">
            <Heart className="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <p className="mb-6 text-gray-600">No saved products yet. Tap the heart on any product to save it here.</p>
            <Link href="/products" className="rounded-lg bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700">
              Browse products
            </Link>
          </div>
        ) : (
          <ProductGrid products={products} />
        )}
      </div>
    </div>
  );
}
