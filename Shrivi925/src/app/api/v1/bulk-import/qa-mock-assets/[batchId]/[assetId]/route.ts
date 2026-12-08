import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/server/security/cloudinary";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";
import { readStagedAssetFile } from "@/server/bulk-import/bulkImportStorage";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ batchId: string; assetId: string }>;
}

/**
 * Local QA Mock Upload Asset Adapter Endpoint.
 * Strictly disabled in production or whenever real Cloudinary credentials are configured.
 */
export async function GET(_request: Request, { params }: RouteParams) {
  if (process.env.NODE_ENV === "production" || isCloudinaryConfigured()) {
    return NextResponse.json({ success: false, error: "Not available." }, { status: 404 });
  }

  const { batchId, assetId } = await params;
  const asset = await BulkImportService.getBatchAssetForPreview(batchId, assetId);
  if (!asset || asset.uploadAdapter !== "local_qa_mock") {
    return NextResponse.json({ success: false, error: "Mock QA asset not found." }, { status: 404 });
  }

  const buf = readStagedAssetFile(asset.batchId, asset.safeFilename);
  if (!buf) {
    return NextResponse.json({ success: false, error: "Staged QA file missing." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(buf.length),
      "Cache-Control": "private, max-age=300",
      "X-Shrivi-Upload-Adapter": "local_qa_mock",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
