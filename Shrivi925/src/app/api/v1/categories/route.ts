import { DomainError } from "@/server/errors/domainError";
import { ProductService } from "@/server/services/productService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateCategoryCreateInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const categories = await ProductService.listCategories({
      includeInactive: false,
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
    return safeApiError("GET /api/v1/categories", error, "Failed to load categories", 500, request);
  }
}

export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "categories:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateCategoryCreateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const created = await ProductService.createCategory(validated.data);
    return jsonResponse(
      {
        success: true,
        message: "Category created successfully",
        data: created,
      },
      201,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/categories", error, "Failed to create category", 500, request);
  }
}
