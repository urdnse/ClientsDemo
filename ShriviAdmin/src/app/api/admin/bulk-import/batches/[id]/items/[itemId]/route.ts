import { NextResponse } from "next/server";
import { isValidResourceId, proxyAdminRawPath } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; itemId: string }> }
) {
  const { id, itemId } = await context.params;
  if (!isValidResourceId(id) || !isValidResourceId(itemId)) {
    return NextResponse.json(
      { success: false, error: "Invalid import batch or item ID." },
      { status: 400 }
    );
  }
  return proxyAdminRawPath(
    request,
    `/admin/bulk-import/batches/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}`
  );
}
