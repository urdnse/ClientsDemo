import { getPermissionsForRole } from "@/server/auth/permissions";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const auth = await requireServerAdminAuth(request, "dashboard:read");
    if (!auth.authorized) {
      return jsonResponse({ success: false, error: auth.error }, auth.status, request);
    }

    return jsonResponse(
      {
        success: true,
        data: {
          user: auth.user,
          permissions: getPermissionsForRole(auth.user.role),
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/admin/auth/me", error, "Failed to verify admin session", 500, request);
  }
}
