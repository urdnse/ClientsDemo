import { serverDb } from "@/server/db/database";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createPersistentAdminSession,
} from "@/server/auth/adminSessions";
import { getPermissionsForRole, isAdminPortalRole } from "@/server/auth/permissions";
import { assertJwtConfigured, generateAdminToken } from "@/server/auth/tokens";
import { verifyPassword } from "@/server/security/passwords";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractVerifiedBffOrTrustedClientIp,
} from "@/server/security/rateLimiter";
import { attachAdminSessionCookie, handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = extractVerifiedBffOrTrustedClientIp(request, {
      method: "POST",
      path: "/api/v1/admin/auth/login",
    });
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return jsonResponse(
        { success: false, error: "Valid email and password are required" },
        400,
        request
      );
    }

    const rateKey = buildScopedRateLimitKey("admin_login:ip_acct", ["ip", ip], ["email", email]);
    const accountRateKey = buildScopedRateLimitKey("admin_login:acct", ["email", email]);
    const ipRateKey = buildScopedRateLimitKey("admin_login:ip", ["ip", ip]);
    const checks = await Promise.all([
      authRateLimiter.check(rateKey, 5, 15 * 60 * 1000),
      authRateLimiter.check(accountRateKey, 10, 15 * 60 * 1000),
      authRateLimiter.check(ipRateKey, 25, 15 * 60 * 1000),
    ]);
    const blocked = checks.find((c) => !c.allowed);

    if (blocked) {
      return buildRateLimitErrorResponse(
        blocked,
        `Too many failed login attempts. Please try again in ${blocked.retryAfterSeconds} seconds.`,
        request
      );
    }

    const user = await serverDb.getUserByEmail(email);
    if (!user) {
      return jsonResponse(
        { success: false, error: "Invalid email or password" },
        401,
        request
      );
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return jsonResponse(
        { success: false, error: "Invalid email or password" },
        401,
        request
      );
    }

    // Strict server-side role verification: customers are never issued admin sessions
    if (!isAdminPortalRole(user.role)) {
      return jsonResponse(
        { success: false, error: "Forbidden: Administrator or staff privileges required" },
        403,
        request
      );
    }

    assertJwtConfigured();
    const { token, tokenId, expiresAt } = generateAdminToken(user, ADMIN_SESSION_TTL_SECONDS);

    // Persist session before issuing credentials so database failures fail closed
    await createPersistentAdminSession({
      userId: user.id,
      tokenId,
      expiresAt,
    });

    await Promise.all([
      authRateLimiter.reset(rateKey),
      authRateLimiter.reset(accountRateKey),
    ]);
    const permissions = getPermissionsForRole(user.role);
    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
    };

    const response = jsonResponse(
      {
        success: true,
        message: "Admin authentication successful",
        data: {
          user: safeUser,
          permissions,
          token,
          expiresIn: ADMIN_SESSION_TTL_SECONDS,
        },
      },
      200,
      request
    );

    return attachAdminSessionCookie(response, token, request, ADMIN_SESSION_TTL_SECONDS);
  } catch (error) {
    return safeApiError("POST /api/v1/admin/auth/login", error, "Admin authentication failed", 500, request);
  }
}
