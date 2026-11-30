/**
 * SHRIVI Admin Panel - API Client
 *
 * Communicates with the shared /api/v1 REST backend.
 * Provides authenticated administration controls for products, inventory, orders, and customers.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

interface RequestOptions extends RequestInit {
  token?: string;
}

async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<{ success: boolean; data?: T; error?: string; message?: string }> {
  try {
    const url = endpoint.startsWith("http")
      ? endpoint
      : `${API_BASE.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Client-Type": "shrivi-admin-portal",
      ...(options.headers as Record<string, string>),
    };

    const token =
      options.token ||
      (typeof window !== "undefined"
        ? localStorage.getItem("shrivi_admin_token")
        : null);

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(url, {
      ...options,
      headers,
    });

    const json = await res.json();
    return json;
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
        user: { id: string; name: string; email: string; role: string };
        token: string;
      }>("auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }),
    me: () =>
      apiFetch<{
        user: { id: string; name: string; email: string; role: string };
      }>("auth/me"),
    setToken: (token: string) => {
      if (typeof window !== "undefined") {
        localStorage.setItem("shrivi_admin_token", token);
      }
    },
    logout: () => {
      if (typeof window !== "undefined") {
        localStorage.removeItem("shrivi_admin_token");
      }
    },
  },

  products: {
    list: (params?: { category?: string; search?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.set("category", params.category);
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      const str = qs.toString();
      return apiFetch<any[]>(`products${str ? `?${str}` : ""}`);
    },
    get: (id: string) => apiFetch<any>(`products/${id}`),
    create: (product: any) =>
      apiFetch<any>("products", {
        method: "POST",
        body: JSON.stringify(product),
      }),
    update: (id: string, updates: any) =>
      apiFetch<any>(`products/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id: string) =>
      apiFetch<any>(`products/${id}`, {
        method: "DELETE",
      }),
  },

  inventory: {
    getSummary: () =>
      apiFetch<{
        items: any[];
        stats: {
          totalProducts: number;
          totalUnits: number;
          inStockCount: number;
          lowStockCount: number;
          outOfStockCount: number;
        };
      }>("inventory"),
    adjustStock: (productId: string, newStock: number) =>
      apiFetch<any>("inventory", {
        method: "POST",
        body: JSON.stringify({ productId, newStock }),
      }),
  },

  orders: {
    list: () => apiFetch<any[]>("orders"),
    get: (id: string) => apiFetch<any>(`orders/${id}`),
    updateStatus: (
      id: string,
      status: string,
      courier?: { name: string; trackingNumber: string; trackingUrl?: string }
    ) =>
      apiFetch<any>(`orders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, courier }),
      }),
  },

  customers: {
    list: () => apiFetch<any[]>("customers"),
  },

  coupons: {
    list: () => apiFetch<any[]>("coupons"),
  },
};
