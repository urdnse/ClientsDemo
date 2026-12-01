import { authenticateRequest } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { AddressService } from "@/server/services/addressService";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  const user = authenticateRequest(request);
  if (!user) {
    return jsonResponse(
      { success: false, error: "Unauthorized: Sign in to view saved addresses." },
      401,
      request
    );
  }

  try {
    const addresses = await AddressService.listForUser(user);
    return jsonResponse(
      {
        success: true,
        data: addresses,
        meta: { total: addresses.length },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/addresses", error, "Failed to load addresses", 500, request);
  }
}

export async function POST(request: Request) {
  const user = authenticateRequest(request);
  if (!user) {
    return jsonResponse(
      { success: false, error: "Unauthorized: Sign in to save an address." },
      401,
      request
    );
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid address payload." }, 400, request);
    }
    const result = await AddressService.createForUser(user, body);

    if (result.error || !result.address) {
      return jsonResponse(
        { success: false, error: result.error || "Unable to save address" },
        result.status || 400,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Address saved successfully",
        data: result.address,
      },
      201,
      request
    );
  } catch (error) {
    return safeApiError("POST /api/v1/addresses", error, "Failed to save address", 500, request);
  }
}
