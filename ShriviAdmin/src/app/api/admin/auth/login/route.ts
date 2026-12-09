import { NextResponse } from "next/server";
import {
  createSignedBffClientIpHeaders,
  parsePositiveRetryAfterSeconds,
} from "@/lib/client-ip";
import {
  ADMIN_SESSION_TTL_SECONDS,
  attachAdminSessionCookie,
  getBackendApiBase,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const signedClientIpHeaders = createSignedBffClientIpHeaders({
      request,
      method: "POST",
      path: "/api/v1/admin/auth/login",
    });

    const upstream = await fetch(`${getBackendApiBase()}/admin/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Type": "shrivi-admin-bff",
        ...signedClientIpHeaders,
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const json = await upstream.json().catch(() => null);

    if (!upstream.ok || !json?.success || !json?.data?.token || !json?.data?.user) {
      const status = upstream.status >= 400 ? upstream.status : 401;
      const retryAfter =
        status === 429
          ? parsePositiveRetryAfterSeconds(upstream.headers.get("retry-after"), json?.retryAfter)
          : null;

      const errorResponse = NextResponse.json(
        {
          success: false,
          error:
            typeof json?.error === "string" && json.error.trim()
              ? json.error
              : status === 429
              ? "Too many failed login attempts. Please try again shortly."
              : "Authentication failed.",
          ...(retryAfter !== null ? { retryAfter } : {}),
        },
        { status }
      );

      if (retryAfter !== null) {
        errorResponse.headers.set("Retry-After", String(retryAfter));
      }

      return errorResponse;
    }

    const role = json.data.user.role;
    if (role !== "admin" && role !== "staff") {
      return NextResponse.json(
        { success: false, error: "Forbidden: Administrator or staff privileges required." },
        { status: 403 }
      );
    }

    // Store token strictly inside an HttpOnly cookie; never return raw JWT to browser JS
    const response = NextResponse.json(
      {
        success: true,
        message: "Signed in successfully",
        data: {
          user: json.data.user,
          permissions: json.data.permissions || [],
        },
      },
      { status: 200 }
    );

    const ttl =
      typeof json.data.expiresIn === "number" && json.data.expiresIn > 0
        ? json.data.expiresIn
        : ADMIN_SESSION_TTL_SECONDS;

    return attachAdminSessionCookie(response, json.data.token, request, ttl);
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to authenticate with SHRIVI backend." },
      { status: 502 }
    );
  }
}
