import { API_URL } from "./api";

export type CartIssue = "sold_out" | "low_stock" | null;

export type CartItem = {
  id: number;
  variant_id: number;
  product_id: number;
  name: string;
  color: string | null;
  size: string | null;
  unit_price: string;
  quantity: number;
  line_total: string;
  stock: number;
  issue: CartIssue;
};

export type Cart = {
  items: CartItem[];
  item_count: number;
  subtotal: string;
  has_issues: boolean;
};

export class CartError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function call(path: string, init: RequestInit = {}) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
}

async function parse(res: Response): Promise<Cart> {
  if (res.ok) return res.json() as Promise<Cart>;
  let message = "Something went wrong";
  try {
    const data = await res.json();
    if (typeof data.detail === "string") message = data.detail;
    else if (Array.isArray(data.detail))
      message = data.detail[0]?.msg ?? message;
  } catch {
    // response had no JSON body
  }
  throw new CartError(message, res.status);
}

export async function fetchCart(): Promise<Cart | null> {
  const res = await call("/cart");
  if (res.status === 401) return null;
  return parse(res);
}

export async function addToCart(
  variantId: number,
  quantity = 1,
): Promise<Cart> {
  return parse(
    await call("/cart/items", {
      method: "POST",
      body: JSON.stringify({ variant_id: variantId, quantity }),
    }),
  );
}

export async function updateCartItem(
  itemId: number,
  quantity: number,
): Promise<Cart> {
  return parse(
    await call(`/cart/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }),
  );
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  return parse(await call(`/cart/items/${itemId}`, { method: "DELETE" }));
}

export const money = (value: string | number) => `$${Number(value).toFixed(2)}`;

const SHIPPING_FLAT = 5.99;
const FREE_SHIPPING_OVER = 50;
const TAX_RATE = 0.08;

export function estimateTotals(subtotal: number) {
  const round = (n: number) => Math.round(n * 100) / 100;
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
  const tax = round(subtotal * TAX_RATE);
  return { shipping, tax, total: round(subtotal + shipping + tax) };
}
