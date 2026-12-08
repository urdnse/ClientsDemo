import { CouponService } from "@/server/services/couponService";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  couponRateLimiter,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
import { validateCouponValidationInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = extractTrustedClientIp(request);
    const rateCheck = await couponRateLimiter.check(
      buildScopedRateLimitKey("coupon:ip", ["ip", ip]),
      30,
      10 * 60 * 1000
    );
    if (!rateCheck.allowed) {
      return buildRateLimitErrorResponse(
        rateCheck,
        `Too many coupon validation requests. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
        request
      );
    }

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
