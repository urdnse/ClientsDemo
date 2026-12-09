/**
 * SHRIVI Unified Frontend API Client (Storefront & Mobile-Compatible)
 *
 * Communicates with the shared /api/v1 REST backend.
 */

import { Product, Category, Coupon, Order, User } from "@/server/types/api";
import type {
  PincodeLookupResult,
  ReverseGeocodeSuggestion,
} from "@/server/services/locationService";
import type { AddressInput, CustomerAddress } from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined"
    ? `${window.location.origin}/api/v1`
    : "http://localhost:3000/api/v1");

interface RequestOptions extends RequestInit {
  token?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  status?: number;
  code?: string;
  data?: T;
  receiptToken?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
  error?: string;
}

async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  try {
    const url = endpoint.startsWith("http")
      ? endpoint
      : `${API_BASE.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Client-Type": "shrivi-web-storefront",
      ...(options.headers as Record<string, string>),
    };

    if (options.token) {
      headers["Authorization"] = `Bearer ${options.token}`;
    }

    const res = await fetch(url, {
      credentials: "include",
      ...options,
      headers,
    });

    const text = await res.text();
    let json: ApiResponse<T> | null = null;
    if (text) {
      try {
        json = JSON.parse(text) as ApiResponse<T>;
      } catch {
        json = null;
      }
    }

    if (!res.ok) {
      return {
        success: false,
        status: res.status,
        code: json?.code,
        data: json?.data,
        error: json?.error || `Request failed with status ${res.status}`,
      };
    }

    if (!json) {
      return {
        success: false,
        status: res.status,
        error: "Invalid server response",
      };
    }

    return { ...json, status: res.status };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Network request failed",
    };
  }
}

export const shriviApi = {
  health: () => apiFetch<{ status: string; version: string }>("health"),

  auth: {
    googleStatus: () =>
      apiFetch<{ configured: boolean }>("auth/google/status", { cache: "no-store" }),
    getGoogleStartUrl: (redirectTo = "/account") => {
      const qs = new URLSearchParams({ redirect: redirectTo });
      return `${API_BASE.replace(/\/$/, "")}/auth/google/start?${qs.toString()}`;
    },
    me: () => apiFetch<{ user: Omit<User, "passwordHash"> }>("auth/me", { cache: "no-store" }),
    updateProfile: (payload: { name: string; phone?: string }) =>
      apiFetch<{ user: Omit<User, "passwordHash"> }>("auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    clearLegacyToken: () => {
      if (typeof window !== "undefined") {
        localStorage.removeItem("shrivi_auth_token");
      }
    },
    logout: async () => {
      try {
        return await apiFetch<{ message: string }>("auth/logout", {
          method: "POST",
        });
      } finally {
        if (typeof window !== "undefined") {
          localStorage.removeItem("shrivi_auth_token");
        }
      }
    },
  },

  addresses: {
    list: () => apiFetch<CustomerAddress[]>("addresses", { cache: "no-store" }),
    create: (payload: AddressInput) =>
      apiFetch<CustomerAddress>("addresses", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: Partial<AddressInput>) =>
      apiFetch<CustomerAddress>(`addresses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    remove: (id: string) =>
      apiFetch<{ message?: string }>(`addresses/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  products: {
    list: (params?: { category?: string; search?: string; status?: string; page?: number; limit?: number }) => {
      const search = new URLSearchParams();
      if (params?.category) search.set("category", params.category);
      if (params?.search) search.set("search", params.search);
      if (params?.status) search.set("status", params.status);
      if (params?.page) search.set("page", String(params.page));
      if (params?.limit) search.set("limit", String(params.limit));
      const qs = search.toString();
      return apiFetch<Product[]>(`products${qs ? `?${qs}` : ""}`, {
        cache: "no-store",
      });
    },
    get: (idOrSlug: string) =>
      apiFetch<Product>(`products/${encodeURIComponent(idOrSlug)}`, {
        cache: "no-store",
      }),
  },

  categories: {
    list: () => apiFetch<Category[]>("categories", { cache: "no-store" }),
  },

  coupons: {
    list: () => apiFetch<Coupon[]>("coupons"),
    validate: (code: string, subtotal: number) =>
      apiFetch<{ valid: boolean; discountAmount: number; finalSubtotal: number; message: string }>(
        "coupons/validate",
        {
          method: "POST",
          body: JSON.stringify({ code, subtotal }),
        }
      ),
  },

  orders: {
    list: () => apiFetch<Order[]>("orders", { cache: "no-store" }),
    get: (id: string, receiptToken?: string) =>
      apiFetch<Order>(`orders/${encodeURIComponent(id)}`, {
        cache: "no-store",
        headers: receiptToken ? { "X-Order-Receipt": receiptToken } : undefined,
      }),
    create: (orderInput: {
      customer: { name: string; email: string; phone: string };
      items: Array<{ productId: string; quantity: number; finish?: string; size?: string }>;
      shippingAddress: { name: string; phone: string; street: string; city: string; state: string; pincode: string; country: string };
      couponCode?: string;
      paymentMethod: string;
      notes?: string;
      idempotencyKey?: string;
    }) =>
      apiFetch<Order>("orders", {
        method: "POST",
        body: JSON.stringify(orderInput),
      }),
  },

  payments: {
    createIntent: (orderId: string, receiptToken?: string) =>
      apiFetch<{
        orderId: string;
        razorpayOrderId: string;
        amount: number;
        amountInPaise: number;
        currency: "INR";
        keyId: string;
        reused?: boolean;
      }>("payments/create-intent", {
        method: "POST",
        headers: receiptToken ? { "X-Order-Receipt": receiptToken } : undefined,
        body: JSON.stringify({ orderId }),
      }),
    verify: (
      payload: {
        orderId: string;
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
        amountInPaise?: number;
        currency?: "INR";
      },
      receiptToken?: string
    ) =>
      apiFetch<{
        orderId: string;
        paymentId?: string;
        paymentStatus?: string;
        alreadyVerified?: boolean;
      }>("payments/verify", {
        method: "POST",
        headers: receiptToken ? { "X-Order-Receipt": receiptToken } : undefined,
        body: JSON.stringify(payload),
      }),
  },

  location: {
    lookupPincode: (pincode: string, signal?: AbortSignal) =>
      apiFetch<PincodeLookupResult>(
        `location/pincode?pincode=${encodeURIComponent(pincode)}`,
        { cache: "no-store", signal }
      ),
    reverseGeocode: (latitude: number, longitude: number, signal?: AbortSignal) =>
      apiFetch<ReverseGeocodeSuggestion>("location/reverse-geocode", {
        method: "POST",
        body: JSON.stringify({ latitude, longitude }),
        signal,
      }),
  },
};
