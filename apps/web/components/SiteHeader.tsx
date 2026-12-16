"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

export default function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const [term, setTerm] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = term.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  async function handleLogout() {
    await logout();
    router.push("/products");
  }

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
        <Link href="/products" className="flex items-center gap-2">
          <span className="rounded border border-dashed border-mid bg-soft px-2 py-2 font-mono text-xs font-medium">
            LOGO
          </span>
          <span className="font-heading text-base font-semibold">Shop</span>
        </Link>

        <form onSubmit={handleSearch} className="min-w-[240px] max-w-md flex-1">
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
            className="w-full rounded border border-line bg-white px-4 py-3 text-xs"
          />
        </form>

        <nav className="ml-auto flex items-center gap-6 text-sm text-muted">
          <Link href="/orders" className="hover:text-ink">
            Order History
          </Link>
          <Link href="/account" className="hover:text-ink">
            Account
          </Link>
          {!loading &&
            (user ? (
              <button type="button" onClick={handleLogout} className="hover:text-ink">
                Log out
              </button>
            ) : (
              <Link href="/login" className="hover:text-ink">
                Log in
              </Link>
            ))}
          <Link
            href="/cart"
            className={`rounded border border-black px-4 py-1.5 font-bold ${
              count > 0 ? "bg-black text-white" : "text-ink"
            }`}
          >
            Cart ({count})
          </Link>
        </nav>
      </div>
    </header>
  );
}