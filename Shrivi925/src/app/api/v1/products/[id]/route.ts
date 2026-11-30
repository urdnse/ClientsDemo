import { ProductService } from "@/server/services/productService";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const product = await ProductService.getProduct(id);

  if (!product) {
    return jsonResponse(
      { success: false, error: `Product '${id}' not found` },
      404,
      request
    );
  }

  return jsonResponse({ success: true, data: product }, 200, request);
}

export async function PUT(request: Request, { params }: RouteParams) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Admin or staff credentials required" },
      403,
      request
    );
  }

  const { id } = await params;
  try {
    const body = await request.json();
    const updated = await ProductService.updateProduct(id, body);

    if (!updated) {
      return jsonResponse(
        { success: false, error: `Product '${id}' not found` },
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
    return jsonResponse(
      { success: false, error: "Failed to update product", details: String(error) },
      400,
      request
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Administrator privileges required" },
      403,
      request
    );
  }

  const { id } = await params;
  const deleted = await ProductService.deleteProduct(id);

  if (!deleted) {
    return jsonResponse(
      { success: false, error: `Product '${id}' not found` },
      404,
      request
    );
  }

  return jsonResponse(
    { success: true, message: `Product '${id}' successfully removed` },
    200,
    request
  );
}
