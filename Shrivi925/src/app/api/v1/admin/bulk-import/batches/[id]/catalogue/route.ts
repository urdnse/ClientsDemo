import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { MAX_XLSX_BYTES } from "@/server/bulk-import/bulkImportSecurity";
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
    const formData = await request.formData();
    const fileEntry = formData.get("file");

    if (!(fileEntry instanceof File)) {
      return jsonResponse(
        { success: false, error: "An Excel catalogue (.xlsx) file field named 'file' is required." },
        400,
        request
      );
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_XLSX_BYTES) {
      return jsonResponse(
        { success: false, error: "Catalogue file must be between 1 byte and 10 MB." },
        400,
        request
      );
    }

    let columnMappingOverride: BulkImportColumnMapping | undefined;
    const mappingRaw = formData.get("columnMapping");
    if (typeof mappingRaw === "string" && mappingRaw.trim()) {
      try {
        columnMappingOverride = JSON.parse(mappingRaw) as BulkImportColumnMapping;
      } catch {
        return jsonResponse({ success: false, error: "Invalid columnMapping JSON." }, 400, request);
      }
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    const detail = await BulkImportService.ingestCatalogueWorkbook(id, {
      filename: fileEntry.name || "catalogue.xlsx",
      buffer,
      columnMappingOverride,
    });

    console.info("[ADMIN_AUDIT] BULK_IMPORT_CATALOGUE_UPLOADED", {
      batchId: id,
      actorEmail: auth.user.email,
      filename: fileEntry.name,
      totalRows: detail?.batch.totalRows ?? 0,
    });

    return jsonResponse({ success: true, data: detail }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/catalogue",
      error,
      "Failed to process uploaded Excel catalogue",
      request
    );
  }
}
