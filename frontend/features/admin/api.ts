import { api } from "@/lib/api/client";
import type { Order, OrderStatus } from "@/features/cart/types";

/** Mirrors OrderViewSet.stats in apps/orders/api/views.py. */
export interface ShopStats {
  orders: number;
  revenue: string | number;
  pending: number;
  by_status: Partial<Record<OrderStatus, number>>;
  products: number;
  low_stock: number;
  customers: number;
}

export const fetchStats = () => api<ShopStats>("orders/stats/");

/** Staff receive every order from GET /orders/. */
export async function fetchAllOrders(): Promise<Order[]> {
  const data = await api<Order[] | { results: Order[] }>("orders/?limit=100");
  return Array.isArray(data) ? data : data.results;
}

export const setOrderStatus = (id: number, status: OrderStatus) =>
  api<Order>(`orders/${id}/set-status/`, { method: "POST", json: { status } });
