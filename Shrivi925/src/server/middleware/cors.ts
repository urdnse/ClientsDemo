/**
 * SHRIVI Server Middleware - Explicit CORS Allowlist, Safe Errors & Cookies
 *
 * Strictly enforces an explicit origin allowlist, never reflects arbitrary Origin headers,
 * and never combines wildcard origins with credentials.
 */

import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

const PRODUCTION_STOREFRONT_ORIGINS = [
  "https://www.shrivi.shop",
  "https://shrivi.shop",
  // Temporary transition compatibility while cutting over from legacy domain
  "https://shrivi.bringx.bond",
];
const DEV_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

function parseOrigin(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "*" || trimmed.toLowerCase() === "null") {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getAllowedOrigins(): string[] {
  const allowed = new Set<string>(PRODUCTION_STOREFRONT_ORIGINS);

  const configuredStorefrontOrigin = parseOrigin(process.env.STOREFRONT_ORIGIN);
  if (configuredStorefrontOrigin) {
    allowed.add(configuredStorefrontOrigin);
  }

  const configuredAdminOrigin = parseOrigin(process.env.ADMIN_ORIGIN);
  if (configuredAdminOrigin) {
    allowed.add(configuredAdminOrigin);
  }

  if (process.env.NODE_ENV !== "production") {
    for (const devOrigin of DEV_ALLOWED_ORIGINS) {
      allowed.add(devOrigin);
    }
  }

  return Array.from(allowed);
}

export function resolveAllowedOrigin(requestOrigin?: string | null): string | null {
  const parsed = parseOrigin(requestOrigin);
  if (!parsed) return null;
  const allowlist = getAllowedOrigins();
  return allowlist.includes(parsed) ? parsed : null;
}

export function getCorsHeaders(requestOrigin?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: "Origin",
  };

  const allowedOrigin = resolveAllowedOrigin(requestOrigin);
  if (!allowedOrigin) {
    return headers;
  }

  return {
    ...headers,
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Requested-With, X-Client-Type, X-App-Version, X-Order-Receipt",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleOptions(request: Request): NextResponse {
  const origin = request.headers.get("origin");
  if (origin && !resolveAllowedOrigin(origin)) {
    return NextResponse.json(
      { success: false, error: "Origin not allowed" },
      { status: 403, headers: { Vary: "Origin" } }
    );
  }

  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export function jsonResponse<T>(
  data: T,
  status = 200,
  request?: Request
): NextResponse {
  const origin = request?.headers.get("origin");
  return NextResponse.json(data, {
    status,
    headers: {
      ...getCorsHeaders(origin),
      "Content-Type": "application/json",
    },
  });
}

export function safeApiError(
  context: string,
  error: unknown,
  fallbackMessage: string,
  status = 500,
  request?: Request
): NextResponse {
  const prismaCode =
    error instanceof Prisma.PrismaClientKnownRequestError
      ? error.code
      : typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : null;

  console.error(`[API_ERROR] ${context}`, {
    name: error instanceof Error ? error.name : typeof error,
    code: prismaCode,
    message: error instanceof Error ? error.message.slice(0, 300) : "Unexpected error",
  });

  if (prismaCode === "P2002") {
    return jsonResponse(
      { success: false, error: "A record with this unique identifier already exists." },
      409,
      request
    );
  }

  if (prismaCode === "P2025") {
    return jsonResponse(
      { success: false, error: "Requested record could not be found." },
      404,
      request
    );
  }

  return jsonResponse({ success: false, error: fallbackMessage }, status, request);
}

function isSecureRequest(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  return request.url.startsWith("https://");
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  request?: Request,
  maxAgeSeconds = 86400 * 7
): NextResponse {
  response.cookies.set("shrivi_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureRequest(request),
    maxAge: maxAgeSeconds,
  });
  return response;
}

export function clearSessionCookie(
  response: NextResponse,
  request?: Request
): NextResponse {
  response.cookies.set("shrivi_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureRequest(request),
    maxAge: 0,
  });
  return response;
}

export function attachAdminSessionCookie(
  response: NextResponse,
  token: string,
  request?: Request,
  maxAgeSeconds = 8 * 60 * 60
): NextResponse {
  response.cookies.set("shrivi_admin_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureRequest(request),
    maxAge: maxAgeSeconds,
  });
  return response;
}

export function clearAdminSessionCookie(
  response: NextResponse,
  request?: Request
): NextResponse {
  response.cookies.set("shrivi_admin_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureRequest(request),
    maxAge: 0,
  });
  return response;
}

export function attachOrderReceiptCookie(
  response: NextResponse,
  receiptToken: string,
  request?: Request,
  maxAgeSeconds = 86400 * 7
): NextResponse {
  response.cookies.set("shrivi_order_receipt", receiptToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureRequest(request),
    maxAge: maxAgeSeconds,
  });
  return response;
}
