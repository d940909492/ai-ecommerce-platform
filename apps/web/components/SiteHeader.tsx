"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/products");
  }

  return (
    <header className="border-b">
      <nav className="mx-auto flex items-center justify-between ">
        <Link href="/products" className="text-lg font-bold tracking-tight">
          Shop
        </Link>
        <div className="flex items-center gap-5 text-sm">
          {loading ? null : user ? (
            <>
              <Link href="/account" className="hover:text-zinc-900">
                {user.email}
              </Link>
              <button type="button" onClick={handleLogout} className="font-medium hover:underline">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-zinc-900">
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full font-medium text-white"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}