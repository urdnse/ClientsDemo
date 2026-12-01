import { InventoryService } from "@/server/services/inventoryService";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { validateInventoryAdjustmentInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = await requireServerAdminAuth(request, "inventory:read");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const summary = await InventoryService.getInventorySummary();
    return jsonResponse({ success: true, data: summary }, 200, request);
  } catch (error) {
    return safeApiError("GET /api/v1/inventory", error, "Failed to load inventory", 500, request);
  }
}

export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "inventory:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateInventoryAdjustmentInput(body);

    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const adjusted = await InventoryService.adjustStock(
      validated.data.productId,
      validated.data.newStock,
      {
        reason: validated.data.reason,
        adjustedBy: auth.user.email,
      }
    );

    if (!adjusted) {
      return jsonResponse(
        { success: false, error: `Product '${validated.data.productId}' not found` },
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
    return safeApiError("POST /api/v1/inventory", error, "Failed to adjust stock", 500, request);
  }
}
