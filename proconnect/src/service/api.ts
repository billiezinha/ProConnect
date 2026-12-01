// src/service/api.ts
import axios from "axios";
import Cookies from "js-cookie";
import toast from "react-hot-toast";

/** Base URL
 * - Usa NEXT_PUBLIC_API_URL quando existir
 * - Fallback para o Render
 * - Remove barra final para evitar '//' nas rotas
 */
const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://proconnectapi-2.onrender.com"
).replace(/\/+$/, "");

const PUBLIC_AUTH_PATHS = [
  "/login",
  "/usuario/forgot-password",
  "/usuario/reset-password",
];

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 60000,
});

/** --- Helpers de type guard (sem AxiosError) --- */
type ApiErrorBody = { message?: unknown; error?: unknown };

function getResponseStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "response" in err) {
    const resp = (err as { response?: { status?: number } }).response;
    return resp?.status;
  }
  return undefined;
}

function getResponseData(err: unknown): ApiErrorBody | undefined {
  if (typeof err === "object" && err !== null && "response" in err) {
    const resp = (err as { response?: { data?: unknown } }).response;
    if (resp?.data && typeof resp.data === "object") {
      return resp.data as ApiErrorBody;
    }
  }
  return undefined;
}

function getRequestUrl(err: unknown): string {
  if (typeof err === "object" && err !== null && "config" in err) {
    const cfg = (err as { config?: { url?: string } }).config;
    return cfg?.url ?? "";
  }
  return "";
}

/** Anexa token (somente no browser e fora das rotas públicas de autenticação) */
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const url = config.url ?? "";
      const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) =>
        url.startsWith(path)
      );

      if (!isPublicAuth) {
        const token = localStorage.getItem("token") || Cookies.get("token");
        if (token) {
          if (config.headers && typeof (config.headers as any).set === "function") {
            (config.headers as any).set("Authorization", `Bearer ${token}`);
          } else {
            config.headers = {
              ...(config.headers as any),
              Authorization: `Bearer ${token}`,
            } as any;
          }
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/** Normaliza erros e trata 401 */
api.interceptors.response.use(
  (res) => res,
  (error: unknown) => {
    const status = getResponseStatus(error);
    const data = getResponseData(error);
    const reqUrl = getRequestUrl(error);
    const isLoginRequest = reqUrl.startsWith("/login");

    const message =
      (typeof data?.message === "string" && data.message) ||
      (typeof data?.error === "string" && data.error) ||
      (error instanceof Error ? error.message : "Erro de rede");

    if (status === 401 && typeof window !== "undefined" && !isLoginRequest) {
      localStorage.removeItem("token");
      Cookies.remove("token", { path: "/" });
      toast.error("Sessão expirada. Faça login novamente.");
    } else if ((status === 500 || !status) && typeof window !== "undefined") {
      toast.error(message || "Ocorreu um erro de comunicação com o servidor.");
    }

    const normalizedError = new Error(message) as Error & {
      status?: number;
      response?: unknown;
    };
    normalizedError.status = status;
    if (typeof error === "object" && error !== null && "response" in error) {
      normalizedError.response = (error as { response?: unknown }).response;
    }

    return Promise.reject(normalizedError);
  }
);

export default api;

/** Uso no servidor (SSR/Server Actions) quando você tiver o token em cookie/header */
export function makeServerApi(token?: string) {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    timeout: 60000,
  });
}
