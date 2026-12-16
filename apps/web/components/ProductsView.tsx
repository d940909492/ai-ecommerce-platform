"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  fetchBrands,
  fetchCategories,
  fetchProducts,
  type Brand,
  type Category,
  type Product,
} from "../lib/api";
import ProductCard from "./ProductCard";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

const inputCls = "w-full rounded border border-line px-3 py-2 text-sm";

export default function ProductsView() {
  const q = useSearchParams().get("q") ?? "";

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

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

  // reload the first page whenever a filter or the search changes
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
    setCategoryId(undefined);
    setBrandId(undefined);
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
  }

  const parents = categories.filter((c) => c.parent_id === null);

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">All Products</h1>
          <p className="mt-1 text-xs text-muted">
            {q ? `${total} results for “${q}”` : `${total} products`}
            {q && (
              <Link href="/products" className="ml-3 underline">
                Clear search
              </Link>
            )}
          </p>
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort products"
          className="rounded border border-line px-3 py-2 text-sm"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              Sort: {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 space-y-6 rounded-md border border-line p-6 lg:w-72 lg:self-start">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">Filters</h2>
            <button type="button" onClick={resetFilters} className="text-xs text-muted underline">
              Reset
            </button>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Category</h3>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="category"
                  checked={categoryId === undefined}
                  onChange={() => setCategoryId(undefined)}
                />
                All
              </label>
              {parents.map((parent) => (
                <div key={parent.id} className="space-y-2">
                  <label className="flex items-center gap-2 font-bold">
                    <input
                      type="radio"
                      name="category"
                      checked={categoryId === parent.id}
                      onChange={() => setCategoryId(parent.id)}
                    />
                    {parent.name}
                  </label>
                  {categories
                    .filter((c) => c.parent_id === parent.id)
                    .map((child) => (
                      <label key={child.id} className="ml-5 flex items-center gap-2 text-muted">
                        <input
                          type="radio"
                          name="category"
                          checked={categoryId === child.id}
                          onChange={() => setCategoryId(child.id)}
                        />
                        {child.name}
                      </label>
                    ))}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Price</h3>
            <div className="flex gap-2">
              <input
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                inputMode="decimal"
                placeholder="Min"
                aria-label="Minimum price"
                className={inputCls}
              />
              <input
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                inputMode="decimal"
                placeholder="Max"
                aria-label="Maximum price"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold">Brand</h3>
            <select
              value={brandId ?? ""}
              onChange={(e) => setBrandId(e.target.value ? Number(e.target.value) : undefined)}
              className={inputCls}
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
          {error && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted">No products match these filters.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="mt-8 flex flex-col items-center gap-3">
                <p className="text-xs text-muted">
                  Showing {items.length} of {total}
                </p>
                {items.length < total && (
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="rounded border border-mid px-6 py-2 text-sm disabled:opacity-50"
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