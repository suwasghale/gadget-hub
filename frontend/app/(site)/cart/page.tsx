"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import { useCart } from "@/features/cart/CartProvider";
import { formatNRs } from "@/features/cart/types";
import SignInPrompt from "@/features/cart/components/SignInPrompt";
import { PLACEHOLDER_IMAGE } from "@/features/products/api/products";

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, setQuantity, removeFromCart } = useCart();
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const run = async (productId: number, action: () => Promise<void>) => {
    setError("");
    setBusyId(productId);
    try {
      await action();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update your cart.");
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) return <div className="p-10 text-center text-gray-500">Loading…</div>;
  if (!user) {
    return (
      <div className="bg-gray-50 px-4 py-16">
        <SignInPrompt title="Your cart" text="Sign in to add products to your cart and check out." />
      </div>
    );
  }

  const items = cart?.items ?? [];

  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">My Cart</h1>

        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow">
            <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <p className="mb-6 text-gray-600">Your cart is empty.</p>
            <Link href="/products" className="rounded-lg bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <ul className="space-y-4 lg:col-span-2">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail_url || PLACEHOLDER_IMAGE}
                    alt={item.product_name}
                    className="h-20 w-20 flex-shrink-0 rounded-lg bg-gray-50 object-contain p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <Link href={`/products/${item.product_slug}`} className="line-clamp-2 font-medium text-gray-900 hover:text-red-600">
                      {item.product_name}
                    </Link>
                    <p className="mt-1 text-sm text-gray-500">{formatNRs(item.unit_price)} each</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center rounded-lg border border-gray-300">
                        <button
                          aria-label="Decrease quantity"
                          disabled={busyId === item.product}
                          onClick={() => run(item.product, () => setQuantity(item.product, item.quantity - 1))}
                          className="p-1.5 hover:bg-gray-100 disabled:opacity-50"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button
                          aria-label="Increase quantity"
                          disabled={busyId === item.product || item.quantity >= item.stock}
                          onClick={() => run(item.product, () => setQuantity(item.product, item.quantity + 1))}
                          className="p-1.5 hover:bg-gray-100 disabled:opacity-50"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        aria-label={`Remove ${item.product_name}`}
                        onClick={() => run(item.product, () => removeFromCart(item.product))}
                        className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" /> Remove
                      </button>
                    </div>
                  </div>
                  <p className="font-semibold text-gray-900">{formatNRs(item.subtotal)}</p>
                </li>
              ))}
            </ul>

            <aside className="h-fit rounded-xl bg-white p-6 shadow">
              <h2 className="mb-4 text-lg font-semibold">Order summary</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-600">Items</dt>
                  <dd>{cart?.item_count}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-600">Delivery</dt>
                  <dd className="text-green-700">Free</dd>
                </div>
                <div className="flex justify-between border-t pt-3 text-base font-bold">
                  <dt>Total</dt>
                  <dd>{formatNRs(cart?.total_price ?? 0)}</dd>
                </div>
              </dl>
              <Link
                href="/checkout"
                className="mt-6 block rounded-lg bg-red-600 py-2.5 text-center font-semibold text-white hover:bg-red-700"
              >
                Proceed to checkout
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
