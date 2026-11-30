import { PaymentService } from "@/server/services/paymentService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const rawPayload = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");

    const result = await PaymentService.processWebhook({
      rawPayload,
      signatureHeader,
    });

    return jsonResponse(
      { success: result.handled, message: result.message },
      result.handled ? 200 : 400,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Webhook processing failed", details: String(error) },
      500,
      request
    );
  }
}
