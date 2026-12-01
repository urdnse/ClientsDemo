import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminSessionCookie,
  getBackendApiBase,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (token) {
      const upstream = await fetch(`${getBackendApiBase()}/admin/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Client-Type": "shrivi-admin-bff",
        },
        cache: "no-store",
      });

      const json = await upstream.json().catch(() => null);
      if (!upstream.ok || !json?.success) {
        return NextResponse.json(
          {
            success: false,
            error: json?.error || "Unable to complete server-side sign out.",
          },
          { status: upstream.status >= 400 ? upstream.status : 502 }
        );
      }
    }

    const response = NextResponse.json(
      { success: true, message: "Signed out successfully." },
      { status: 200 }
    );
    return clearAdminSessionCookie(response, request);
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to complete server-side sign out." },
      { status: 502 }
    );
  }
}
