const BASE = "/api";

let _token: string | null = localStorage.getItem("admin_token");

export function setToken(t: string | null) {
  _token = t;
  if (t) localStorage.setItem("admin_token", t);
  else localStorage.removeItem("admin_token");
}
export function getToken() { return _token; }

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string>),
  };
  if (_token) headers["Authorization"] = `Bearer ${_token}`;

  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err?.error || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null as T;
  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    req<{ user: any; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => req<any>("/auth/me"),
  stats: () => req<any>("/admin/stats"),
  providers: (status?: string) =>
    req<any[]>(`/admin/providers${status ? `?status=${status}` : ""}`),
  approveProvider: (id: string) =>
    req<any>(`/admin/providers/${id}/approve`, { method: "POST" }),
  rejectProvider: (id: string, reason: string) =>
    req<any>(`/admin/providers/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  missions: () => req<any[]>("/admin/missions"),
  payments: () => req<any[]>("/admin/payments"),
};
