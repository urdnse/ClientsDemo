import { handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  return jsonResponse(
    {
      success: false,
      code: "GOOGLE_OAUTH_REQUIRED",
      error:
        "Customer password registration is disabled. Please click Continue with Google or continue as a guest at checkout.",
    },
    410,
    request
  );
}
