import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminSessionCookie,
  getBackendApiBase,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: No active admin session." },
        { status: 401 }
      );
    }

    const upstream = await fetch(`${getBackendApiBase()}/admin/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Client-Type": "shrivi-admin-bff",
      },
      cache: "no-store",
    });

    const json = await upstream.json().catch(() => null);

    if (upstream.status === 503) {
      return NextResponse.json(
        { success: false, error: json?.error || "Session verification temporarily unavailable." },
        { status: 503 }
      );
    }

    if (!upstream.ok || !json?.success || !json?.data?.user) {
      const res = NextResponse.json(
        { success: false, error: json?.error || "Session invalid or expired." },
        { status: upstream.status === 403 ? 403 : 401 }
      );
      return clearAdminSessionCookie(res, request);
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          user: json.data.user,
          permissions: json.data.permissions || [],
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to verify session." },
      { status: 502 }
    );
  }
}
