import { CouponService } from "@/server/services/couponService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, subtotal } = body;

    if (!code) {
      return jsonResponse(
        { success: false, error: "Coupon code is required" },
        400,
        request
      );
    }

    const validation = await CouponService.validateCoupon(code, Number(subtotal) || 0);

    return jsonResponse(
      {
        success: validation.valid,
        data: validation,
      },
      validation.valid ? 200 : 400,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Coupon validation failed", details: String(error) },
      400,
      request
    );
  }
}
