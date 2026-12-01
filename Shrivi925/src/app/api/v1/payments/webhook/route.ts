import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { RazorpayConfigError } from "@/server/payments/razorpayConfig";
import { PaymentService, PaymentServiceError } from "@/server/services/paymentService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const rawPayload = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature");
    const webhookEventId = request.headers.get("x-razorpay-event-id");

    const result = await PaymentService.processWebhook({
      rawPayload,
      signatureHeader,
      webhookEventId,
    });

    return jsonResponse(
      {
        success: result.handled,
        message: result.message,
        alreadyProcessed: result.alreadyProcessed,
      },
      result.status,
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
        error: "Webhook processing failed due to an unexpected server error.",
      },
      500,
      request
    );
  }
}
