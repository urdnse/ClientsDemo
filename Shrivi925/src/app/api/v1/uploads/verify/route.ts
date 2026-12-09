import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  ALLOWED_UPLOAD_FOLDERS,
  CloudinaryConfigError,
  verifyCloudinaryAssetResponse,
} from "@/server/security/cloudinary";
import { validateUploadVerifyInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  const baseAuth = await requireServerAdminAuth(request);
  if (!baseAuth.authorized) {
    return jsonResponse({ success: false, error: baseAuth.error }, baseAuth.status, request);
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateUploadVerifyInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const requiredPermission = ALLOWED_UPLOAD_FOLDERS[validated.data.folder].permission;
    const permAuth = await requireServerAdminAuth(request, requiredPermission);
    if (!permAuth.authorized) {
      return jsonResponse({ success: false, error: permAuth.error }, permAuth.status, request);
    }

    const verified = verifyCloudinaryAssetResponse({
      ...validated.data,
      userId: permAuth.user.id,
    });
    if (!verified.valid) {
      return jsonResponse({ success: false, error: verified.error }, 400, request);
    }

    return jsonResponse(
      {
        success: true,
        data: {
          verified: true,
          url: verified.url,
          folder: validated.data.folder,
          publicId: validated.data.publicId,
          format: validated.data.format,
          bytes: validated.data.bytes,
        },
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof CloudinaryConfigError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/uploads/verify", error, "Unable to verify uploaded image", 500, request);
  }
}
