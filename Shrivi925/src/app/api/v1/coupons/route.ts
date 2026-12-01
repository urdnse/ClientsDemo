import { CouponService } from "@/server/services/couponService";
import { requireAuthorizedRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = requireAuthorizedRole(request, ["admin", "staff"]);
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const coupons = await CouponService.listCoupons(true);
    return jsonResponse(
      {
        success: true,
        data: coupons,
        meta: { total: coupons.length },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/coupons", error, "Failed to load coupons", 500, request);
  }
}
