"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../../components/AuthProvider";
import { useCart } from "../../components/CartProvider";
import { CartError, estimateTotals, money, type CartItem } from "../../lib/cart";

function stockNote(item: CartItem) {
  if (item.issue === "sold_out")
    return { text: "Sold out. Remove this item to check out.", cls: "text-red-700" };
  if (item.issue === "low_stock")
    return {
      text: `Only ${item.stock} available. Lower the quantity to continue.`,
      cls: "text-amber-700",
    };
  if (item.stock <= 5) return { text: `Only ${item.stock} left`, cls: "text-amber-700" };
  return { text: "In stock", cls: "text-muted" };
}

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, loading, setQuantity, remove } = useCart();
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  async function run(id: number, action: () => Promise<void>) {
    setBusyId(id);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError({ id, message: err instanceof CartError ? err.message : "Something went wrong" });
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading || !user || loading) {
    return <p className="p-10 text-sm text-muted">Loading…</p>;
  }
  if (!cart) {
    return <p className="p-10 text-sm text-red-700">Could not load your cart. Is the API running?</p>;
  }

  const subtotal = Number(cart.subtotal);
  const { shipping, tax, total } = estimateTotals(subtotal);
  const empty = cart.items.length === 0;

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-6">
      <Link href="/products" className="text-xs text-muted hover:text-ink">
        ← Back to Storefront
      </Link>
      <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">Shopping Cart</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-md border border-line p-6 lg:col-span-8">
          <h2 className="font-heading text-lg font-semibold">
            Selected Items ({cart.item_count})
          </h2>

          {empty ? (
            <div className="mt-6 text-sm text-muted">
              <p>Your cart is empty.</p>
              <Link href="/products" className="mt-2 inline-block font-bold text-ink underline">
                Browse products
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {cart.items.map((item) => {
                const note = stockNote(item);
                const busy = busyId === item.id;
                const variant = [item.color, item.size].filter(Boolean).join(" · ");
                return (
                  <li key={item.id} className="rounded border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="size-20 shrink-0 rounded border border-dashed border-line bg-soft" />
                        <div className="space-y-1">
                          <p className="font-heading text-base font-semibold">{item.name}</p>
                          <p className="text-xs text-muted">
                            {variant ? `${variant} · ` : ""}
                            {money(item.unit_price)} each
                          </p>
                          <p className={`text-xs ${note.cls}`}>{note.text}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex items-center rounded border border-line text-sm">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={busy || item.quantity <= 1}
                            onClick={() => run(item.id, () => setQuantity(item.id, item.quantity - 1))}
                            className="px-3 py-1 font-mono disabled:opacity-40"
                          >
                            -
                          </button>
                          <span className="border-x border-line px-4 py-1 font-mono">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={busy || item.quantity >= item.stock}
                            onClick={() => run(item.id, () => setQuantity(item.id, item.quantity + 1))}
                            className="px-3 py-1 font-mono disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                        <span className="w-20 text-right font-mono text-sm">
                          {money(item.line_total)}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => run(item.id, () => remove(item.id))}
                          className="text-xs text-muted underline disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    {error?.id === item.id && (
                      <p className="mt-3 text-xs text-red-700">{error.message}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="self-start rounded-md border border-line p-6 lg:col-span-4">
          <h2 className="font-heading text-lg font-semibold">Order Summary</h2>
          <dl className="mt-4 space-y-2 border-t border-dashed border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-mono">{money(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd className="font-mono">{shipping === 0 ? "Free" : money(shipping)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Estimated Tax</dt>
              <dd className="font-mono">{money(tax)}</dd>
            </div>
          </dl>
          <div className="mt-4 flex justify-between border-t border-line pt-4">
            <span className="font-heading text-base font-semibold">Total</span>
            <span className="font-mono text-sm font-bold">{money(total)}</span>
          </div>

          {cart.has_issues && (
            <p className="mt-4 rounded bg-amber-50 p-3 text-xs text-amber-800">
              Some items are unavailable. Fix them to continue.
            </p>
          )}

          {empty || cart.has_issues ? (
            <button
              type="button"
              disabled
              className="mt-4 w-full rounded bg-black px-4 py-2 text-sm font-bold text-white opacity-40"
            >
              Proceed to Checkout
            </button>
          ) : (
            <Link
              href="/checkout"
              className="mt-4 block w-full rounded bg-black px-4 py-2 text-center text-sm font-bold text-white"
            >
              Proceed to Checkout
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}