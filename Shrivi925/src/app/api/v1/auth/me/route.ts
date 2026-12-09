import { requireServerCustomerAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { serverDb } from "@/server/db/database";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function GET(request: Request) {
  try {
    const auth = await requireServerCustomerAuth(request);
    if (!auth.authorized) {
      return jsonResponse({ success: false, error: auth.error }, auth.status, request);
    }

    const user = await serverDb.getUserById(auth.user.userId);
    if (!user) {
      return jsonResponse({ success: false, error: "User not found" }, 404, request);
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
    };

    return jsonResponse(
      {
        success: true,
        data: { user: safeUser },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("GET /api/v1/auth/me", error, "Failed to load profile", 500, request);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireServerCustomerAuth(request);
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }
  const authUser = auth.user;

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid profile update payload." }, 400, request);
    }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

    if (name.length < 2) {
      return jsonResponse(
        { success: false, error: "Name must be at least 2 characters." },
        400,
        request
      );
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phone && phoneDigits.length < 10) {
      return jsonResponse(
        { success: false, error: "Please enter a valid 10-digit phone number." },
        400,
        request
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const userRecord = await tx.user.update({
          where: { id: authUser.userId },
          data: {
            name,
            phone: phone || null,
          },
        });

        await tx.customer.updateMany({
          where: { email: userRecord.email.toLowerCase() },
          data: {
            name,
            ...(phone ? { phone } : {}),
          },
        });

        return userRecord;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const safeUser = {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role.toLowerCase(),
      phone: updated.phone || undefined,
      createdAt: updated.createdAt.toISOString(),
    };

    return jsonResponse(
      {
        success: true,
        message: "Profile updated successfully",
        data: { user: safeUser },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("PATCH /api/v1/auth/me", error, "Failed to update profile", 500, request);
  }
}
