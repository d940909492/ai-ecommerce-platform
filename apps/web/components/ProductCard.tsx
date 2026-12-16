"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Product } from "../lib/api";
import { money } from "../lib/cart";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

function stockNote(p: Product) {
  if (p.stock_status === "sold_out") return { text: "Sold out", cls: "text-red-700" };
  if (p.stock_status === "low") return { text: `Only ${p.stock} left`, cls: "text-amber-700" };
  return { text: "In stock", cls: "text-muted" };
}

export default function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { add } = useCart();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const [message, setMessage] = useState<string | null>(null);

  const note = stockNote(product);
  const unavailable = product.stock_status === "sold_out" || product.default_variant_id === null;

  async function handleAdd() {
    if (!user) {
      router.push("/login");
      return;
    }
    if (product.default_variant_id === null) return;
    setState("adding");
    setMessage(null);
    try {
      await add(product.default_variant_id, 1);
      setState("added");
      setTimeout(() => setState("idle"), 1500);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not add to cart");
      setState("idle");
    }
  }

  return (
    <article
      className={`flex flex-col gap-2 rounded border border-line p-4 ${
        unavailable ? "opacity-70" : ""
      }`}
    >
      <div className="h-32 rounded border border-dashed border-line bg-soft" />
      <h3 className="font-heading text-base font-semibold">{product.name}</h3>
      <p className="text-xs text-muted">
        {product.category} · <span className={note.cls}>{note.text}</span>
      </p>
      <div className="mt-1 flex items-center justify-between border-t border-line pt-3">
        <span className="font-mono text-sm font-medium">{money(product.price)}</span>
        <button
          type="button"
          onClick={handleAdd}
          disabled={unavailable || state === "adding"}
          className="rounded border border-mid px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
        >
          {state === "adding" ? "Adding…" : state === "added" ? "Added ✓" : "Add to Cart"}
        </button>
      </div>
      {message && <p className="text-xs text-red-700">{message}</p>}
    </article>
  );
}