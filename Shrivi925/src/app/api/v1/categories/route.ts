import { ProductService } from "@/server/services/productService";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const categories = await ProductService.listCategories();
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
    return safeApiError("GET /api/v1/categories", error, "Failed to load categories", 500, request);
  }
}
