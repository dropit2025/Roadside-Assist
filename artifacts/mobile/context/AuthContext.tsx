import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { setAuthToken } from "@workspace/api-client-react";
import { User, LoginRequest, RegisterRequest } from "@workspace/api-client-react";
import { login as apiLogin, register as apiRegister } from "@workspace/api-client-react";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { customFetch } from "@workspace/api-client-react";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function registerPushToken(): Promise<void> {
  try {
    if (Platform.OS === "web") return;
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") return;
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const expoPushToken = tokenData.data;
    await customFetch("/api/auth/device-token", {
      method: "PUT",
      body: JSON.stringify({ expoPushToken }),
    });
  } catch {
  }
}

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
          registerPushToken().catch(() => {});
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
      registerPushToken().catch(() => {});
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
      registerPushToken().catch(() => {});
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
