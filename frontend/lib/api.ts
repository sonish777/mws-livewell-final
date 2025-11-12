import { getAuth } from "firebase/auth";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8888";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function request<T = any>(
  path: string,
  method: HttpMethod,
  body?: any,
  init?: RequestInit
): Promise<T> {
  // First attempt with whatever token we have
  let initWithAuth = await withAuthHeaders({
    ...init,
    method,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  async function authHeader() {
  try {
    const token = await getAuth().currentUser?.getIdToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

  let res = await fetch(`${BASE_URL}${path}`, initWithAuth);

  // If unauthorized, force-refresh the Firebase ID token once and retry
  if (res.status === 401) {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (user) {
        await user.getIdToken(true); // force refresh
        initWithAuth = await withAuthHeaders({
          ...init,
          method,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        res = await fetch(`${BASE_URL}${path}`, initWithAuth);
      }
    } catch {
      // ignore; will fall through to handle()
    }
  }

  return handle(res);
}

async function withAuthHeaders(init?: RequestInit): Promise<RequestInit> {
  const headers = new Headers(init?.headers || {});
  headers.set("Accept", "*/*");
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  // SAFE token retrieval
  let token: string | null = null;
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      token = await user.getIdToken(); // non-forced; fast path
    }
  } catch {
    token = null;
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return { ...init, headers };
}

async function handle(res: Response) {
  const text = await res.text();
  const json = text ? (() => { try { return JSON.parse(text); } catch { return null; } })() : null;
  if (!res.ok) {
    const msg = (json && (json.message || json.error)) || text || `${res.status} ${res.statusText}`;
    throw new Error(msg);
  }
  return (json ?? text) as any;
}

export const api = {
  get:  <T = any>(path: string, init?: RequestInit) => request<T>(path, "GET", undefined, init),
  post: <T = any>(path: string, body?: any, init?: RequestInit) => request<T>(path, "POST", body, init),
  put:  <T = any>(path: string, body?: any, init?: RequestInit) => request<T>(path, "PUT", body, init),
  patch:<T = any>(path: string, body?: any, init?: RequestInit) => request<T>(path, "PATCH", body, init),
  del:  <T = any>(path: string, init?: RequestInit) => request<T>(path, "DELETE", undefined, init),
  baseUrl: BASE_URL,
};
