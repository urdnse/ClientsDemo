/**
 * SHRIVI Admin Panel - Authenticated API Client
 *
 * Uses same-origin HttpOnly cookie BFF routes (/api/admin/auth/*) for authentication
 * without storing JWT tokens in browser localStorage or sessionStorage.
 */

import type { AdminPermission, AdminRole } from "./permissions";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export interface ApiResult<T> {
  success: boolean;
  status?: number;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  phone?: string;
  createdAt?: string;
}

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  try {
    const url =
      endpoint.startsWith("http") || endpoint.startsWith("/")
        ? endpoint
        : `${API_BASE.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Client-Type": "shrivi-admin-portal",
      ...(options.headers as Record<string, string>),
    };

    const res = await fetch(url, {
      ...options,
      credentials: "include",
      headers,
    });

    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) {
      return {
        success: false,
        status: res.status,
        error: `Unexpected server response (${res.status})`,
      };
    }

    return {
      ...json,
      status: res.status,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Network request failed",
    };
  }
}

export const adminApi = {
  auth: {
    login: (credentials: { email: string; password: string }) =>
      apiFetch<{
        user: AuthUserSummary;
        permissions: AdminPermission[];
      }>("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    me: () =>
      apiFetch<{
        user: AuthUserSummary;
        permissions: AdminPermission[];
      }>("/api/admin/auth/me"),
    logout: () =>
      apiFetch<null>("/api/admin/auth/logout", {
        method: "POST",
      }),
  },

  products: {
    list: (params?: { category?: string; search?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.set("category", params.category);
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      const str = qs.toString();
      return apiFetch<unknown[]>(`products${str ? `?${str}` : ""}`);
    },
    get: (id: string) => apiFetch<unknown>(`products/${id}`),
    create: (product: unknown) =>
      apiFetch<unknown>("products", {
        method: "POST",
        body: JSON.stringify(product),
      }),
    update: (id: string, updates: unknown) =>
      apiFetch<unknown>(`products/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id: string) =>
      apiFetch<unknown>(`products/${id}`, {
        method: "DELETE",
      }),
  },

  inventory: {
    getSummary: () =>
      apiFetch<{
        items: unknown[];
        stats: {
          totalProducts: number;
          totalUnits: number;
          inStockCount: number;
          lowStockCount: number;
          outOfStockCount: number;
        };
      }>("inventory"),
    adjustStock: (productId: string, newStock: number, reason?: string) =>
      apiFetch<unknown>("inventory", {
        method: "POST",
        body: JSON.stringify({ productId, newStock, reason }),
      }),
  },

  orders: {
    list: () => apiFetch<unknown[]>("orders"),
    get: (id: string) => apiFetch<unknown>(`orders/${id}`),
    updateStatus: (
      id: string,
      status: string,
      courier?: { name: string; trackingNumber: string; trackingUrl?: string }
    ) =>
      apiFetch<unknown>(`orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, courier }),
      }),
  },

  customers: {
    list: () => apiFetch<unknown[]>("customers"),
  },

  coupons: {
    list: () => apiFetch<unknown[]>("coupons"),
  },
};
