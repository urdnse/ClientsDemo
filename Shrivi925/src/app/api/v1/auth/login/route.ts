import { serverDb } from "@/server/db/database";
import { assertJwtConfigured, generateToken } from "@/server/auth/tokens";
import { verifyPassword } from "@/server/security/passwords";
import { authRateLimiter } from "@/server/security/rateLimiter";
import { attachSessionCookie, handleOptions, jsonResponse, safeApiError } from "@/server/middleware/cors";

export const dynamic = "force-dynamic";

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email.trim() || !password) {
      return jsonResponse(
        { success: false, error: "Valid email and password are required" },
        400,
        request
      );
    }

    const rateKey = `login:${ip}:${email.toLowerCase().trim()}`;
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

    const user = await serverDb.getUserByEmail(email.trim());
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

    // Login successful: reset rate limiter
    assertJwtConfigured();
    authRateLimiter.reset(rateKey);

    const token = generateToken(user);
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
        message: "Authentication successful",
        data: {
          user: safeUser,
          token,
          expiresIn: 86400 * 7,
        },
      },
      200,
      request
    );
    return attachSessionCookie(response, token, request, 86400 * 7);
  } catch (error) {
    return safeApiError("POST /api/v1/auth/login", error, "Authentication failed", 500, request);
  }
}
