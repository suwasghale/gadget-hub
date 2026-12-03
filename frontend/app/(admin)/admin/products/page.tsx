"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api/client";
import type { ProductAPI } from "@/features/products/api/products";
import type { PaginatedResponse } from "@/features/products/types/product";
import { formatNRs } from "@/features/cart/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductAPI[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<PaginatedResponse<ProductAPI>>("products/?page_size=100&ordering=stock")
      .then((data) => setProducts(data.results))
      .catch(() => setError("Could not load products."));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Products</h1>
        <a
          href="http://127.0.0.1:8000/admin/products/product/add/"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Add product in Django admin
        </a>
      </div>
      {error && <p className="rounded-lg bg-red-50 px-4 py-2 text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-xl bg-white shadow">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4">Brand</th>
              <th className="px-4">Category</th>
              <th className="px-4 text-right">Price</th>
              <th className="px-4 text-right">Stock</th>
              <th className="px-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {products === null && !error && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-gray-500">Loading…</td>
              </tr>
            )}
            {products?.map((p) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="px-4 py-3">
                  <p className="line-clamp-1 font-medium">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.sku}</p>
                </td>
                <td className="px-4">{p.brand}</td>
                <td className="px-4">{p.category?.name}</td>
                <td className="px-4 text-right">{formatNRs(p.final_price)}</td>
                <td className={`px-4 text-right font-semibold ${p.stock <= 3 ? "text-orange-600" : ""}`}>{p.stock}</td>
                <td className="px-4">
                  {p.is_available ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">Visible</span>
                  ) : (
                    <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700">Hidden</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
