import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { AdminPermission, AdminRole } from "./permissions";

export const ADMIN_SESSION_COOKIE = "shrivi_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  phone?: string;
  createdAt?: string;
}

export interface AdminSessionData {
  user: AdminSessionUser;
  permissions: AdminPermission[];
}

export function getBackendApiBase(): string {
  const raw =
    process.env.SHRIVI_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:3000/api/v1";
  return raw.replace(/\/$/, "");
}

function isSecureCookieContext(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  return request.url.startsWith("https://");
}

export function attachAdminSessionCookie(
  response: NextResponse,
  token: string,
  request?: Request,
  maxAge = ADMIN_SESSION_TTL_SECONDS
): NextResponse {
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureCookieContext(request),
    maxAge,
  });
  return response;
}

export function clearAdminSessionCookie(
  response: NextResponse,
  request?: Request
): NextResponse {
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isSecureCookieContext(request),
    maxAge: 0,
  });
  return response;
}

export type ServerAdminSessionResult =
  | { status: "authenticated"; data: AdminSessionData }
  | { status: "unauthenticated" }
  | { status: "invalid"; reason: "revoked_or_expired" | "forbidden" }
  | { status: "unavailable" };

export async function getServerAdminSessionResult(): Promise<ServerAdminSessionResult> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!token) {
      return { status: "unauthenticated" };
    }

    const res = await fetch(`${getBackendApiBase()}/admin/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Client-Type": "shrivi-admin-bff",
      },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      return {
        status: "invalid",
        reason: res.status === 403 ? "forbidden" : "revoked_or_expired",
      };
    }

    if (!res.ok) {
      return { status: "unavailable" };
    }

    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: AdminSessionData;
    } | null;

    if (!json?.success || !json.data?.user) {
      return { status: "invalid", reason: "revoked_or_expired" };
    }

    const role = json.data.user.role;
    if (role !== "admin" && role !== "staff") {
      return { status: "invalid", reason: "forbidden" };
    }

    return { status: "authenticated", data: json.data };
  } catch {
    return { status: "unavailable" };
  }
}

export async function getServerAdminSession(): Promise<AdminSessionData | null> {
  const result = await getServerAdminSessionResult();
  return result.status === "authenticated" ? result.data : null;
}
