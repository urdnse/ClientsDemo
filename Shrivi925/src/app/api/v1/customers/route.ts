import { serverDb } from "@/server/db/database";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateCustomerListQuery } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "customers:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const queryCheck = validateCustomerListQuery(new URL(request.url).searchParams);
    if (!queryCheck.valid) {
      return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
    }

    const result = await serverDb.getCustomersPaginated(queryCheck.data);
    return jsonResponse(
      {
        success: true,
        data: result.customers,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
          customerSummary: result.summary,
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/customers", error, "Failed to load customers", 500, request);
  }
}
