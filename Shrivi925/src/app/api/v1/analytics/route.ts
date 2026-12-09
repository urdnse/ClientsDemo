import { AnalyticsService } from "@/server/services/analyticsService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateAnalyticsQuery } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

/**
 * ADMIN-only read-only analytics endpoint (`analytics:read`).
 * STAFF receives 403. Date ranges and daily trends use UTC boundaries consistently.
 */
export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "analytics:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const queryCheck = validateAnalyticsQuery(new URL(request.url).searchParams);
    if (!queryCheck.valid) {
      return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
    }

    const report = await AnalyticsService.getAnalytics(queryCheck.data.range);

    return jsonResponse(
      {
        success: true,
        data: report,
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "GET /api/v1/analytics",
      error,
      "Failed to compute analytics metrics",
      500,
      request
    );
  }
}
