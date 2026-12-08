import { ProductService } from "@/server/services/productService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "categories:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const categories = await ProductService.listCategories({
      includeInactive: true,
      strictDb: true,
    });
    return jsonResponse(
      {
        success: true,
        data: categories,
        meta: { total: categories.length },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "GET /api/v1/admin/categories",
      error,
      "Failed to load admin categories",
      500,
      request
    );
  }
}
