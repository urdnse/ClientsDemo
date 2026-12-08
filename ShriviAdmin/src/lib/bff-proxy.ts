import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { parsePositiveRetryAfterSeconds } from "@/lib/client-ip";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminSessionCookie,
  getBackendApiBase,
} from "@/lib/server-auth";

export const ALLOWED_BFF_ROUTES = {
  products: {
    path: "/products",
    hasId: false,
    methods: ["GET", "POST"] as const,
    queryParams: ["category", "status", "search", "page", "limit"] as const,
  },
  "products/[id]": {
    path: "/products",
    hasId: true,
    methods: ["GET", "PUT", "DELETE"] as const,
    queryParams: [] as const,
  },
  categories: {
    path: "/categories",
    methodPaths: { GET: "/admin/categories", POST: "/categories" } as Record<
      string,
      string
    >,
    hasId: false,
    methods: ["GET", "POST"] as const,
    queryParams: [] as const,
  },
  "categories/[id]": {
    path: "/categories",
    hasId: true,
    methods: ["GET", "PUT", "DELETE"] as const,
    queryParams: [] as const,
  },
  inventory: {
    path: "/inventory",
    hasId: false,
    methods: ["GET", "POST"] as const,
    queryParams: [] as const,
  },
  orders: {
    path: "/orders",
    hasId: false,
    methods: ["GET"] as const,
    queryParams: ["status", "search", "page", "limit"] as const,
  },
  "orders/[id]": {
    path: "/orders",
    hasId: true,
    methods: ["GET", "PATCH"] as const,
    queryParams: [] as const,
  },
  "orders/[id]/confirm-cod-payment": {
    path: "/orders",
    subPath: "/confirm-cod-payment",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  customers: {
    path: "/customers",
    hasId: false,
    methods: ["GET"] as const,
    queryParams: ["search", "tier", "page", "limit"] as const,
  },
  coupons: {
    path: "/coupons",
    hasId: false,
    methods: ["GET", "POST"] as const,
    queryParams: ["search", "status", "page", "limit"] as const,
  },
  payments: {
    path: "/payments",
    hasId: false,
    methods: ["GET"] as const,
    queryParams: ["search", "status", "gateway", "dateFrom", "dateTo", "page", "limit"] as const,
  },
  analytics: {
    path: "/analytics",
    hasId: false,
    methods: ["GET"] as const,
    queryParams: ["range"] as const,
  },
  settings: {
    path: "/settings",
    hasId: false,
    methods: ["GET"] as const,
    queryParams: [] as const,
  },
  "silver-rate": {
    path: "/admin/silver-rate",
    hasId: false,
    methods: ["GET", "PUT"] as const,
    queryParams: [] as const,
  },
  "silver-rate/preview": {
    path: "/admin/silver-rate/preview",
    hasId: false,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "auth/change-password": {
    path: "/admin/auth/change-password",
    hasId: false,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "coupons/[id]": {
    path: "/coupons",
    hasId: true,
    methods: ["GET", "PUT", "PATCH", "DELETE"] as const,
    queryParams: [] as const,
  },
  "uploads/sign": {
    path: "/uploads/sign",
    hasId: false,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "uploads/verify": {
    path: "/uploads/verify",
    hasId: false,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches": {
    path: "/admin/bulk-import/batches",
    hasId: false,
    methods: ["GET", "POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]": {
    path: "/admin/bulk-import/batches",
    hasId: true,
    methods: ["GET", "PATCH", "DELETE"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/remap": {
    path: "/admin/bulk-import/batches",
    subPath: "/remap",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/validate": {
    path: "/admin/bulk-import/batches",
    subPath: "/validate",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/execute": {
    path: "/admin/bulk-import/batches",
    subPath: "/execute",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/retry": {
    path: "/admin/bulk-import/batches",
    subPath: "/retry",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/cancel": {
    path: "/admin/bulk-import/batches",
    subPath: "/cancel",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
  "bulk-import/batches/[id]/assets/register": {
    path: "/admin/bulk-import/batches",
    subPath: "/assets/register",
    hasId: true,
    methods: ["POST"] as const,
    queryParams: [] as const,
  },
} as const;

export type BffRouteKey = keyof typeof ALLOWED_BFF_ROUTES;

const SAFE_RESOURCE_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

export function isValidResourceId(id: unknown): id is string {
  return typeof id === "string" && SAFE_RESOURCE_ID_REGEX.test(id);
}

function shouldClearSessionCookie(status: number, errorMessage: unknown): boolean {
  if (status === 401) {
    return true;
  }
  if (status === 403) {
    // Valid STAFF sessions hitting an ADMIN-only endpoint get "Missing required permission".
    // Keep their cookie intact; only clear on role-downgrade/account-level 403 rejections.
    if (
      typeof errorMessage === "string" &&
      errorMessage.includes("Missing required permission")
    ) {
      return false;
    }
    return true;
  }
  return false;
}

export async function proxyAdminRequest(
  request: Request,
  routeKey: BffRouteKey,
  params?: { id?: string }
): Promise<NextResponse> {
  const routeSpec = ALLOWED_BFF_ROUTES[routeKey];
  if (!routeSpec) {
    return NextResponse.json(
      { success: false, error: "Forbidden: Unsupported BFF route." },
      { status: 403 }
    );
  }

  const method = request.method.toUpperCase();
  if (!(routeSpec.methods as readonly string[]).includes(method)) {
    return NextResponse.json(
      { success: false, error: `Method ${method} not allowed.` },
      { status: 405 }
    );
  }

  let upstreamPath: string =
    "methodPaths" in routeSpec && routeSpec.methodPaths[method]
      ? routeSpec.methodPaths[method]
      : routeSpec.path;
  if (routeSpec.hasId) {
    const rawId = params?.id;
    if (!isValidResourceId(rawId)) {
      return NextResponse.json(
        { success: false, error: "Invalid resource identifier." },
        { status: 400 }
      );
    }
    const suffix = "subPath" in routeSpec && routeSpec.subPath ? routeSpec.subPath : "";
    upstreamPath = `${routeSpec.path}/${encodeURIComponent(rawId)}${suffix}`;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: No active admin session." },
      { status: 401 }
    );
  }

  const url = new URL(request.url);
  const filteredQuery = new URLSearchParams();
  for (const key of routeSpec.queryParams) {
    const val = url.searchParams.get(key);
    if (val !== null && val !== "") {
      filteredQuery.set(key, val);
    }
  }
  const queryString = filteredQuery.toString();
  const backendBase = getBackendApiBase().replace(/\/$/, "");
  const targetUrl = `${backendBase}${upstreamPath}${queryString ? `?${queryString}` : ""}`;

  let bodyText: string | undefined;
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      try {
        JSON.parse(rawBody);
      } catch {
        return NextResponse.json(
          { success: false, error: "Invalid JSON request body." },
          { status: 400 }
        );
      }
      bodyText = rawBody;
    }
  }

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Client-Type": "shrivi-admin-bff",
        ...(bodyText !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(bodyText !== undefined ? { body: bodyText } : {}),
      cache: "no-store",
    });

    const rawResponse = await upstream.text();
    let json: Record<string, unknown> | null = null;
    if (rawResponse.length > 0) {
      try {
        json = JSON.parse(rawResponse) as Record<string, unknown>;
      } catch {
        json = null;
      }
    }

    if (upstream.status === 502 || upstream.status === 503 || upstream.status === 504) {
      return NextResponse.json(
        json ?? {
          success: false,
          error: "Backend service temporarily unavailable.",
        },
        { status: upstream.status }
      );
    }

    const payload =
      json ??
      ({
        success: upstream.ok,
        ...(upstream.ok ? {} : { error: "Unexpected response from backend service." }),
      } as Record<string, unknown>);

    const response = NextResponse.json(payload, { status: upstream.status });

    if (upstream.status === 429) {
      const retryAfter = parsePositiveRetryAfterSeconds(
        upstream.headers.get("retry-after"),
        payload.retryAfter
      );
      if (retryAfter !== null) {
        response.headers.set("Retry-After", String(retryAfter));
      }
    }

    if (shouldClearSessionCookie(upstream.status, payload.error)) {
      return clearAdminSessionCookie(response, request);
    }

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to reach backend admin service." },
      { status: 502 }
    );
  }
}

export async function proxyAdminRawPath(
  request: Request,
  upstreamPath: string,
  options: { rawBinaryResponse?: boolean; preserveContentType?: boolean } = {}
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: No active admin session." },
      { status: 401 }
    );
  }

  const backendBase = getBackendApiBase().replace(/\/$/, "");
  const cleanPath = upstreamPath.startsWith("/") ? upstreamPath : `/${upstreamPath}`;
  const targetUrl = `${backendBase}${cleanPath}`;
  const method = request.method.toUpperCase();

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      "X-Client-Type": "shrivi-admin-bff",
    };

    let bodyPayload: BodyInit | undefined;
    if (method === "POST" || method === "PUT" || method === "PATCH") {
      if (options.preserveContentType) {
        const ct = request.headers.get("content-type");
        if (ct) headers["Content-Type"] = ct;
        bodyPayload = await request.arrayBuffer();
      } else {
        const rawBody = await request.text();
        if (rawBody.trim().length > 0) {
          try {
            JSON.parse(rawBody);
          } catch {
            return NextResponse.json(
              { success: false, error: "Invalid JSON request body." },
              { status: 400 }
            );
          }
          headers["Content-Type"] = "application/json";
          bodyPayload = rawBody;
        }
      }
    }

    const upstream = await fetch(targetUrl, {
      method,
      headers,
      ...(bodyPayload !== undefined ? { body: bodyPayload } : {}),
      cache: "no-store",
    });

    if (options.rawBinaryResponse && upstream.ok) {
      const buf = await upstream.arrayBuffer();
      const ct = upstream.headers.get("content-type") || "application/octet-stream";
      return new NextResponse(buf, {
        status: upstream.status,
        headers: {
          "Content-Type": ct,
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const rawResponse = await upstream.text();
    let json: Record<string, unknown> | null = null;
    if (rawResponse.length > 0) {
      try {
        json = JSON.parse(rawResponse) as Record<string, unknown>;
      } catch {
        json = null;
      }
    }

    const payload =
      json ??
      ({
        success: upstream.ok,
        ...(upstream.ok ? {} : { error: "Unexpected response from backend service." }),
      } as Record<string, unknown>);

    const response = NextResponse.json(payload, { status: upstream.status });
    if (shouldClearSessionCookie(upstream.status, payload.error)) {
      return clearAdminSessionCookie(response, request);
    }
    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to reach backend admin service." },
      { status: 502 }
    );
  }
}
