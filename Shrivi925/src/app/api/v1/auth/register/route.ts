import { prisma } from "@/server/db/prisma";
import { assertJwtConfigured, generateToken } from "@/server/auth/tokens";
import { hashPassword } from "@/server/security/passwords";
import { authRateLimiter } from "@/server/security/rateLimiter";
import {
  attachSessionCookie,
  handleOptions,
  jsonResponse,
  safeApiError,
} from "@/server/middleware/cors";
import { User } from "@/server/types/api";

export const dynamic = "force-dynamic";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function OPTIONS(request: Request) {
  return handleOptions(request);
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
    const rateKey = `register:${ip}`;
    const rateCheck = authRateLimiter.check(rateKey, 10, 15 * 60 * 1000);

    if (!rateCheck.allowed) {
      return jsonResponse(
        {
          success: false,
          error: `Too many registration attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
          retryAfter: rateCheck.retryAfterSeconds,
        },
        429,
        request
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse({ success: false, error: "Invalid JSON registration payload." }, 400, request);
    }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (name.length < 2) {
      return jsonResponse(
        { success: false, error: "Full name must be at least 2 characters." },
        400,
        request
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return jsonResponse(
        { success: false, error: "Please enter a valid email address." },
        400,
        request
      );
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      return jsonResponse(
        { success: false, error: "Please enter a valid 10-digit mobile number." },
        400,
        request
      );
    }

    if (password.length < 8) {
      return jsonResponse(
        { success: false, error: "Password must be at least 8 characters long." },
        400,
        request
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return jsonResponse(
        { success: false, error: "An account with this email address already exists." },
        409,
        request
      );
    }

    assertJwtConfigured();
    const passwordHash = await hashPassword(password);

    const createdUser = await prisma.$transaction(
      async (tx) => {
        const userRecord = await tx.user.create({
          data: {
            name,
            email,
            phone,
            role: "CUSTOMER",
            passwordHash,
          },
        });

        await tx.customer.upsert({
          where: { email },
          update: {
            name,
            phone,
          },
          create: {
            name,
            email,
            phone,
          },
        });

        return userRecord;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const apiUser: User = {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      role: "customer",
      phone: createdUser.phone || undefined,
      passwordHash: createdUser.passwordHash,
      createdAt: createdUser.createdAt.toISOString(),
    };

    const token = generateToken(apiUser);
    const safeUser = {
      id: apiUser.id,
      email: apiUser.email,
      name: apiUser.name,
      role: apiUser.role,
      phone: apiUser.phone,
      createdAt: apiUser.createdAt,
    };

    const response = jsonResponse(
      {
        success: true,
        message: "Account created successfully",
        data: {
          user: safeUser,
          token,
          expiresIn: 86400 * 7,
        },
      },
      201,
      request
    );

    return attachSessionCookie(response, token, request, 86400 * 7);
  } catch (error) {
    return safeApiError("POST /api/v1/auth/register", error, "Registration failed", 500, request);
  }
}
