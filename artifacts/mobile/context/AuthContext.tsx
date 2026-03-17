import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthToken } from "@workspace/api-client-react";
import { User, LoginRequest, RegisterRequest } from "@workspace/api-client-react";
import { login as apiLogin, register as apiRegister } from "@workspace/api-client-react";
import { router } from "expo-router";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadAuth() {
      try {
        const storedToken = await AsyncStorage.getItem("tow_token");
        const storedUser = await AsyncStorage.getItem("tow_user");
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          setAuthToken(storedToken);
        }
      } catch (e) {
        console.error("Failed to load auth state", e);
      } finally {
        setIsLoading(false);
      }
    }
    loadAuth();
  }, []);

  const routeByUserRole = (role: string) => {
    if (role === "client") {
      router.replace("/client");
    } else if (role === "provider") {
      router.replace("/provider");
    } else if (role === "admin") {
      router.replace("/admin");
    }
  };

  const login = async (data: LoginRequest) => {
    const res = await apiLogin(data);
    if (res.token && res.user) {
      await AsyncStorage.setItem("tow_token", res.token);
      await AsyncStorage.setItem("tow_user", JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      setAuthToken(res.token);
      routeByUserRole(res.user.role);
    }
  };

  const register = async (data: RegisterRequest) => {
    const res = await apiRegister(data);
    if (res.token && res.user) {
      await AsyncStorage.setItem("tow_token", res.token);
      await AsyncStorage.setItem("tow_user", JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      setAuthToken(res.token);
      routeByUserRole(res.user.role);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem("tow_token");
    await AsyncStorage.removeItem("tow_user");
    setToken(null);
    setUser(null);
    setAuthToken(null);
    router.replace("/auth/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
