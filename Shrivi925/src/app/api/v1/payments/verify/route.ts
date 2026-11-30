import { PaymentService } from "@/server/services/paymentService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, paymentId, signature } = body;

    if (!orderId || !paymentId) {
      return jsonResponse(
        { success: false, error: "orderId and paymentId are required" },
        400,
        request
      );
    }

    const verification = PaymentService.verifyPayment(orderId, paymentId, signature);

    return jsonResponse(
      {
        success: verification.success,
        message: verification.message,
      },
      verification.success ? 200 : 400,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Payment verification failed", details: String(error) },
      500,
      request
    );
  }
}
