import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { resolveExternalRedirectUrl } from "@/lib/request-origin";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminSessionCookie,
  getBackendApiBase,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

function externalRedirect(request: Request, pathWithQuery: string): NextResponse {
  return NextResponse.redirect(
    resolveExternalRedirectUrl(request, pathWithQuery),
    307
  );
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!token) {
      return externalRedirect(request, "/login");
    }

    const upstream = await fetch(`${getBackendApiBase()}/admin/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Client-Type": "shrivi-admin-bff",
      },
      cache: "no-store",
    });

    // Only clear shrivi_admin_session when the backend explicitly confirms it is invalid/revoked/forbidden
    if (upstream.status === 401 || upstream.status === 403) {
      const res = externalRedirect(request, "/login?reason=session_expired");
      return clearAdminSessionCookie(res, request);
    }

    // Preserve active sessions against forced-logout GET requests
    if (upstream.ok) {
      const json = await upstream.json().catch(() => null);
      const role = json?.data?.user?.role;
      if (json?.success && (role === "admin" || role === "staff")) {
        return externalRedirect(request, "/dashboard");
      }
      const res = externalRedirect(request, "/login?reason=session_expired");
      return clearAdminSessionCookie(res, request);
    }

    // Fail closed without deleting cookies on transient backend/DB outages (503/502)
    return externalRedirect(request, "/login?reason=unavailable");
  } catch {
    return externalRedirect(request, "/login?reason=unavailable");
  }
}
