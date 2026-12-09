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
    const razorpayOrderId =
      typeof body?.razorpayOrderId === "string" ? body.razorpayOrderId.trim() : "";
    const razorpayPaymentId =
      typeof body?.razorpayPaymentId === "string" ? body.razorpayPaymentId.trim() : "";
    const razorpaySignature =
      typeof body?.razorpaySignature === "string" ? body.razorpaySignature.trim() : "";

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return jsonResponse(
        {
          success: false,
          error:
            "orderId, razorpayOrderId, razorpayPaymentId, and razorpaySignature are required",
        },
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

    const verification = await PaymentService.verifyPaymentSignature({
      orderId: order.id,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      expectedAmountInPaise:
        body?.amountInPaise !== undefined ? Number(body.amountInPaise) : undefined,
      expectedCurrency: typeof body?.currency === "string" ? body.currency : undefined,
    });

    return jsonResponse(
      {
        success: verification.success,
        message: verification.message,
        data: {
          orderId: verification.orderId,
          paymentId: verification.paymentId,
          paymentStatus: verification.paymentStatus,
          alreadyVerified: verification.alreadyVerified,
        },
      },
      verification.status,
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
        error: "Payment verification failed due to an unexpected server error.",
      },
      500,
      request
    );
  }
}
