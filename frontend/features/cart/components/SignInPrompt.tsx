"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";

import AuthModal from "@/features/auth/components/AuthModal";

/** Shown on account pages (cart, orders, wishlist) to visitors who are not signed in. */
export default function SignInPrompt({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-10 text-center shadow">
      <LogIn className="mx-auto mb-4 h-10 w-10 text-red-600" />
      <h1 className="mb-2 text-xl font-bold text-gray-900">{title}</h1>
      <p className="mb-6 text-gray-600">{text}</p>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-red-600 px-6 py-2.5 font-semibold text-white hover:bg-red-700"
      >
        Sign in
      </button>
      <AuthModal isOpen={open} onClose={() => setOpen(false)} initialMode="login" />
    </div>
  );
}
