import type { ProductAPI } from "@/features/products/api/products";

/** Mirrors apps.cart.api.serializers.CartItemSerializer. */
export interface CartItem {
  id: number;
  product: number;
  product_name: string;
  product_slug: string;
  unit_price: string;
  stock: number;
  thumbnail_url: string | null;
  quantity: number;
  subtotal: string;
}

export interface Cart {
  id: number;
  items: CartItem[];
  item_count: number;
  total_price: string;
}

export interface Wishlist {
  id: number;
  items: { id: number; product: ProductAPI; added_at: string }[];
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "shipped"
  | "completed"
  | "cancelled"
  | "partially_refunded"
  | "refunded";

/** Mirrors apps.orders.api.serializers.OrderSerializer. */
export interface Order {
  id: number;
  user: number;
  status: OrderStatus;
  total_price: string;
  created_at: string;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  payment_method: "cod" | "khalti" | "esewa";
  note: string;
  items: { id: number; product: number; product_name: string; quantity: number; price: string }[];
}

export const PAYMENT_LABELS: Record<Order["payment_method"], string> = {
  cod: "Cash on Delivery",
  khalti: "Khalti",
  esewa: "eSewa",
};

export const formatNRs = (value: number | string) =>
  `NRs. ${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
