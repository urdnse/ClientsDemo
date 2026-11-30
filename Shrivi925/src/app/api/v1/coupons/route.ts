import { CouponService } from "@/server/services/couponService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const coupons = await CouponService.listCoupons();
  return jsonResponse(
    {
      success: true,
      data: coupons,
      meta: { total: coupons.length },
    },
    200,
    request
  );
}
