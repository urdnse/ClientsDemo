import { DomainError } from "@/server/errors/domainError";
import { CouponService } from "@/server/services/couponService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateCouponUpdateInput } from "@/server/validation/apiValidation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "coupons:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Coupon identifier is required" }, 400, request);
    }

    const coupon = await CouponService.getCoupon(cleanId);
    if (!coupon) {
      return jsonResponse({ success: false, error: `Coupon '${cleanId}' not found` }, 404, request);
    }

    return jsonResponse({ success: true, data: coupon }, 200, request);
  } catch (error) {
    return safeApiError("GET /api/v1/coupons/[id]", error, "Failed to fetch coupon", 500, request);
  }
}

async function handleCouponUpdate(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "coupons:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Coupon identifier is required" }, 400, request);
    }

    const body = await request.json().catch(() => null);
    const validated = validateCouponUpdateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const updated = await CouponService.updateCoupon(cleanId, validated.data);
    if (!updated) {
      return jsonResponse({ success: false, error: `Coupon '${cleanId}' not found` }, 404, request);
    }

    return jsonResponse(
      {
        success: true,
        message: "Coupon updated successfully",
        data: updated,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("UPDATE /api/v1/coupons/[id]", error, "Failed to update coupon", 500, request);
  }
}

export async function PATCH(request: Request, context: RouteParams) {
  return handleCouponUpdate(request, context);
}

export async function PUT(request: Request, context: RouteParams) {
  return handleCouponUpdate(request, context);
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "coupons:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Coupon identifier is required" }, 400, request);
    }

    const result = await CouponService.deleteOrDeactivateCoupon(cleanId);
    if (!result) {
      return jsonResponse({ success: false, error: `Coupon '${cleanId}' not found` }, 404, request);
    }

    return jsonResponse(
      {
        success: true,
        message:
          result.action === "deactivated"
            ? "Coupon deactivated because it is referenced by orders or previous usage"
            : "Coupon deleted permanently",
        data: result,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("DELETE /api/v1/coupons/[id]", error, "Failed to delete coupon", 500, request);
  }
}
