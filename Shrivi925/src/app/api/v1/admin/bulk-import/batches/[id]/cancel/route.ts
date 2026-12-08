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
    const detail = await BulkImportService.cancelBatch(id);
    console.info("[ADMIN_AUDIT] BULK_IMPORT_BATCH_CANCELLED", {
      batchId: id,
      actorEmail: auth.user.email,
    });
    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/cancel",
      error,
      "Failed to cancel import batch",
      request
    );
  }
}
