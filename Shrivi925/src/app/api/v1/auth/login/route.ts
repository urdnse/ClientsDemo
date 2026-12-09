import { serverDb } from "@/server/db/database";
import {
  CUSTOMER_SESSION_TTL_SECONDS,
  createPersistentCustomerSession,
} from "@/server/auth/customerSessions";
import { assertJwtConfigured, generateCustomerToken } from "@/server/auth/tokens";
import { verifyPassword } from "@/server/security/passwords";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
import { attachSessionCookie, handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = extractTrustedClientIp(request);
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const normalizedEmail = email.toLowerCase().trim();

    if (!normalizedEmail || !password) {
      return jsonResponse(
        { success: false, error: "Valid email and password are required" },
        400,
        request
      );
    }

    const rateKey = buildScopedRateLimitKey("login:ip_acct", ["ip", ip], ["email", normalizedEmail]);
    const accountRateKey = buildScopedRateLimitKey("login:acct", ["email", normalizedEmail]);
    const ipRateKey = buildScopedRateLimitKey("login:ip", ["ip", ip]);

    const checks = await Promise.all([
      authRateLimiter.check(rateKey, 5, 15 * 60 * 1000),
      authRateLimiter.check(accountRateKey, 15, 15 * 60 * 1000),
      authRateLimiter.check(ipRateKey, 30, 15 * 60 * 1000),
    ]);
    const blocked = checks.find((c) => !c.allowed);

    if (blocked) {
      return buildRateLimitErrorResponse(
        blocked,
        `Too many failed login attempts. Please try again in ${blocked.retryAfterSeconds} seconds.`,
        request
      );
    }

    const user = await serverDb.getUserByEmail(normalizedEmail);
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

    // Strict domain separation: admin/staff accounts must authenticate via /api/v1/admin/auth/login
    if (user.role !== "customer") {
      return jsonResponse(
        {
          success: false,
          error: "Administrator and staff accounts must sign in through the SHRIVI Admin Portal.",
        },
        403,
        request
      );
    }

    assertJwtConfigured();
    const { token, tokenId, expiresAt } = generateCustomerToken(
      user,
      CUSTOMER_SESSION_TTL_SECONDS
    );

    // Persist session in PostgreSQL before returning credentials (fail closed on DB failure)
    await createPersistentCustomerSession({
      userId: user.id,
      tokenId,
      expiresAt,
    });

    await Promise.all([
      authRateLimiter.reset(rateKey),
      authRateLimiter.reset(accountRateKey),
    ]);

    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      createdAt: user.createdAt,
    };

    const isWebStorefront =
      request.headers.get("x-client-type")?.toLowerCase() === "shrivi-web-storefront";

    const response = jsonResponse(
      {
        success: true,
        message: "Authentication successful",
        data: isWebStorefront
          ? {
              user: safeUser,
              expiresIn: CUSTOMER_SESSION_TTL_SECONDS,
            }
          : {
              user: safeUser,
              token,
              expiresIn: CUSTOMER_SESSION_TTL_SECONDS,
            },
      },
      200,
      request
    );
    return attachSessionCookie(response, token, request, CUSTOMER_SESSION_TTL_SECONDS);
  } catch (error) {
    return safeApiError("POST /api/v1/auth/login", error, "Authentication failed", 500, request);
  }
}
