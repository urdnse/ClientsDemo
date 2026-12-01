import { serverDb } from "@/server/db/database";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createPersistentAdminSession,
} from "@/server/auth/adminSessions";
import { getPermissionsForRole, isAdminPortalRole } from "@/server/auth/permissions";
import { assertJwtConfigured, generateAdminToken } from "@/server/auth/tokens";
import { verifyPassword } from "@/server/security/passwords";
import { authRateLimiter } from "@/server/security/rateLimiter";
import { attachAdminSessionCookie, handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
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

    const rateKey = `admin_login:${ip}:${email}`;
    const rateCheck = authRateLimiter.check(rateKey, 5, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return jsonResponse(
        {
          success: false,
          error: `Too many failed login attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
          retryAfter: rateCheck.retryAfterSeconds,
        },
        429,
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

    authRateLimiter.reset(rateKey);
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
