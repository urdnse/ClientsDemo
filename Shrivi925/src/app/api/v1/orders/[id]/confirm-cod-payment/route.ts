import { DomainError } from "@/server/errors/domainError";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { OrderService } from "@/server/services/orderService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "payments:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  if (auth.user.role !== "admin") {
    return jsonResponse(
      { success: false, error: "Forbidden: Only ADMIN users can confirm COD payment collection." },
      403,
      request
    );
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Order ID is required" }, 400, request);
    }

    const result = await OrderService.confirmCodPaymentCollected(cleanId, {
      userId: auth.user.id,
      email: auth.user.email,
      role: auth.user.role,
    });

    if (!result) {
      return jsonResponse(
        { success: false, error: `Order '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: `COD payment collection confirmed for Order '${cleanId}'. Payment status is now PAID.`,
        data: result.order,
        audit: result.audit,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError(
      "POST /api/v1/orders/[id]/confirm-cod-payment",
      error,
      "Failed to confirm COD payment collection",
      500,
      request
    );
  }
}
