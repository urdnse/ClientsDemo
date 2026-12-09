import { prisma } from "@/server/db/prisma";
import { DomainError } from "@/server/errors/domainError";
import { OrderService } from "@/server/services/orderService";
import { authorizeOrderAccess } from "@/server/services/orderAuthorization";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateOrderStatusUpdateInput } from "@/server/validation/apiValidation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Order ID is required" }, 400, request);
    }

    const order = await OrderService.getOrder(cleanId);
    if (!order) {
      return jsonResponse(
        { success: false, error: `Order '${cleanId}' not found` },
        404,
        request
      );
    }

    const orderOwner = await prisma.order.findUnique({
      where: { id: order.id },
      select: { userId: true },
    });

    const access = await authorizeOrderAccess(request, {
      id: order.id,
      userId: orderOwner?.userId ?? null,
      customerEmail: order.customer.email,
    });

    if (!access.authorized) {
      return jsonResponse({ success: false, error: access.error }, access.status, request);
    }

    if (
      (access.actor === "admin" || access.actor === "staff") &&
      order.paymentStatus === "paid"
    ) {
      const adminOrder = await OrderService.getOrder(cleanId, { includeCodAudit: true });
      return jsonResponse({ success: true, data: adminOrder ?? order }, 200, request);
    }

    return jsonResponse({ success: true, data: order }, 200, request);
  } catch (error) {
    return safeApiError("GET /api/v1/orders/[id]", error, "Failed to load order", 500, request);
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "orders:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Order ID is required" }, 400, request);
    }

    const body = await request.json().catch(() => null);
    const validated = validateOrderStatusUpdateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const updated = await OrderService.updateOrderStatus(
      cleanId,
      validated.data.status,
      validated.data.courier,
      auth.user.email,
      {
        clearTrackingUrl: validated.data.clearTrackingUrl,
        clearTracking: validated.data.clearTracking,
      }
    );
    if (!updated) {
      return jsonResponse(
        { success: false, error: `Order '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: validated.data.status
          ? `Order '${cleanId}' status updated to '${updated.orderStatus}'`
          : `Order '${cleanId}' tracking details updated`,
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
      "PATCH /api/v1/orders/[id]",
      error,
      "Failed to update order status",
      500,
      request
    );
  }
}
