import { DomainError } from "@/server/errors/domainError";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { SilverPricingService } from "@/server/services/silverPricingService";
import { validateSilverRateUpdateInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

/**
 * Authenticated Admin/Staff read endpoint for current silver market rate configuration.
 * Never returns fabricated/hardcoded defaults if no rate has been configured yet.
 */
export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "products:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const current = await SilverPricingService.getCurrentSilverRate();
    return jsonResponse(
      {
        success: true,
        data: current,
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "GET /api/v1/admin/silver-rate",
      error,
      "Failed to fetch current silver market rate",
      500,
      request
    );
  }
}

/**
 * ADMIN-only endpoint to manually update the active market silver rate.
 * Updates SilverRateConfig without mutating product reference silver rates or historical orders.
 */
export async function PUT(request: Request) {
  const auth = await requireServerAdminAuth(request, "settings:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  if (auth.user.role !== "admin") {
    return jsonResponse(
      { success: false, error: "Forbidden: Administrator privileges required" },
      403,
      request
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateSilverRateUpdateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const updated = await SilverPricingService.updateSilverRate({
      ...validated.data,
      updatedBy: auth.user.email,
    });

    return jsonResponse(
      {
        success: true,
        message: "Silver market rate updated successfully",
        data: updated,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError(
      "PUT /api/v1/admin/silver-rate",
      error,
      "Failed to update silver market rate",
      500,
      request
    );
  }
}
