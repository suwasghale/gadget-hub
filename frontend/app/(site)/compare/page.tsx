"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/api/client";
import { PLACEHOLDER_IMAGE, type ProductAPI } from "@/features/products/api/products";
import { useCompare } from "@/features/compare/CompareProvider";
import { specRows, specValue } from "@/features/compare/compareList";

const formatPrice = (value: string | number) =>
  `NRs. ${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function ComparePage() {
  const { ids, ready, remove, clear } = useCompare();
  const [products, setProducts] = useState<ProductAPI[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (ids.length === 0) {
      setProducts([]);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all(ids.map((slug) => api<ProductAPI>(`products/${encodeURIComponent(slug)}/`)))
      .then((items) => {
        if (!cancelled) setProducts(items);
      })
      .catch(() => {
        if (!cancelled) setError("We could not load one or more products. Try removing the unavailable item and add it again from the catalogue.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [ids, ready]);

  const specKeys = useMemo(
    () => specRows(products),
    [products],
  );

  if (!ready || loading) {
    return <section className="mx-auto max-w-7xl px-4 py-16" aria-live="polite">Loading your comparison…</section>;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Gadget Hub</p>
          <h1 className="mt-1 text-3xl font-bold text-gray-950">Compare products</h1>
          <p className="mt-2 text-gray-600">Compare up to three products using their available details and specifications.</p>
        </div>
        {products.length > 0 && (
          <button onClick={clear} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50">
            Clear all
          </button>
        )}
      </div>

      {error && <p role="alert" className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-16 text-center">
          <h2 className="text-xl font-semibold text-gray-900">Your comparison is empty</h2>
          <p className="mx-auto mt-2 max-w-lg text-gray-600">Browse products and select “Add to Compare” on up to three items. Your shortlist stays in this browser.</p>
          <Link href="/products" className="mt-6 inline-flex rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700">Browse products</Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-[760px] w-full border-collapse text-left text-sm">
            <caption className="sr-only">Side-by-side comparison of selected products</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-48 bg-gray-50 p-4 font-semibold text-gray-700">Product details</th>
                {products.map((product) => (
                  <th scope="col" key={product.slug} className="min-w-64 border-l border-gray-200 p-4 align-top">
                    <div className="relative mx-auto h-40 w-full max-w-56">
                      <Image src={product.thumbnail_url || product.gallery_urls[0] || PLACEHOLDER_IMAGE} alt={product.name} fill unoptimized className="object-contain" />
                    </div>
                    <Link href={`/products/${product.slug}`} className="mt-3 block font-semibold text-gray-900 hover:text-red-700">{product.name}</Link>
                    <button onClick={() => remove(product.slug)} className="mt-3 text-xs font-semibold text-red-700 underline">Remove</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <ComparisonRow label="Price" products={products} value={(p) => formatPrice(p.final_price)} />
              <ComparisonRow label="Brand" products={products} value={(p) => p.brand || "Not provided"} />
              <ComparisonRow label="Category" products={products} value={(p) => p.category?.name || "Not provided"} />
              <ComparisonRow label="Availability" products={products} value={(p) => p.is_available && p.stock > 0 ? "In stock" : "Out of stock"} />
              <ComparisonRow label="Stock" products={products} value={(p) => String(p.stock)} />
              <ComparisonRow label="Rating" products={products} value={(p) => p.review_count ? `${p.avg_rating.toFixed(1)} / 5 (${p.review_count} reviews)` : "No reviews yet"} />
              <ComparisonRow label="Warranty" products={products} value={(p) => p.warranty || "Not provided"} />
              <ComparisonRow label="Delivery" products={products} value={(p) => `${p.expected_delivery}${p.free_shipping ? " · Free shipping" : ""}`} />
              {specKeys.map((key) => (
                <ComparisonRow key={key} label={key} products={products} value={(p) => specValue(p, key)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ComparisonRow({ label, products, value }: { label: string; products: ProductAPI[]; value: (product: ProductAPI) => string }) {
  return (
    <tr>
      <th scope="row" className="sticky left-0 bg-gray-50 p-4 font-medium text-gray-700">{label}</th>
      {products.map((product) => <td key={product.slug} className="border-l border-gray-100 p-4 text-gray-800">{value(product)}</td>)}
    </tr>
  );
}
