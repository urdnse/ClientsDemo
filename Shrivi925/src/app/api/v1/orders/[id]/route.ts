import { OrderService } from "@/server/services/orderService";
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

  // Security & Privacy Enforcement: Prevent unauthorized customers from viewing other orders
  const user = authenticateRequest(request);

  if (user) {
    // Admin and staff can view any order
    if (requireRole(user, ["admin", "staff"])) {
      return jsonResponse({ success: true, data: order }, 200, request);
    }

    // Customer can only view their own order
    if (
      user.email.toLowerCase() === order.customer.email.toLowerCase() ||
      user.userId === order.customer.id
    ) {
      return jsonResponse({ success: true, data: order }, 200, request);
    }

    return jsonResponse(
      { success: false, error: "Forbidden: You are not authorized to view this order manifest" },
      403,
      request
    );
  }

  // Unauthenticated requests: require customerEmail query param matching order email
  const { searchParams } = new URL(request.url);
  const emailParam = searchParams.get("email");

  if (emailParam && emailParam.toLowerCase().trim() === order.customer.email.toLowerCase()) {
    return jsonResponse({ success: true, data: order }, 200, request);
  }

  return jsonResponse(
    {
      success: false,
      error: "Unauthorized: Please provide bearer token or verified email parameter to view order",
    },
    401,
    request
  );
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
