import { InventoryService } from "@/server/services/inventoryService";
import { authenticateRequest, requireRole } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Admin or staff credentials required" },
      403,
      request
    );
  }

  const summary = await InventoryService.getInventorySummary();
  return jsonResponse({ success: true, data: summary }, 200, request);
}

export async function POST(request: Request) {
  const user = authenticateRequest(request);
  if (!user || !requireRole(user, ["admin", "staff"])) {
    return jsonResponse(
      { success: false, error: "Forbidden: Admin or staff credentials required" },
      403,
      request
    );
  }

  try {
    const body = await request.json();
    const { productId, newStock } = body;

    if (!productId || newStock === undefined) {
      return jsonResponse(
        { success: false, error: "productId and newStock are required" },
        400,
        request
      );
    }

    const adjusted = await InventoryService.adjustStock(productId, Number(newStock));
    if (!adjusted) {
      return jsonResponse(
        { success: false, error: `Product '${productId}' not found` },
        404,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Stock adjusted successfully",
        data: adjusted,
      },
      200,
      request
    );
  } catch (error) {
    return jsonResponse(
      { success: false, error: "Failed to adjust stock", details: String(error) },
      400,
      request
    );
  }
}
