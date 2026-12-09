import { DomainError } from "@/server/errors/domainError";
import { ProductService } from "@/server/services/productService";
import { toPublicProductDto } from "@/server/services/silverPricingService";
import { hasAdminAuthAttempt, requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateProductUpdateInput } from "@/server/validation/apiValidation";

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
      return jsonResponse({ success: false, error: "Valid product identifier is required" }, 400, request);
    }

    const adminAuth = await requireServerAdminAuth(request, "products:read");
    if (!adminAuth.authorized && hasAdminAuthAttempt(request)) {
      return jsonResponse({ success: false, error: adminAuth.error }, adminAuth.status, request);
    }
    const isPrivileged = adminAuth.authorized;

    const product = await ProductService.getProduct(cleanId);
    if (!product) {
      return jsonResponse(
        { success: false, error: `Product '${cleanId}' not found` },
        404,
        request
      );
    }

    if (product.status !== "active" && !isPrivileged) {
      return jsonResponse({ success: false, error: adminAuth.error }, adminAuth.status, request);
    }

    return jsonResponse(
      { success: true, data: isPrivileged ? product : toPublicProductDto(product) },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/products/[id]", error, "Failed to load product", 500, request);
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "products:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Valid product identifier is required" }, 400, request);
    }

    const body = await request.json().catch(() => null);
    const validated = validateProductUpdateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const updated = await ProductService.updateProduct(cleanId, validated.data);

    if (!updated) {
      return jsonResponse(
        { success: false, error: `Product '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      { success: true, message: "Product updated successfully", data: updated },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("PUT /api/v1/products/[id]", error, "Failed to update product", 500, request);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = await requireServerAdminAuth(request, "products:delete");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Valid product identifier is required" }, 400, request);
    }

    const result = await ProductService.deleteProduct(cleanId);

    if (!result) {
      return jsonResponse(
        { success: false, error: `Product '${cleanId}' not found` },
        404,
        request
      );
    }

    if (result.action === "archived") {
      return jsonResponse(
        {
          success: true,
          message: `Product '${cleanId}' archived because it appears in historical orders`,
          data: { action: "archived", product: result.product },
        },
        200,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: `Product '${cleanId}' successfully removed`,
        data: { action: "deleted" },
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("DELETE /api/v1/products/[id]", error, "Failed to delete product", 500, request);
  }
}
