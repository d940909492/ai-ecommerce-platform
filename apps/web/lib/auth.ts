import { API_URL } from "./api";

export type User = {
  id: number;
  email: string;
  role: string;
  created_at: string;
};

function call(path: string, init: RequestInit = {}) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail))
      return data.detail[0]?.msg ?? "Invalid input";
  } catch {
    // response had no json body, ill ned to fix later
  }
  return "Something went wrong";
}

export async function register(email: string, password: string): Promise<void> {
  const res = await call("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
}

export async function login(email: string, password: string): Promise<void> {
  const res = await call("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
}

export async function logout(): Promise<void> {
  await call("/auth/logout", { method: "POST" });
}

export async function fetchMe(): Promise<User | null> {
  const res = await call("/me");
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.json() as Promise<User>;
}
