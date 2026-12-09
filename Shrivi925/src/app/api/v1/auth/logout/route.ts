import { revokePersistentCustomerSession } from "@/server/auth/customerSessions";
import { revokeToken, verifyToken } from "@/server/auth/tokens";
import { extractAuthToken } from "@/server/middleware/auth";
import { clearSessionCookie, handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  const token = extractAuthToken(request);
  const payload = token ? verifyToken(token) : null;

  if (token && payload) {
    try {
      await revokePersistentCustomerSession(payload.jti, payload.sub);
      revokeToken(token);
    } catch (error) {
      console.error("[CUSTOMER_LOGOUT_FAIL_CLOSED]", {
        message: error instanceof Error ? error.message : "Unable to revoke customer session",
      });
      return jsonResponse(
        {
          success: false,
          error: "Service unavailable: Unable to revoke customer session",
        },
        503,
        request
      );
    }
  } else if (token) {
    revokeToken(token);
  }

  const response = jsonResponse(
    {
      success: true,
      message: "Signed out successfully",
    },
    200,
    request
  );
  return clearSessionCookie(response, request);
}
