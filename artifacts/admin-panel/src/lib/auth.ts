import { api, setToken, getToken } from "./api";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export async function login(email: string, password: string): Promise<AdminUser> {
  const { user, token } = await api.login(email, password);
  if (user.role !== "admin") throw new Error("Accès réservé aux administrateurs");
  setToken(token);
  return user;
}

export function logout() {
  setToken(null);
}

export function isAuthenticated() {
  return !!getToken();
}

export async function restoreSession(): Promise<AdminUser | null> {
  if (!getToken()) return null;
  try {
    const user = await api.me();
    if (user.role !== "admin") { setToken(null); return null; }
    return user;
  } catch {
    setToken(null);
    return null;
  }
}
