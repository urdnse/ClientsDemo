import { DomainError } from "@/server/errors/domainError";
import { CouponService } from "@/server/services/couponService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  validateCouponDefinitionInput,
  validateCouponQueryParams,
} from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "coupons:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { searchParams } = new URL(request.url);
    const queryCheck = validateCouponQueryParams(searchParams);
    if (!queryCheck.valid) {
      return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
    }

    const result = await CouponService.listCouponsPaginated(queryCheck.data);
    return jsonResponse(
      {
        success: true,
        data: result.coupons,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/coupons", error, "Failed to load coupons", 500, request);
  }
}

export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "coupons:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateCouponDefinitionInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const created = await CouponService.createCoupon(validated.data);
    return jsonResponse(
      {
        success: true,
        message: "Coupon created successfully",
        data: created,
      },
      201,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/coupons", error, "Failed to create coupon", 500, request);
  }
}
