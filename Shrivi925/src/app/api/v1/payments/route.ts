import { PaymentLedgerService } from "@/server/services/paymentLedgerService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validatePaymentLedgerQuery } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

/**
 * Read-only ADMIN payments ledger endpoint.
 * Enforces `payments:read` (ADMIN only; STAFF receives 403).
 */
export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "payments:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const queryCheck = validatePaymentLedgerQuery(new URL(request.url).searchParams);
    if (!queryCheck.valid) {
      return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
    }

    const result = await PaymentLedgerService.listPayments(queryCheck.data);

    return jsonResponse(
      {
        success: true,
        data: result.items,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
          summary: result.summary,
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "GET /api/v1/payments",
      error,
      "Failed to load payment records",
      500,
      request
    );
  }
}
