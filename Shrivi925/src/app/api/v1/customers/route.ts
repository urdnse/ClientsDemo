import { serverDb } from "@/server/db/database";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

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
    const customers = await serverDb.getAllCustomers();
    return jsonResponse(
      {
        success: true,
        data: customers,
        meta: { total: customers.length },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/customers", error, "Failed to load customers", 500, request);
  }
}
