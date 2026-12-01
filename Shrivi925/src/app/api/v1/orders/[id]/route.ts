import { OrderService } from "@/server/services/orderService";
import { authorizeOrderAccess } from "@/server/services/orderAuthorization";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const order = await OrderService.getOrder(id);

  if (!order) {
    return jsonResponse(
      { success: false, error: `Order '${id}' not found` },
      404,
      request
    );
  }

  const access = authorizeOrderAccess(request, {
    id: order.id,
    customerEmail: order.customer.email,
  });

  if (!access.authorized) {
    return jsonResponse({ success: false, error: access.error }, access.status, request);
  }

  return jsonResponse({ success: true, data: order }, 200, request);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Admin or staff credentials required" },
      403,
      request
    );
  }

  const { id } = await params;
  try {
    const body = await request.json();
    const { status, courier } = body;

    if (!status) {
      return jsonResponse(
        { success: false, error: "New order status is required" },
        400,
        request
      );
    }

    const updated = await OrderService.updateOrderStatus(id, status, courier);
    if (!updated) {
      return jsonResponse(
        { success: false, error: `Order '${id}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: `Order '${id}' status updated to '${status}'`,
        data: updated,
      },
      200,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Failed to update order status", details: String(error) },
      400,
      request
    );
  }
}
