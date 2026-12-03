"use client";

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api/client";
import { fetchAllOrders, setOrderStatus } from "@/features/admin/api";
import OrderStatusBadge from "@/features/cart/components/OrderStatusBadge";
import { PAYMENT_LABELS, formatNRs, type Order, type OrderStatus } from "@/features/cart/types";

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "completed", "cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [message, setMessage] = useState("");

  const load = useCallback(() => fetchAllOrders().then(setOrders), []);

  useEffect(() => {
    load().catch(() => setMessage("Could not load orders."));
  }, [load]);

  const change = async (order: Order, status: OrderStatus) => {
    if (status === order.status) return;
    if (status === "cancelled" && !window.confirm(`Cancel order #${order.id}? Its items go back into stock.`)) return;
    setMessage("");
    try {
      await setOrderStatus(order.id, status);
      await load();
      setMessage(`Order #${order.id} is now ${status}.`);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Could not change the status.");
    }
  };

  const shown = (orders ?? []).filter((o) => filter === "all" || o.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Orders</h1>
        <label className="flex items-center gap-2 text-sm">
          Show
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as OrderStatus | "all")}
            className="rounded-lg border border-gray-300 px-3 py-1.5"
          >
            <option value="all">All orders</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {message && <p role="status" className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-800">{message}</p>}

      <div className="overflow-x-auto rounded-xl bg-white shadow">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4">Customer</th>
              <th className="px-4">Items</th>
              <th className="px-4">Payment</th>
              <th className="px-4 text-right">Total</th>
              <th className="px-4">Status</th>
              <th className="px-4">Change to</th>
            </tr>
          </thead>
          <tbody>
            {orders === null && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-500">Loading…</td>
              </tr>
            )}
            {orders !== null && shown.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-500">No orders.</td>
              </tr>
            )}
            {shown.map((o) => (
              <tr key={o.id} className="border-b align-top last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">#{o.id}</p>
                  <p className="text-xs text-gray-500">{new Date(o.created_at).toLocaleString("en-GB")}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{o.shipping_name}</p>
                  <p className="text-xs text-gray-500">
                    {o.shipping_phone} · {o.shipping_city}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {o.items.map((i) => (
                    <p key={i.id} className="text-xs">
                      {i.quantity} × {i.product_name}
                    </p>
                  ))}
                </td>
                <td className="px-4 py-3">{PAYMENT_LABELS[o.payment_method]}</td>
                <td className="px-4 py-3 text-right font-medium">{formatNRs(o.total_price)}</td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Change status of order ${o.id}`}
                    value={o.status}
                    disabled={o.status === "cancelled"}
                    onChange={(e) => change(o, e.target.value as OrderStatus)}
                    className="rounded-lg border border-gray-300 px-2 py-1 disabled:opacity-50"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
