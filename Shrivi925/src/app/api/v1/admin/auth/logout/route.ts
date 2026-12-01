import { revokePersistentAdminSession } from "@/server/auth/adminSessions";
import { verifyAdminToken } from "@/server/auth/tokens";
import { extractAdminAuthToken } from "@/server/middleware/auth";
import { clearAdminSessionCookie, handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  const token = extractAdminAuthToken(request);
  const payload = token ? verifyAdminToken(token) : null;

  if (payload) {
    try {
      await revokePersistentAdminSession(payload.jti, payload.sub);
    } catch (error) {
      console.error("[ADMIN_LOGOUT_FAIL_CLOSED]", {
        message: error instanceof Error ? error.message : "Unable to revoke admin session",
      });
      return jsonResponse(
        {
          success: false,
          error: "Service unavailable: Unable to revoke admin session",
        },
        503,
        request
      );
    }
  }

  const response = jsonResponse(
    {
      success: true,
      message: "Admin signed out successfully",
    },
    200,
    request
  );
  return clearAdminSessionCookie(response, request);
}
