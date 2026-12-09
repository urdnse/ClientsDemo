import { DomainError } from "@/server/errors/domainError";
import { ProductService } from "@/server/services/productService";
import { toPublicProductDto } from "@/server/services/silverPricingService";
import { hasAdminAuthAttempt, requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  validateProductCreateInput,
  validateProductQueryParams,
} from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminAuth = await requireServerAdminAuth(request, "products:read");
    if (!adminAuth.authorized && hasAdminAuthAttempt(request)) {
      return jsonResponse({ success: false, error: adminAuth.error }, adminAuth.status, request);
    }
    const isPrivileged = adminAuth.authorized;

    const statusParam = searchParams.get("status")?.trim().toLowerCase();
    if (
      statusParam &&
      statusParam !== "active" &&
      (statusParam === "draft" || statusParam === "archived") &&
      !isPrivileged
    ) {
      return jsonResponse(
        {
          success: false,
          error:
            adminAuth.status === 403
              ? "Forbidden: Admin or staff privileges required to view non-active products."
              : "Unauthorized: Admin or staff credentials required to view non-active products.",
        },
        adminAuth.status,
        request
      );
    }

    const queryCheck = validateProductQueryParams(searchParams, isPrivileged);
    if (!queryCheck.valid) {
      return jsonResponse({ success: false, error: queryCheck.error }, queryCheck.status, request);
    }

    const result = await ProductService.listProducts(queryCheck.data);
    const responseProducts = isPrivileged
      ? result.products
      : result.products.map(toPublicProductDto);

    return jsonResponse(
      {
        success: true,
        data: responseProducts,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/products", error, "Failed to load products", 500, request);
  }
}

export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "products:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateProductCreateInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const product = await ProductService.createProduct(validated.data);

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
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/products", error, "Failed to create product", 500, request);
  }
}
