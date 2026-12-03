"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Banknote, Clock, Package, ShoppingCart, Users } from "lucide-react";

import { fetchAllOrders, fetchStats, type ShopStats } from "@/features/admin/api";
import OrderStatusBadge from "@/features/cart/components/OrderStatusBadge";
import { formatNRs, type Order } from "@/features/cart/types";

export default function AdminDashboard() {
  const [stats, setStats] = useState<ShopStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchStats(), fetchAllOrders()])
      .then(([s, o]) => {
        setStats(s);
        setOrders(o.slice(0, 5));
      })
      .catch(() => setError("Could not load the dashboard."));
  }, []);

  const cards = stats
    ? [
        { label: "Revenue", value: formatNRs(stats.revenue), icon: Banknote, note: "excluding cancelled orders" },
        { label: "Orders", value: stats.orders, icon: ShoppingCart, note: `${stats.pending} pending` },
        { label: "Products", value: stats.products, icon: Package, note: `${stats.low_stock} with 3 or fewer in stock` },
        { label: "Customers", value: stats.customers, icon: Users, note: "registered accounts" },
      ]
    : [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
      {error && <p className="rounded-lg bg-red-50 px-4 py-2 text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, note }) => (
          <div key={label} className="rounded-xl bg-white p-5 shadow">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">{label}</p>
              <Icon className="h-5 w-5 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
            <p className="mt-1 text-xs text-gray-500">{note}</p>
          </div>
        ))}
      </div>

      {stats && stats.low_stock > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-orange-50 px-4 py-3 text-sm text-orange-800">
          <AlertTriangle className="h-4 w-4" />
          {stats.low_stock} product{stats.low_stock === 1 ? " is" : "s are"} running low on stock.{" "}
          <Link href="/admin/products" className="font-semibold underline">
            Check products
          </Link>
        </p>
      )}

      <section className="rounded-xl bg-white p-5 shadow">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Clock className="h-5 w-5 text-gray-500" /> Latest orders
          </h2>
          <Link href="/admin/orders" className="text-sm font-semibold text-red-600 hover:underline">
            All orders
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-gray-500">No orders yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2">Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className="py-2 font-medium">#{o.id}</td>
                  <td>{o.shipping_name || "—"}</td>
                  <td>{new Date(o.created_at).toLocaleDateString("en-GB")}</td>
                  <td>
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="text-right">{formatNRs(o.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
