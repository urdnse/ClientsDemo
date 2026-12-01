import { CouponService } from "@/server/services/couponService";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateCouponValidationInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const validated = validateCouponValidationInput(body);

    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const validation = await CouponService.validateCoupon(
      validated.data.code,
      validated.data.subtotal
    );

    return jsonResponse(
      {
        success: validation.valid,
        data: validation,
      },
      validation.valid ? 200 : 400,
      request
    );
  } catch (error) {
    return safeApiError(
      "POST /api/v1/coupons/validate",
      error,
      "Coupon validation failed",
      500,
      request
    );
  }
}
