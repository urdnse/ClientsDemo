import { PaymentService } from "@/server/services/paymentService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return jsonResponse(
        { success: false, error: "orderId is required to generate payment order" },
        400,
        request
      );
    }

    const rzpOrder = await PaymentService.createRazorpayOrder(orderId);

    return jsonResponse(
      {
        success: true,
        data: rzpOrder,
      },
      200,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Failed to create payment order", details: String(error) },
      500,
      request
    );
  }
}
