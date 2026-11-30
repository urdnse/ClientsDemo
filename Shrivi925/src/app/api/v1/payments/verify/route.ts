import { PaymentService } from "@/server/services/paymentService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!orderId || !razorpayPaymentId) {
      return jsonResponse(
        { success: false, error: "orderId and razorpayPaymentId are required" },
        400,
        request
      );
    }

    const verification = await PaymentService.verifyPaymentSignature({
      orderId,
      razorpayOrderId: razorpayOrderId || `order_${orderId}`,
      razorpayPaymentId,
      razorpaySignature: razorpaySignature || "",
    });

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
