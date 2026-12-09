import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";
import { BulkImportMode } from "@prisma/client";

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
      confirm?: unknown;
      mode?: unknown;
      chunkSize?: unknown;
    } | null;

    const mode: BulkImportMode | undefined =
      body?.mode === "CREATE_OR_UPDATE"
        ? "CREATE_OR_UPDATE"
        : body?.mode === "CREATE_ONLY"
        ? "CREATE_ONLY"
        : undefined;

    const chunkSize =
      typeof body?.chunkSize === "number" && Number.isInteger(body.chunkSize)
        ? body.chunkSize
        : 10;

    const detail = await BulkImportService.executeBatchChunk(
      id,
      { userId: auth.user.id, email: auth.user.email },
      {
        confirm: body?.confirm === true,
        mode,
        chunkSize,
      }
    );

    console.info("[ADMIN_AUDIT] BULK_IMPORT_EXECUTED", {
      batchId: id,
      actorEmail: auth.user.email,
      status: detail?.batch.status,
      importedRows: detail?.batch.importedRows,
      failedRows: detail?.batch.failedRows,
    });

    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/execute",
      error,
      "Failed to execute bulk product import",
      request
    );
  }
}
