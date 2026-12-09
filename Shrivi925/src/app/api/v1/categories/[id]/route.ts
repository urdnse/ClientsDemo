import { DomainError } from "@/server/errors/domainError";
import { ProductService } from "@/server/services/productService";
import { hasAdminAuthAttempt, requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateCategoryUpdateInput } from "@/server/validation/apiValidation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Category ID is required" }, 400, request);
    }

    const adminAuth = await requireServerAdminAuth(request, "categories:read");
    if (!adminAuth.authorized && hasAdminAuthAttempt(request)) {
      return jsonResponse({ success: false, error: adminAuth.error }, adminAuth.status, request);
    }

    const category = await ProductService.getCategory(cleanId, adminAuth.authorized);
    if (!category) {
      return jsonResponse(
        { success: false, error: `Category '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse({ success: true, data: category }, 200, request);
  } catch (error) {
    return safeApiError("GET /api/v1/categories/[id]", error, "Failed to fetch category", 500, request);
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "categories:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Category ID is required" }, 400, request);
    }

    const body = await request.json().catch(() => null);
    const validated = validateCategoryUpdateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const updated = await ProductService.updateCategory(cleanId, validated.data);
    if (!updated) {
      return jsonResponse(
        { success: false, error: `Category '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Category updated successfully",
        data: updated,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("PUT /api/v1/categories/[id]", error, "Failed to update category", 500, request);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "categories:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Category ID is required" }, 400, request);
    }

    const result = await ProductService.deleteCategory(cleanId);
    if (!result) {
      return jsonResponse(
        { success: false, error: `Category '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Category deleted successfully",
        data: result,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("DELETE /api/v1/categories/[id]", error, "Failed to delete category", 500, request);
  }
}
