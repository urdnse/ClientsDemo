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
      authProvider: user.authProvider,
      customerId: user.customerId,
      phone: user.phone,
      avatar: user.avatar,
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

    const name = typeof (body as { name?: unknown }).name === "string"
      ? (body as { name: string }).name.trim()
      : "";
    const phone = typeof (body as { phone?: unknown }).phone === "string"
      ? (body as { phone: string }).phone.trim()
      : "";

    if (name.length < 2 || name.length > 80) {
      return jsonResponse(
        { success: false, error: "Name must be between 2 and 80 characters." },
        400,
        request
      );
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phone && (phoneDigits.length < 10 || phoneDigits.length > 15)) {
      return jsonResponse(
        { success: false, error: "Please enter a valid phone number (10 to 15 digits)." },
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

        if (userRecord.customerId) {
          await tx.customer.update({
            where: { id: userRecord.customerId },
            data: {
              name,
              ...(phone ? { phone } : {}),
            },
          });
        } else {
          await tx.customer.updateMany({
            where: { email: userRecord.email.toLowerCase() },
            data: {
              name,
              ...(phone ? { phone } : {}),
            },
          });
        }

        return userRecord;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return jsonResponse(
      {
        success: true,
        message: "Profile updated successfully",
        data: {
          user: {
            id: updated.id,
            email: updated.email,
            name: updated.name,
            role: updated.role.toLowerCase(),
            authProvider: updated.authProvider,
            customerId: updated.customerId || undefined,
            phone: updated.phone || undefined,
            avatar: updated.avatar || undefined,
            createdAt: updated.createdAt.toISOString(),
          },
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError("PATCH /api/v1/auth/me", error, "Failed to update profile", 500, request);
  }
}
