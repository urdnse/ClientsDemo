import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import {
  MAX_SINGLE_IMAGE_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
} from "@/server/bulk-import/bulkImportSecurity";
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
    const formData = await request.formData();

    const zipEntry = formData.get("zip");
    const imageEntries = formData.getAll("images");

    let zipBuffer: Buffer | undefined;
    let archiveName: string | undefined;

    if (zipEntry instanceof File) {
      if (!zipEntry.name.toLowerCase().endsWith(".zip")) {
        return jsonResponse(
          { success: false, error: "Archive upload must be a .zip file." },
          400,
          request
        );
      }
      if (zipEntry.size <= 0 || zipEntry.size > MAX_ZIP_ARCHIVE_BYTES) {
        return jsonResponse(
          { success: false, error: "ZIP archive size exceeds allowed 220 MB limit or is empty." },
          400,
          request
        );
      }
      archiveName = zipEntry.name;
      zipBuffer = Buffer.from(await zipEntry.arrayBuffer());
    }

    const directFiles: Array<{ filename: string; buffer: Buffer }> = [];
    for (const entry of imageEntries) {
      if (!(entry instanceof File)) continue;
      if (entry.size <= 0 || entry.size > MAX_SINGLE_IMAGE_BYTES) {
        return jsonResponse(
          { success: false, error: `Image '${entry.name}' exceeds 5 MB limit or is empty.` },
          400,
          request
        );
      }
      directFiles.push({
        filename: entry.name || "image.png",
        buffer: Buffer.from(await entry.arrayBuffer()),
      });
    }

    if (!zipBuffer && directFiles.length === 0) {
      return jsonResponse(
        { success: false, error: "Provide a product images .zip archive or image files." },
        400,
        request
      );
    }

    const result = await BulkImportService.ingestImagesFromZipOrFiles(id, {
      archiveName,
      zipBuffer,
      imageFiles: directFiles,
    });

    console.info("[ADMIN_AUDIT] BULK_IMPORT_IMAGES_STAGED", {
      batchId: id,
      actorEmail: auth.user.email,
      archiveName: archiveName || "direct_files",
      acceptedImagesCount: result.extractionStats.acceptedImagesCount,
      warningsCount: result.extractionStats.warnings.length,
    });

    return jsonResponse({ success: true, data: result }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/images",
      error,
      "Failed to extract and validate product images",
      request
    );
  }
}
