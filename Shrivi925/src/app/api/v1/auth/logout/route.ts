import { revokeToken } from "@/server/auth/tokens";
import { extractAuthToken } from "@/server/middleware/auth";
import { clearSessionCookie, handleOptions, jsonResponse } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  const token = extractAuthToken(request);
  if (token) {
    revokeToken(token);
  }

  const response = jsonResponse(
    {
      success: true,
      message: "Signed out successfully",
    },
    200,
    request
  );
  return clearSessionCookie(response, request);
}
