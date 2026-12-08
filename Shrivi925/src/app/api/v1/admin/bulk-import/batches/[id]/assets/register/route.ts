import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import {
  BulkImportService,
  type RegisterDirectCloudinaryAssetInput,
} from "@/server/bulk-import/bulkImportService";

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
      archiveName?: unknown;
      warnings?: unknown;
      assets?: unknown;
    } | null;

    if (!body || typeof body !== "object" || !Array.isArray(body.assets)) {
      return jsonResponse(
        { success: false, error: "Request body must provide an 'assets' array." },
        400,
        request
      );
    }

    const result = await BulkImportService.registerDirectCloudinaryAssets(
      id,
      { userId: auth.user.id, email: auth.user.email },
      {
        archiveName: typeof body.archiveName === "string" ? body.archiveName.trim() : undefined,
        warnings: Array.isArray(body.warnings)
          ? body.warnings.map((w) => String(w || "")).filter(Boolean)
          : undefined,
        assets: body.assets as RegisterDirectCloudinaryAssetInput[],
      }
    );

    console.info("[ADMIN_AUDIT] BULK_IMPORT_CLOUDINARY_ASSETS_REGISTERED", {
      batchId: id,
      actorEmail: auth.user.email,
      archiveName: typeof body.archiveName === "string" ? body.archiveName : "direct_cloudinary",
      registeredCount: result.registrationStats.registeredCount,
      deduplicatedCount: result.registrationStats.deduplicatedCount,
      excludedCount: result.registrationStats.excludedCount,
    });

    return jsonResponse({ success: true, data: result }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches/[id]/assets/register",
      error,
      "Failed to register uploaded Cloudinary product images",
      request
    );
  }
}
