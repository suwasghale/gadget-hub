"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Package } from "lucide-react";

import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import { PAYMENT_LABELS, formatNRs, type Order } from "@/features/cart/types";
import SignInPrompt from "@/features/cart/components/SignInPrompt";
import OrderStatusBadge from "@/features/cart/components/OrderStatusBadge";

function OrdersContent() {
  const { user, loading } = useAuth();
  const placed = useSearchParams().get("placed");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const data = await api<Order[] | { results: Order[] }>("orders/?limit=100");
    setOrders(Array.isArray(data) ? data : data.results);
  }, []);

  useEffect(() => {
    if (user) load().catch(() => setError("Could not load your orders."));
  }, [user, load]);

  const cancel = async (id: number) => {
    if (!window.confirm(`Cancel order #${id}? The items go back into stock.`)) return;
    setError("");
    try {
      await api(`orders/${id}/cancel/`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not cancel the order.");
    }
  };

  if (loading) return <div className="p-10 text-center text-gray-500">Loading…</div>;
  if (!user) {
    return (
      <div className="bg-gray-50 px-4 py-16">
        <SignInPrompt title="My orders" text="Sign in to see the orders you have placed." />
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">My Orders</h1>

        {placed && (
          <div role="status" className="mb-6 flex items-center gap-3 rounded-xl bg-green-50 p-4 text-green-800">
            <CheckCircle2 className="h-6 w-6" />
            <span>
              Thank you! Order <strong>#{placed}</strong> has been placed. We will call you to confirm delivery.
            </span>
          </div>
        )}
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

        {orders === null ? (
          <p className="text-gray-500">Loading orders…</p>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow">
            <Package className="mx-auto mb-4 h-12 w-12 text-gray-400" />
            <p className="mb-6 text-gray-600">You have not placed any orders yet.</p>
            <Link href="/products" className="rounded-lg bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700">
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <li key={order.id} className="rounded-xl bg-white p-5 shadow">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900">Order #{order.id}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                      {PAYMENT_LABELS[order.payment_method]}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
                <ul className="mb-3 space-y-1 text-sm text-gray-700">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>
                        {item.quantity} × {item.product_name}
                      </span>
                      <span>{formatNRs(Number(item.price) * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <p className="text-sm text-gray-500">
                    Deliver to {order.shipping_name}, {order.shipping_address}, {order.shipping_city}
                  </p>
                  <div className="flex items-center gap-4">
                    {order.status === "pending" && (
                      <button onClick={() => cancel(order.id)} className="text-sm font-medium text-red-600 hover:underline">
                        Cancel order
                      </button>
                    )}
                    <p className="font-bold">{formatNRs(order.total_price)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-gray-500">Loading…</div>}>
      <OrdersContent />
    </Suspense>
  );
}
