"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import { useCart } from "@/features/cart/CartProvider";
import { PAYMENT_LABELS, formatNRs, type Order } from "@/features/cart/types";
import SignInPrompt from "@/features/cart/components/SignInPrompt";

type Fields = "shipping_name" | "shipping_phone" | "shipping_address" | "shipping_city";
type FieldErrors = Partial<Record<Fields, string>>;

/** Same rules as CheckoutSerializer in apps/orders/api/views.py, checked before sending. */
function validate(form: Record<Fields, string>): FieldErrors {
  const errors: FieldErrors = {};
  if (form.shipping_name.trim().length < 3) errors.shipping_name = "Enter your full name.";
  if (!/^9[78]\d{8}$/.test(form.shipping_phone.replace(/\s/g, "")))
    errors.shipping_phone = "Enter a 10-digit mobile number starting with 98 or 97.";
  if (form.shipping_address.trim().length < 5) errors.shipping_address = "Enter your street address.";
  if (!form.shipping_city.trim()) errors.shipping_city = "Enter your city.";
  return errors;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { cart, refresh } = useCart();
  const [form, setForm] = useState({
    shipping_name: "",
    shipping_phone: "",
    shipping_address: "",
    shipping_city: "Kathmandu",
  });
  const [payment, setPayment] = useState<Order["payment_method"]>("cod");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [placing, setPlacing] = useState(false);

  if (loading) return <div className="p-10 text-center text-gray-500">Loading…</div>;
  if (!user) {
    return (
      <div className="bg-gray-50 px-4 py-16">
        <SignInPrompt title="Checkout" text="Sign in to place your order." />
      </div>
    );
  }

  const items = cart?.items ?? [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPlacing(true);
    try {
      const order = await api<Order>("orders/place_order/", {
        method: "POST",
        json: { ...form, payment_method: payment, note },
      });
      await refresh();
      router.push(`/orders?placed=${order.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.data && typeof err.data === "object" && !("detail" in err.data)) {
        const data = err.data as Record<string, string[]>;
        setErrors(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v[0]])) as FieldErrors);
      } else {
        setServerError(err instanceof ApiError ? err.message : "Could not place your order.");
      }
    } finally {
      setPlacing(false);
    }
  };

  const field = (name: Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-gray-800">
        {label}
      </label>
      <input
        id={name}
        value={form[name]}
        onChange={(e) => {
          setForm({ ...form, [name]: e.target.value });
          if (errors[name]) setErrors({ ...errors, [name]: undefined });
        }}
        aria-invalid={Boolean(errors[name])}
        className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
          errors[name] ? "border-red-500" : "border-gray-300"
        }`}
        {...props}
      />
      {errors[name] && <p className="mt-1 text-sm text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Checkout</h1>

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow">
            <p className="mb-6 text-gray-600">Your cart is empty, so there is nothing to check out.</p>
            <Link href="/products" className="rounded-lg bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700">
              Browse products
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="space-y-4 rounded-xl bg-white p-6 shadow">
                <h2 className="text-lg font-semibold">Delivery details</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("shipping_name", "Full name", { autoComplete: "name" })}
                  {field("shipping_phone", "Mobile number", { inputMode: "numeric", placeholder: "98XXXXXXXX", autoComplete: "tel" })}
                </div>
                {field("shipping_address", "Street address", { autoComplete: "street-address" })}
                {field("shipping_city", "City", { autoComplete: "address-level2" })}
                <div>
                  <label htmlFor="note" className="mb-1 block text-sm font-medium text-gray-800">
                    Note for the delivery person (optional)
                  </label>
                  <textarea
                    id="note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </section>

              <fieldset className="rounded-xl bg-white p-6 shadow">
                <legend className="float-left mb-4 text-lg font-semibold">Payment method</legend>
                <div className="clear-both grid gap-3 sm:grid-cols-3">
                  {(Object.keys(PAYMENT_LABELS) as Order["payment_method"][]).map((method) => (
                    <label
                      key={method}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 ${
                        payment === method ? "border-red-600 bg-red-50" : "border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method}
                        checked={payment === method}
                        onChange={() => setPayment(method)}
                        className="accent-red-600"
                      />
                      {PAYMENT_LABELS[method]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <aside className="h-fit rounded-xl bg-white p-6 shadow">
              <h2 className="mb-4 text-lg font-semibold">Your order</h2>
              <ul className="mb-4 space-y-2 text-sm">
                {items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span className="line-clamp-1 text-gray-700">
                      {item.quantity} × {item.product_name}
                    </span>
                    <span className="whitespace-nowrap">{formatNRs(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t pt-3 text-base font-bold">
                <span>Total</span>
                <span>{formatNRs(cart?.total_price ?? 0)}</span>
              </div>
              {serverError && (
                <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {serverError}
                </p>
              )}
              <button
                type="submit"
                disabled={placing}
                className="mt-6 w-full rounded-lg bg-red-600 py-2.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {placing ? "Placing order…" : "Place order"}
              </button>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
