import type { OrderStatus } from "@/features/cart/types";

const STYLES: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-200 text-gray-700",
  partially_refunded: "bg-orange-100 text-orange-800",
  refunded: "bg-orange-100 text-orange-800",
};

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STYLES[status] ?? ""}`}>
      {status.replace("_", " ")}
    </span>
  );
}
