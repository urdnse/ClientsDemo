import { NextResponse } from "next/server";
import { isValidResourceId, proxyAdminRawPath } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; assetId: string }> }
) {
  const { id, assetId } = await context.params;
  if (!isValidResourceId(id) || !isValidResourceId(assetId)) {
    return NextResponse.json(
      { success: false, error: "Invalid import batch or asset ID." },
      { status: 400 }
    );
  }
  return proxyAdminRawPath(
    request,
    `/admin/bulk-import/batches/${encodeURIComponent(id)}/assets/${encodeURIComponent(assetId)}`,
    { rawBinaryResponse: true }
  );
}
