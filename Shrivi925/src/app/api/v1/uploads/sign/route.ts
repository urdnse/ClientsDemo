import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import {
  ALLOWED_UPLOAD_FOLDERS,
  CloudinaryConfigError,
  signCloudinaryUpload,
} from "@/server/security/cloudinary";
import { validateUploadSignInput } from "@/server/validation/apiValidation";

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
    const validated = validateUploadSignInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const requiredPermission = ALLOWED_UPLOAD_FOLDERS[validated.data.folder].permission;
    const permAuth = await requireServerAdminAuth(request, requiredPermission);
    if (!permAuth.authorized) {
      return jsonResponse({ success: false, error: permAuth.error }, permAuth.status, request);
    }

    const signed = signCloudinaryUpload({
      folder: validated.data.folder,
      userId: permAuth.user.id,
    });

    return jsonResponse(
      {
        success: true,
        data: signed,
      },
      200,
      request
    );
  } catch (error) {
    if (error instanceof CloudinaryConfigError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/uploads/sign", error, "Unable to sign upload request", 500, request);
  }
}
