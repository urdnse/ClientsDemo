import { OrderService } from "@/server/services/orderService";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const user = authenticateRequest(request);
  // Storefront and Admin can list orders; admin sees all, customers see their own
  const orders = await OrderService.listOrders();

  if (user && requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      {
        success: true,
        data: orders,
        meta: { total: orders.length },
      },
      200,
      request
    );
  }

  // If customer token, filter by customer email
  if (user) {
    const customerOrders = orders.filter(
      (o) => o.customer.email.toLowerCase() === user.email.toLowerCase()
    );
    return jsonResponse(
      {
        success: true,
        data: customerOrders,
        meta: { total: customerOrders.length },
      },
      200,
      request
    );
  }

  // Public/Unauthenticated call gets 401
  return jsonResponse(
    { success: false, error: "Unauthorized: Please provide bearer token" },
    401,
    request
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await OrderService.createOrder(body);

    if (result.error) {
      return jsonResponse(
        { success: false, error: result.error },
        400,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Order placed successfully",
        data: result.order,
      },
      201,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Order placement failed", details: String(error) },
      500,
      request
    );
  }
}
