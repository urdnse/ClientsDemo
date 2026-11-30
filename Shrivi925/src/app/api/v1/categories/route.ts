import { ProductService } from "@/server/services/productService";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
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
}
