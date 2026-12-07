"use client";

import { useEffect, useMemo, useState } from "react";
import ProductCard from "../../components/ProductCard";
import {
  fetchBrands,
  fetchCategories,
  fetchProducts,
  type Brand,
  type Category,
  type Product,
} from "../../lib/api";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export default function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [brandId, setBrandId] = useState<number | undefined>();
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("newest");

  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(
    () => ({ q, categoryId, brandId, minPrice, maxPrice, inStock, sort }),
    [q, categoryId, brandId, minPrice, maxPrice, inStock, sort],
  );

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
    fetchBrands().then(setBrands).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchProducts({ ...query, limit: PAGE_SIZE, offset: 0 })
        .then((data) => {
          if (cancelled) return;
          setItems(data.items);
          setTotal(data.total);
        })
        .catch(() => {
          if (!cancelled) setError("Could not load products. Is the API running?");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const data = await fetchProducts({ ...query, limit: PAGE_SIZE, offset: items.length });
      setItems((prev) => [...prev, ...data.items]);
      setTotal(data.total);
    } catch {
      setError("Could not load more products.");
    } finally {
      setLoadingMore(false);
    }
  }

  function resetFilters() {
    setQ("");
    setCategoryId(undefined);
    setBrandId(undefined);
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
  }

  const parents = categories.filter((c) => c.parent_id === null);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">All products</h1>
      <p className="mt-1 text-sm text-zinc-500">{total} products</p>

      <div className="mt-8 flex flex-col gap-10 lg:flex-row">
        <aside className="w-full shrink-0 space-y-7 lg:w-64">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Filters</h2>
            <button type="button" onClick={resetFilters} className="text-sm text-zinc-500 hover:text-zinc-900">
              Reset
            </button>
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products…"
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
          />

          <div>
            <h3 className="mb-3 text-sm font-semibold">Category</h3>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="category" checked={categoryId === undefined} onChange={() => setCategoryId(undefined)} />
                All
              </label>
              {parents.map((parent) => (
                <div key={parent.id} className="space-y-2">
                  <label className="flex items-center gap-2 font-medium">
                    <input type="radio" name="category" checked={categoryId === parent.id} onChange={() => setCategoryId(parent.id)} />
                    {parent.name}
                  </label>
                  {categories
                    .filter((c) => c.parent_id === parent.id)
                    .map((child) => (
                      <label key={child.id} className="ml-5 flex items-center gap-2 text-zinc-600">
                        <input type="radio" name="category" checked={categoryId === child.id} onChange={() => setCategoryId(child.id)} />
                        {child.name}
                      </label>
                    ))}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold">Price</h3>
            <div className="flex gap-2">
              <input
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                inputMode="decimal"
                placeholder="Min"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
              />
              <input
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                inputMode="decimal"
                placeholder="Max"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold">Brand</h3>
            <select
              value={brandId ?? ""}
              onChange={(e) => setBrandId(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
            >
              <option value="">All brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
            In stock only
          </label>
        </aside>

        <section className="flex-1">
          <div className="mb-6 flex justify-end">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-sm"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  Sort: {s.label}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {loading ? (
            <p className="text-sm text-zinc-500">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-zinc-500">No products match these filters.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-6 xl:grid-cols-3">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-10 flex flex-col items-center gap-3">
                <p className="text-sm text-zinc-500">
                  Showing {items.length} of {total}
                </p>
                {items.length < total && (
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="rounded-lg border border-zinc-300 px-6 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-50"
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}