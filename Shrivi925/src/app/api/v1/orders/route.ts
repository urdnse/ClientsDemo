import { OrderService } from "@/server/services/orderService";
import { assertJwtConfigured, generateOrderReceiptToken } from "@/server/auth/tokens";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { attachOrderReceiptCookie, handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const user = authenticateRequest(request);

  if (user && requireRole(user, ["admin", "staff"])) {
    const orders = await OrderService.listOrders();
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

  // If customer token, query only this customer's orders directly
  if (user) {
    const customerOrders = await OrderService.listCustomerOrders(user.email);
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
    assertJwtConfigured();
    const authUser = authenticateRequest(request);
    const body = await request.json();

    // Enforce authenticated customer identity when signed in so orders bind strictly to the verified user
    const payload = authUser
      ? {
          ...body,
          customer: {
            ...body?.customer,
            email: authUser.email,
            name: body?.customer?.name || authUser.name,
          },
        }
      : body;

    const result = await OrderService.createOrder(payload);

    if (result.error || !result.order) {
      return jsonResponse(
        { success: false, error: result.error || "Order placement failed" },
        400,
        request
      );
    }

    const receiptToken = generateOrderReceiptToken(
      result.order.id,
      result.order.customer.email
    );

    const response = jsonResponse(
      {
        success: true,
        message: "Order placed successfully",
        data: result.order,
        receiptToken,
      },
      201,
      request
    );
    return attachOrderReceiptCookie(response, receiptToken, request);
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Order placement failed", details: String(error) },
      500,
      request
    );
  }
}
