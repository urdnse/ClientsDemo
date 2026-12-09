import { NextResponse } from "next/server";
import { isValidResourceId, proxyAdminRawPath } from "@/lib/bff-proxy";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidResourceId(id)) {
    return NextResponse.json(
      { success: false, error: "Invalid import batch ID." },
      { status: 400 }
    );
  }
  return proxyAdminRawPath(
    request,
    `/admin/bulk-import/batches/${encodeURIComponent(id)}/catalogue`,
    { preserveContentType: true }
  );
}
