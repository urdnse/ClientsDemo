import { PaymentService } from "@/server/services/paymentService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, amount } = body;

    if (!orderId || !amount) {
      return jsonResponse(
        { success: false, error: "orderId and amount are required" },
        400,
        request
      );
    }

    const intent = PaymentService.createIntent(orderId, Number(amount));

    return jsonResponse(
      {
        success: true,
        data: intent,
      },
      201,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Failed to initialize payment", details: String(error) },
      500,
      request
    );
  }
}
