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
    req<{ user: any; token: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => req<any>("/auth/me"),
  stats: () => req<any>("/admin/stats"),

  providers: (status?: string) => req<any[]>(`/admin/providers${status ? `?status=${status}` : ""}`),
  provider: (id: string) => req<any>(`/admin/providers/${id}`),
  approveProvider: (id: string) => req<any>(`/admin/providers/${id}/approve`, { method: "POST" }),
  rejectProvider: (id: string, reason: string) => req<any>(`/admin/providers/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),
  suspendProvider: (id: string, reason: string) => req<any>(`/admin/providers/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) }),

  users: (params?: { role?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.search) qs.set("search", params.search);
    return req<any[]>(`/admin/users${qs.toString() ? `?${qs}` : ""}`);
  },
  user: (id: string) => req<any>(`/admin/users/${id}`),
  updateUser: (id: string, data: any) => req<any>(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  notifyUser: (id: string, title: string, body: string) => req<any>(`/admin/users/${id}/notify`, { method: "POST", body: JSON.stringify({ title, body }) }),
  blockUser: (id: string, blocked: boolean, reason?: string) => req<any>(`/admin/users/${id}/block`, { method: "POST", body: JSON.stringify({ blocked, reason }) }),
  resetPassword: (id: string) => req<any>(`/admin/users/${id}/reset-password`, { method: "POST" }),

  missions: (status?: string) => req<any[]>(`/admin/missions${status ? `?status=${status}` : ""}`),
  mission: (id: string) => req<any>(`/admin/missions/${id}`),
  cancelMission: (id: string, reason: string) => req<any>(`/admin/missions/${id}/cancel`, { method: "POST", body: JSON.stringify({ reason }) }),
  changeMissionStatus: (id: string, status: string, reason?: string) => req<any>(`/admin/missions/${id}/status`, { method: "POST", body: JSON.stringify({ status, reason }) }),
  correctMissionPrice: (id: string, priceTTC: number, reason?: string) => req<any>(`/admin/missions/${id}/price`, { method: "POST", body: JSON.stringify({ priceTTC, reason }) }),

  payments: () => req<any[]>("/admin/payments"),
  documents: () => req<any[]>("/admin/documents"),

  refunds: () => req<any[]>("/admin/refunds"),
  disputes: () => req<any[]>("/admin/disputes"),
  approvePayment: (id: string, note?: string) => req<any>(`/admin/payments/${id}/approve`, { method: "POST", body: JSON.stringify({ note }) }),
  cancelPayment: (id: string, reason?: string) => req<any>(`/admin/payments/${id}/cancel`, { method: "POST", body: JSON.stringify({ reason }) }),
  refundPayment: (id: string, percent: number, reason?: string) => req<any>(`/admin/payments/${id}/refund`, { method: "POST", body: JSON.stringify({ percent, reason }) }),
  updateDispute: (id: string, status: string, adminNote?: string) => req<any>(`/admin/disputes/${id}`, { method: "PATCH", body: JSON.stringify({ status, adminNote }) }),
};
