import type { Product } from "../lib/api";

const TINTS = [
  "bg-sky-100",
  "bg-orange-100",
  "bg-emerald-100",
  "bg-violet-100",
  "bg-amber-100",
  "bg-rose-100",
];

function badgeFor(product: Product) {
  if (product.stock_status === "sold_out") {
    return { text: "Sold out", cls: "bg-zinc-800 text-white" };
  }
  if (product.stock_status === "low") {
    return { text: `Only ${product.stock} left`, cls: "bg-amber-100 text-amber-800" };
  }
  return null;
}

export default function ProductCard({ product }: { product: Product }) {
  const badge = badgeFor(product);
  const soldOut = product.stock_status === "sold_out";

  return (
    <article className={`flex flex-col gap-3 ${soldOut ? "opacity-60" : ""}`}>
      <div className={`relative aspect-square rounded-2xl ${TINTS[product.id % TINTS.length]}`}>
        {badge && (
          <span
            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium ${badge.cls}`}
          >
            {badge.text}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs text-zinc-500">{product.category}</p>
        <h3 className="text-sm font-medium text-zinc-900">{product.name}</h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-base font-semibold text-zinc-900">
            ${Number(product.price).toFixed(2)}
          </span>
          <button
            type="button"
            disabled={soldOut}
            className="rounded-full bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-zinc-400"
          >
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}