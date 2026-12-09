import { isGoogleOAuthConfigured } from "@/server/auth/googleOAuth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  return jsonResponse(
    {
      success: true,
      data: {
        configured: isGoogleOAuthConfigured(),
      },
    },
    200,
    request
  );
}
