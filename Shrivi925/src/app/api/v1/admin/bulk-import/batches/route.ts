import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import {
  handleBulkImportError,
  requireBulkImportAdmin,
} from "@/server/bulk-import/bulkImportAuth";
import { BulkImportService } from "@/server/bulk-import/bulkImportService";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractVerifiedBffOrTrustedClientIp,
} from "@/server/security/rateLimiter";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const dashboard = await BulkImportService.getDashboardAndHistory();
    return jsonResponse({ success: true, data: dashboard }, 200, request);
  } catch (error) {
    return handleBulkImportError(
      "GET /api/v1/admin/bulk-import/batches",
      error,
      "Failed to load bulk import batches",
      request
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireBulkImportAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const ip = extractVerifiedBffOrTrustedClientIp(request, {
      method: "POST",
      path: "/api/v1/admin/bulk-import/batches",
    });
    const rl = await authRateLimiter.check(
      buildScopedRateLimitKey("bulk_import_create", ["user", auth.user.id], ["ip", ip]),
      30,
      15 * 60 * 1000
    );
    if (!rl.allowed) {
      return buildRateLimitErrorResponse(
        rl,
        `Too many bulk import requests. Try again in ${rl.retryAfterSeconds}s.`,
        request
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      catalogueFilename?: unknown;
      importMode?: unknown;
    } | null;

    const created = await BulkImportService.createBatch(
      { userId: auth.user.id, email: auth.user.email },
      {
        catalogueFilename:
          typeof body?.catalogueFilename === "string" ? body.catalogueFilename : undefined,
        importMode:
          body?.importMode === "CREATE_OR_UPDATE" ? "CREATE_OR_UPDATE" : "CREATE_ONLY",
      }
    );

    console.info("[ADMIN_AUDIT] BULK_IMPORT_BATCH_CREATED", {
      batchId: created.id,
      actorEmail: auth.user.email,
      importMode: created.importMode,
    });

    return jsonResponse({ success: true, data: created }, 201, request);
  } catch (error) {
    return handleBulkImportError(
      "POST /api/v1/admin/bulk-import/batches",
      error,
      "Failed to create bulk import batch",
      request
    );
  }
}
