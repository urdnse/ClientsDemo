import { authenticateRequest } from "@/server/middleware/auth";
import { handleOptions, jsonResponse } from "@/server/middleware/cors";
import { AddressService } from "@/server/services/addressService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const user = authenticateRequest(request);
  if (!user) {
    return jsonResponse(
      { success: false, error: "Unauthorized: Sign in to update address." },
      401,
      request
    );
  }

  try {
    const { id } = await params;
    const body = await request.json();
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
    return jsonResponse(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update address",
      },
      500,
      request
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const user = authenticateRequest(request);
  if (!user) {
    return jsonResponse(
      { success: false, error: "Unauthorized: Sign in to delete address." },
      401,
      request
    );
  }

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
    return jsonResponse(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete address",
      },
      500,
      request
    );
  }
}
