import { authenticateRequest } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { serverDb } from "@/server/db/database";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const authUser = authenticateRequest(request);
  if (!authUser) {
    return jsonResponse(
      { success: false, error: "Unauthorized: Missing or invalid bearer token" },
      401,
      request
    );
  }

  const user = await serverDb.getUserById(authUser.userId);
  if (!user) {
    return jsonResponse({ success: false, error: "User not found" }, 404, request);
  }

  const safeUser = { id: user.id, email: user.email, name: user.name, role: user.role };

  return jsonResponse(
    {
      success: true,
      data: { user: safeUser },
    },
    200,
    request
  );
}
