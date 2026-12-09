import { DomainError } from "@/server/errors/domainError";
import { prisma } from "@/server/db/prisma";
import { CUSTOMER_SESSION_TTL_SECONDS } from "@/server/auth/customerSessions";
import { assertJwtConfigured, generateCustomerToken } from "@/server/auth/tokens";
import { hashPassword } from "@/server/security/passwords";
import {
  authRateLimiter,
  buildRateLimitErrorResponse,
  buildScopedRateLimitKey,
  extractTrustedClientIp,
} from "@/server/security/rateLimiter";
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
    const ip = extractTrustedClientIp(request);
    const rateKey = buildScopedRateLimitKey("register:ip", ["ip", ip]);
    const rateCheck = await authRateLimiter.check(rateKey, 10, 15 * 60 * 1000);

    if (!rateCheck.allowed) {
      return buildRateLimitErrorResponse(
        rateCheck,
        `Too many registration attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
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

    const acctRateCheck = await authRateLimiter.check(
      buildScopedRateLimitKey("register:acct", ["email", email]),
      5,
      15 * 60 * 1000
    );
    if (!acctRateCheck.allowed) {
      return buildRateLimitErrorResponse(
        acctRateCheck,
        `Too many registration attempts. Please try again in ${acctRateCheck.retryAfterSeconds} seconds.`,
        request
      );
    }

    assertJwtConfigured();
    const passwordHash = await hashPassword(password);

    const { createdUser, token } = await prisma.$transaction(
      async (tx) => {
        const existingUser = await tx.user.findUnique({
          where: { email },
          select: { id: true },
        });
        if (existingUser) {
          throw new DomainError("An account with this email address already exists.", 409);
        }

        // Prevent unverified self-service registration from claiming pre-existing guest
        // Customer / Order records (and exposing historical guest order & address PII).
        const [existingCustomer, existingGuestOrder] = await Promise.all([
          tx.customer.findUnique({ where: { email }, select: { id: true } }),
          tx.order.findFirst({ where: { customerEmail: email }, select: { id: true } }),
        ]);
        if (existingCustomer || existingGuestOrder) {
          throw new DomainError(
            "Unable to complete self-service registration for this email because prior guest checkout records require verification. Please track your order by Order ID or contact SHRIVI Care.",
            409
          );
        }

        const userRecord = await tx.user.create({
          data: {
            name,
            email,
            phone,
            role: "CUSTOMER",
            passwordHash,
          },
        });

        await tx.customer.create({
          data: {
            name,
            email,
            phone,
          },
        });

        const sessionUser: User = {
          id: userRecord.id,
          name: userRecord.name,
          email: userRecord.email,
          role: "customer",
          phone: userRecord.phone || undefined,
          passwordHash: userRecord.passwordHash,
          createdAt: userRecord.createdAt.toISOString(),
        };

        const issued = generateCustomerToken(sessionUser, CUSTOMER_SESSION_TTL_SECONDS);
        await tx.customerSession.create({
          data: {
            userId: userRecord.id,
            tokenId: issued.tokenId,
            expiresAt: issued.expiresAt,
          },
        });

        return { createdUser: userRecord, token: issued.token };
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const safeUser = {
      id: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      role: "customer" as const,
      phone: createdUser.phone || undefined,
      createdAt: createdUser.createdAt.toISOString(),
    };

    const isWebStorefront =
      request.headers.get("x-client-type")?.toLowerCase() === "shrivi-web-storefront";

    const response = jsonResponse(
      {
        success: true,
        message: "Account created successfully",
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
      201,
      request
    );

    return attachSessionCookie(response, token, request, CUSTOMER_SESSION_TTL_SECONDS);
  } catch (error) {
    if (error instanceof DomainError) {
      return jsonResponse({ success: false, error: error.message }, error.status, request);
    }
    return safeApiError("POST /api/v1/auth/register", error, "Registration failed", 500, request);
  }
}
