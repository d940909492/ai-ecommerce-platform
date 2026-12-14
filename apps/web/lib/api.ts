export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type StockStatus = "in_stock" | "low" | "sold_out";

export type Product = {
  id: number;
  name: string;
  price: string;
  brand: string | null;
  category: string;
  stock: number;
  stock_status: StockStatus;
  default_variant_id: number | null;
};

export type ProductPage = {
  items: Product[];
  total: number;
  limit: number;
  offset: number;
};

export type Category = { id: number; name: string; parent_id: number | null };
export type Brand = { id: number; name: string };

export type ProductQuery = {
  q?: string;
  categoryId?: number;
  brandId?: number;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchProducts(query: ProductQuery): Promise<ProductPage> {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.categoryId) p.set("category_id", String(query.categoryId));
  if (query.brandId) p.set("brand_id", String(query.brandId));
  if (query.minPrice) p.set("min_price", query.minPrice);
  if (query.maxPrice) p.set("max_price", query.maxPrice);
  if (query.inStock) p.set("in_stock", "true");
  if (query.sort) p.set("sort", query.sort);
  if (query.limit) p.set("limit", String(query.limit));
  if (query.offset) p.set("offset", String(query.offset));
  return get<ProductPage>(`/products?${p.toString()}`);
}

export const fetchCategories = () => get<Category[]>("/categories");
export const fetchBrands = () => get<Brand[]>("/brands");
