import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const detail = await BulkImportService.getBatchDetail(id);
    if (!detail) {
      return jsonResponse({ success: false, error: `Import batch '${id}' not found.` }, 404, request);
    }
    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "GET /api/v1/admin/bulk-import/batches/[id]",
      error,
      "Failed to load bulk import batch details",
      request
    );
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as {
      importMode?: unknown;
    } | null;

    if (!body || (body.importMode !== "CREATE_ONLY" && body.importMode !== "CREATE_OR_UPDATE")) {
      return jsonResponse(
        { success: false, error: "Valid importMode ('CREATE_ONLY' or 'CREATE_OR_UPDATE') is required." },
        400,
        request
      );
    }

    const updated = await BulkImportService.updateBatchSettings(id, {
      importMode: body.importMode,
    });
    return jsonResponse({ success: true, data: updated }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "PATCH /api/v1/admin/bulk-import/batches/[id]",
      error,
      "Failed to update bulk import batch settings",
      request
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const cancelled = await BulkImportService.cancelBatch(id);
    console.info("[ADMIN_AUDIT] BULK_IMPORT_BATCH_CANCELLED", {
      batchId: id,
      actorEmail: auth.user.email,
    });
    return jsonResponse({ success: true, data: cancelled }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "DELETE /api/v1/admin/bulk-import/batches/[id]",
      error,
      "Failed to cancel bulk import batch",
      request
    );
  }
}
