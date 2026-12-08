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

export async function POST(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as {
      itemIds?: unknown;
      chunkSize?: unknown;
    } | null;

    const itemIds = Array.isArray(body?.itemIds)
      ? body.itemIds.filter((x): x is string => typeof x === "string")
      : undefined;
    const chunkSize =
      typeof body?.chunkSize === "number" && Number.isInteger(body.chunkSize)
        ? body.chunkSize
        : 10;

    const detail = await BulkImportService.retryFailedItems(
      id,
      { userId: auth.user.id, email: auth.user.email },
      { itemIds, chunkSize }
    );

    console.info("[ADMIN_AUDIT] BULK_IMPORT_RETRY_FAILED", {
      batchId: id,
      actorEmail: auth.user.email,
      status: detail?.batch.status,
      importedRows: detail?.batch.importedRows,
      failedRows: detail?.batch.failedRows,
    });

    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/retry",
      error,
      "Failed to retry bulk import items",
      request
    );
  }
}
