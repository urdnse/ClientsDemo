import { ProductService } from "@/server/services/productService";
import {
  authenticateRequest,
  requireAuthorizedRole,
  requireRole,
} from "@/server/middleware/auth";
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

    const product = await ProductService.getProduct(cleanId);
    if (!product) {
      return jsonResponse(
        { success: false, error: `Product '${cleanId}' not found` },
        404,
        request
      );
    }

    if (product.status !== "active") {
      const user = authenticateRequest(request);
      if (!user) {
        return jsonResponse(
          { success: false, error: "Unauthorized: Admin or staff credentials required" },
          401,
          request
        );
      }
      if (!requireRole(user, ["admin", "staff"])) {
        return jsonResponse(
          { success: false, error: "Forbidden: Insufficient permissions to view non-active product" },
          403,
          request
        );
      }
    }

    return jsonResponse({ success: true, data: product }, 200, request);
  } catch (error) {
    return safeApiError("GET /api/v1/products/[id]", error, "Failed to load product", 500, request);
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const auth = requireAuthorizedRole(request, ["admin", "staff"]);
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
    return safeApiError("PUT /api/v1/products/[id]", error, "Failed to update product", 500, request);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = requireAuthorizedRole(request, ["admin"], {
    forbiddenMessage: "Forbidden: Administrator privileges required",
  });
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const { id } = await params;
    const cleanId = id?.trim();
    if (!cleanId) {
      return jsonResponse({ success: false, error: "Valid product identifier is required" }, 400, request);
    }

    const deleted = await ProductService.deleteProduct(cleanId);

    if (!deleted) {
      return jsonResponse(
        { success: false, error: `Product '${cleanId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      { success: true, message: `Product '${cleanId}' successfully removed` },
      200,
      request
    );
  } catch (error) {
    return safeApiError("DELETE /api/v1/products/[id]", error, "Failed to delete product", 500, request);
  }
}
