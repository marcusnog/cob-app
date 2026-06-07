import axios from "axios";

/** URL do API Gateway (sem barra final). Preferir 127.0.0.1 no Windows para evitar IPv6/localhost. */
const GATEWAY_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:3000"
).replace(/\/$/, "");

export const api = axios.create({
  baseURL: GATEWAY_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 60_000,
});

/** Cliente sem interceptors — usado só no refresh para evitar loop 401. */
const refreshClient = axios.create({
  baseURL: GATEWAY_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 60_000,
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (e: unknown) => void;
}> = [];

function flushQueue(token: string | null, error: unknown | null) {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token);
  });
  failedQueue = [];
}

function isRefreshRequest(url?: string): boolean {
  if (!url) return false;
  const u = url.replace(/^\//, "");
  return u.startsWith("auth/refresh");
}

// Axios trata url que começa com "/" como path absoluto e ignora baseURL — normaliza para "auth/register"
api.interceptors.request.use((config) => {
  if (config.url?.startsWith("/")) {
    config.url = config.url.slice(1);
  }
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.code === "ECONNABORTED" && err.message?.includes("timeout")) {
      err.message = "A requisição demorou muito. Tente novamente.";
    }

    if (err.response?.status === 401 && typeof window !== "undefined") {
      if (isRefreshRequest(original?.url)) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(err);
      }

      if (original?._retry) {
        return Promise.reject(err);
      }

      if (isRefreshing) {
        return new Promise<string | null>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (!token) return Promise.reject(err);
            original.headers.Authorization = `Bearer ${token}`;
            return api(original);
          })
          .catch((e) => Promise.reject(e));
      }

      const refresh = localStorage.getItem("refreshToken");
      if (!refresh) {
        window.location.href = "/login";
        return Promise.reject(err);
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const { data } = await refreshClient.post("auth/refresh", {
          refreshToken: refresh,
        });
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);
        flushQueue(data.accessToken, null);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (e) {
        flushQueue(null, e);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }

    if (
      err.response?.status === 503 &&
      err.response?.data?.error === "service_circuit_open"
    ) {
      if (!original?._circuitRetry) {
        original._circuitRetry = true;
        try {
          await refreshClient.post("health/circuit-breakers/reset", {}, {
            timeout: 5000,
          });
          return api(original);
        } catch {
          /* Reset falhou; propaga erro original */
        }
      }
    }

    return Promise.reject(err);
  }
);
