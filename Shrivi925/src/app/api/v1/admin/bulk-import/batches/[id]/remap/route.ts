import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";
import { BulkImportColumnMapping } from "@/server/types/api";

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
    const body = (await request.json().catch(() => null)) as {
      columnMapping?: BulkImportColumnMapping;
    } | null;

    if (!body?.columnMapping || typeof body.columnMapping !== "object") {
      return jsonResponse(
        { success: false, error: "columnMapping object is required." },
        400,
        request
      );
    }

    const detail = await BulkImportService.remapBatchColumns(id, body.columnMapping);
    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/remap",
      error,
      "Failed to remap catalogue columns",
      request
    );
  }
}
