import { prisma } from "@/server/db/prisma";
import { requireServerAdminAuth } from "@/server/middleware/auth";
import { handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";
import { hashPassword, verifyPassword } from "@/server/security/passwords";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
import { validateAdminChangePasswordInput } from "@/server/validation/apiValidation";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

/**
 * ADMIN-only password update endpoint (`settings:write` + explicit ADMIN role check).
 * Atomically updates scrypt passwordHash and revokes all other active AdminSessions
 * while preserving the caller's current verified sessionId.
 */
export async function POST(request: Request) {
  const auth = await requireServerAdminAuth(request, "settings:write");
  if (!auth.authorized) {
    return jsonResponse({ success: false, error: auth.error }, auth.status, request);
  }

  if (auth.user.role !== "admin") {
    return jsonResponse(
      { success: false, error: "Forbidden: Administrator privileges required" },
      403,
      request
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const validated = validateAdminChangePasswordInput(body);
    if (!validated.valid) {
      return jsonResponse({ success: false, error: validated.error }, validated.status, request);
    }

    const ip = extractTrustedClientIp(request);
    const rateKey = buildScopedRateLimitKey("admin_chpwd:user_ip", ["user", auth.user.id], ["ip", ip]);
    const accountRateKey = buildScopedRateLimitKey("admin_chpwd:acct", ["user", auth.user.id]);
    const [rateCheck, accountRateCheck] = await Promise.all([
      authRateLimiter.check(rateKey, 5, 15 * 60 * 1000),
      authRateLimiter.check(accountRateKey, 5, 15 * 60 * 1000),
    ]);
    const blocked = !rateCheck.allowed ? rateCheck : !accountRateCheck.allowed ? accountRateCheck : null;
    if (blocked) {
      return buildRateLimitErrorResponse(
        blocked,
        `Too many password change attempts. Please try again in ${blocked.retryAfterSeconds} seconds.`,
        request
      );
    }

    const userRow = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        role: true,
        passwordHash: true,
      },
    });

    if (!userRow || userRow.role !== "ADMIN") {
      return jsonResponse(
        { success: false, error: "Forbidden: Administrator account unavailable" },
        403,
        request
      );
    }

    const isCurrentValid = await verifyPassword(
      validated.data.currentPassword,
      userRow.passwordHash
    );
    if (!isCurrentValid) {
      // Return 400 (never 401) so the BFF preserves the authenticated admin's active cookie during retry
      return jsonResponse(
        { success: false, error: "Current password is incorrect." },
        400,
        request
      );
    }

    const matchesExistingHash = await verifyPassword(
      validated.data.newPassword,
      userRow.passwordHash
    );
    if (matchesExistingHash) {
      return jsonResponse(
        {
          success: false,
          error: "New password must be different from your current password.",
        },
        400,
        request
      );
    }

    const newPasswordHash = await hashPassword(validated.data.newPassword);
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.user.id },
        data: { passwordHash: newPasswordHash },
      });

      const revoked = await tx.adminSession.updateMany({
        where: {
          userId: auth.user.id,
          id: { not: auth.sessionId },
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      return { revokedOtherSessionsCount: revoked.count };
    });

    await Promise.all([
      authRateLimiter.reset(rateKey),
      authRateLimiter.reset(accountRateKey),
    ]);

    return jsonResponse(
      {
        success: true,
        message: "Password updated successfully. Other active admin sessions have been signed out.",
        data: {
          passwordUpdated: true,
          currentSessionPreserved: true,
          revokedOtherSessionsCount: result.revokedOtherSessionsCount,
        },
      },
      200,
      request
    );
  } catch (error) {
    return safeApiError(
      "POST /api/v1/admin/auth/change-password",
      error,
      "Failed to update administrator password",
      500,
      request
    );
  }
}
