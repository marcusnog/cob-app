import { create } from "zustand";
import { api } from "@/lib/api";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  permissions: string[];
  companies?: { id: string; name: string; role: string }[];
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  fetchProfile: () => Promise<void>;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,

  login: async (email: string, password: string) => {
    if (typeof window === "undefined") return;
    const { data } = await api.post("/auth/login", { email, password });
    const token = data.accessToken;
    const refresh = data.refreshToken;
    if (typeof window !== "undefined") {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("refreshToken", refresh);
    }
    set({ accessToken: token, refreshToken: refresh });
    const profile = await api.get("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    set({ user: profile.data });
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
    }
    set({ user: null, accessToken: null, refreshToken: null });
  },

  fetchProfile: async () => {
    const token =
      get().accessToken ??
      (typeof window !== "undefined" ? localStorage.getItem("accessToken") : null);
    if (!token) return;
    try {
      const { data } = await api.get("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      set({ user: data });
    } catch {
      if (typeof window !== "undefined") get().logout();
    }
  },

  isAuthenticated: () => {
    if (typeof window === "undefined") return false;
    const token = get().accessToken ?? localStorage.getItem("accessToken");
    return !!token;
  },
}));
