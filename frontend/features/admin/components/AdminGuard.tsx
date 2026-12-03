"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { useAuth } from "@/features/auth/AuthProvider";
import SignInPrompt from "@/features/cart/components/SignInPrompt";

/**
 * Shows admin pages to staff only. The API checks permissions as well
 * (IsAdminUser), so this only decides what the browser displays.
 */
export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="p-10 text-center text-gray-500">Loading…</div>;
  if (!user) {
    return (
      <div className="px-4 py-16">
        <SignInPrompt title="Admin" text="Sign in with a staff account to manage the shop." />
      </div>
    );
  }
  if (!user.is_staff) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-10 text-center shadow">
        <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-red-600" />
        <h1 className="mb-2 text-xl font-bold">Staff only</h1>
        <p className="mb-6 text-gray-600">Your account does not have access to the admin area.</p>
        <Link href="/" className="font-semibold text-red-600 hover:underline">
          Back to the shop
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
