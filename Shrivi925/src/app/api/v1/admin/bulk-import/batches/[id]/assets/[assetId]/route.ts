import { NextResponse } from "next/server";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";
import { readStagedAssetFile } from "@/server/bulk-import/bulkImportStorage";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string; assetId: string }>;
}

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request, { params }: RouteParams) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { id, assetId } = await params;
    const asset = await BulkImportService.getBatchAssetForPreview(id, assetId);
    if (!asset) {
      return jsonResponse({ success: false, error: "Asset not found." }, 404, request);
    }

    if (asset.cloudinaryUrl && asset.uploadAdapter === "cloudinary") {
      return NextResponse.redirect(asset.cloudinaryUrl, {
        status: 302,
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    const buf = readStagedAssetFile(asset.batchId, asset.safeFilename);
    if (!buf) {
      return jsonResponse({ success: false, error: "Staged asset bytes unavailable." }, 404, request);
    }

    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(buf.length),
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleBulkImportError(
      "GET /api/v1/admin/bulk-import/batches/[id]/assets/[assetId]",
      error,
      "Failed to load staged image preview",
      request
    );
  }
}
