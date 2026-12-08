import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string; itemId: string }>;
}

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id, itemId } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid JSON body." }, 400, request);
    }

    const detail = await BulkImportService.updateItem(id, itemId, {
      sku: typeof body.sku === "string" ? body.sku : undefined,
      name: typeof body.name === "string" ? body.name : undefined,
      category: typeof body.category === "string" ? body.category : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
      price:
        body.price === null || typeof body.price === "number" || typeof body.price === "string"
          ? body.price
          : undefined,
      seoTitle:
        body.seoTitle === null || typeof body.seoTitle === "string" ? body.seoTitle : undefined,
      seoDescription:
        body.seoDescription === null || typeof body.seoDescription === "string"
          ? body.seoDescription
          : undefined,
      verificationNotes:
        body.verificationNotes === null || typeof body.verificationNotes === "string"
          ? body.verificationNotes
          : undefined,
      matchedMainAssetId:
        body.matchedMainAssetId === null || typeof body.matchedMainAssetId === "string"
          ? body.matchedMainAssetId
          : undefined,
      matchedGalleryIds: Array.isArray(body.matchedGalleryIds)
        ? body.matchedGalleryIds.filter((x): x is string => typeof x === "string")
        : undefined,
      skip: typeof body.skip === "boolean" ? body.skip : undefined,
      allowUpdateExisting:
        typeof body.allowUpdateExisting === "boolean" ? body.allowUpdateExisting : undefined,
    });

    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "PATCH /api/v1/admin/bulk-import/batches/[id]/items/[itemId]",
      error,
      "Failed to update bulk import item",
      request
    );
  }
}
