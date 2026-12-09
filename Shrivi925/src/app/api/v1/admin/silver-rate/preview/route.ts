import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  normalizeDecimalRateNumber,
  SilverPricingService,
} from "@/server/services/silverPricingService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

/**
 * Authenticated Admin/Staff dynamic silver price preview endpoint backed directly by
 * SilverPricingService so admin UI previews never duplicate pricing math client-side.
 */
export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "products:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return jsonResponse({ success: false, error: "Invalid preview payload." }, 400, request);
    }

    const rawDefault = Number(body.defaultPrice);
    if (!Number.isFinite(rawDefault) || rawDefault <= 0) {
      return jsonResponse(
        { success: false, error: "defaultPrice must be a positive number." },
        400,
        request
      );
    }

    const matchSilverPrice = Boolean(body.matchSilverPrice);
    const refRate =
      body.referenceSilverRate === undefined ||
      body.referenceSilverRate === null ||
      body.referenceSilverRate === ""
        ? null
        : normalizeDecimalRateNumber(body.referenceSilverRate as number | string);

    const preview = await SilverPricingService.previewProductPrice({
      defaultPrice: Math.round(rawDefault),
      matchSilverPrice,
      referenceSilverRate: refRate,
    });

    return jsonResponse({ success: true, data: preview }, 200, request);
  } catch (error) {
    return safeApiError(
      "POST /api/v1/admin/silver-rate/preview",
      error,
      "Failed to calculate silver price preview",
      500,
      request
    );
  }
}
