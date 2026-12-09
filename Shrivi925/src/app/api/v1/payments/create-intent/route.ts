import { prisma } from "@/server/db/prisma";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { authorizeOrderAccess } from "@/server/services/orderAuthorization";
import { RazorpayConfigError } from "@/server/payments/razorpayConfig";
import { PaymentService, PaymentServiceError } from "@/server/services/paymentService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";

    if (!orderId) {
      return jsonResponse(
        { success: false, error: "orderId is required to generate payment order" },
        400,
        request
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, userId: true, customerEmail: true },
    });

    if (!order) {
      return jsonResponse(
        { success: false, error: `Order '${orderId}' not found` },
        404,
        request
      );
    }

    const access = await authorizeOrderAccess(request, {
      id: order.id,
      userId: order.userId,
      customerEmail: order.customerEmail,
    });

    if (!access.authorized) {
      return jsonResponse({ success: false, error: access.error }, access.status, request);
    }

    const rzpOrder = await PaymentService.createRazorpayOrder(order.id);

    return jsonResponse(
      {
        success: true,
        data: rzpOrder,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof RazorpayConfigError) {
      return jsonResponse(
        { success: false, code: error.code, error: error.message },
        error.status,
        request
      );
    }
    if (error instanceof PaymentServiceError) {
      return jsonResponse(
        { success: false, code: error.code, error: error.message },
        error.status,
        request
      );
    }
    return jsonResponse(
      {
        success: false,
        error: "Failed to create payment order due to an unexpected server error.",
      },
      500,
      request
    );
  }
}
