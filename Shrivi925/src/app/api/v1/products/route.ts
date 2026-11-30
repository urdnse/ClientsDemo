import { ProductService } from "@/server/services/productService";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || undefined;
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "50", 10);

  const result = await ProductService.listProducts({
    category,
    status,
    search,
    page,
    limit,
  });

  return jsonResponse(
    {
      success: true,
      data: result.products,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
      },
    },
    200,
    request
  );
}

export async function POST(request: Request) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Admin or staff credentials required to create products" },
      403,
      request
    );
  }

  try {
    const body = await request.json();
    const product = await ProductService.createProduct(body);

    return jsonResponse(
      {
        success: true,
        message: "Product created successfully",
        data: product,
      },
      201,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Failed to create product", details: String(error) },
      400,
      request
    );
  }
}
