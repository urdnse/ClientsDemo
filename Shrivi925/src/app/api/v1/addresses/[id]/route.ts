import { requireServerCustomerAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { AddressService } from "@/server/services/addressService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const auth = await requireServerCustomerAuth(request);
  if (!auth.authorized) {
    return jsonResponse(
      {
        success: false,
        error: auth.status === 503 ? auth.error : "Unauthorized: Sign in to update address.",
      },
      auth.status,
      request
    );
  }
  const user = auth.user;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid address update payload." }, 400, request);
    }
    const result = await AddressService.updateForUser(user, id, body);

    if (result.error || !result.address) {
      return jsonResponse(
        { success: false, error: result.error || "Unable to update address" },
        result.status || 400,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Address updated successfully",
        data: result.address,
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("PATCH /api/v1/addresses/[id]", error, "Failed to update address", 500, request);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const auth = await requireServerCustomerAuth(request);
  if (!auth.authorized) {
    return jsonResponse(
      {
        success: false,
        error: auth.status === 503 ? auth.error : "Unauthorized: Sign in to delete address.",
      },
      auth.status,
      request
    );
  }
  const user = auth.user;

  try {
    const { id } = await params;
    const result = await AddressService.deleteForUser(user, id);

    if (result.error || !result.deleted) {
      return jsonResponse(
        { success: false, error: result.error || "Unable to delete address" },
        result.status || 400,
        request
      );
    }

    return jsonResponse(
      {
        success: true,
        message: "Address removed successfully",
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("DELETE /api/v1/addresses/[id]", error, "Failed to delete address", 500, request);
  }
}
