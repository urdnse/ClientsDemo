import { NextResponse } from "next/server";
import { DomainError } from "@/server/errors/domainError";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { jsonResponse, safeApiError } from "@/server/middleware/cors";
import { CloudinaryConfigError } from "@/server/security/cloudinary";
import { BulkImportSecurityError } from "./bulkImportSecurity";

export async function requireBulkImportAdmin(request: Request): Promise<
  | {
      authorized: true;
      user: { id: string; email: string; name: string; role: "admin" };
    }
  | { authorized: false; response: NextResponse }
> {
  const auth = await requireServerAdminAuth(request, "products:import");
  if (!auth.authorized) {
    return {
      authorized: false,
      response: jsonResponse({ success: false, error: auth.error }, auth.status, request),
    };
  }

  if (auth.user.role !== "admin") {
    return {
      authorized: false,
      response: jsonResponse(
        {
          success: false,
          error: "Forbidden: Only authorized ADMIN users may perform bulk product imports.",
        },
        403,
        request
      ),
    };
  }

  return {
    authorized: true,
    user: {
      id: auth.user.id,
      email: auth.user.email,
      name: auth.user.name,
      role: "admin",
    },
  };
}

export function handleBulkImportError(
  context: string,
  error: unknown,
  fallbackMessage: string,
  request: Request
): NextResponse {
  if (error instanceof BulkImportSecurityError) {
    return jsonResponse({ success: false, error: error.message }, error.status, request);
  }
  if (error instanceof DomainError) {
    return jsonResponse({ success: false, error: error.message }, error.status, request);
  }
  if (error instanceof CloudinaryConfigError) {
    return jsonResponse({ success: false, error: error.message }, error.status, request);
  }
  return safeApiError(context, error, fallbackMessage, 500, request);
}
