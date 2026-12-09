/**
 * SHRIVI Persistent Customer Session Store
 *
 * Backs customer JWT `jti` claims with PostgreSQL `CustomerSession` records
 * so logout revocation, expiration, and cross-instance validation work
 * consistently across serverless instances.
 */

import { prisma } from "../db/prisma";
import { AuthenticatedUser } from "../middleware/auth";

export const CUSTOMER_SESSION_TTL_SECONDS = 86400 * 7; // 7 days

export type PersistentCustomerAuthResult =
  | {
      authorized: true;
      user: AuthenticatedUser;
      sessionId: string;
    }
  | {
      authorized: false;
      status: 401 | 403 | 503;
      error: string;
    };

let lastExpiredCleanupMs = 0;

export async function cleanupExpiredCustomerSessions(limit = 200): Promise<number> {
  const safeLimit = Math.max(1, Math.min(1000, Math.floor(limit)));
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    DELETE FROM "CustomerSession"
    WHERE "id" IN (
      SELECT "id"
      FROM "CustomerSession"
      WHERE "expiresAt" < (NOW() AT TIME ZONE 'UTC') - INTERVAL '5 minutes'
      ORDER BY "expiresAt" ASC
      LIMIT ${safeLimit}
    )
    RETURNING "id"
  `;
  return rows.length;
}

function triggerBestEffortExpiredSessionCleanup(): void {
  const now = Date.now();
  if (now - lastExpiredCleanupMs < 60_000) return;
  lastExpiredCleanupMs = now;
  void cleanupExpiredCustomerSessions(100).catch(() => {});
}

export async function createPersistentCustomerSession(params: {
  userId: string;
  tokenId: string;
  expiresAt: Date;
}): Promise<{ id: string }> {
  const created = await prisma.customerSession.create({
    data: {
      userId: params.userId,
      tokenId: params.tokenId,
      expiresAt: params.expiresAt,
    },
    select: { id: true },
  });
  triggerBestEffortExpiredSessionCleanup();
  return created;
}

export async function revokePersistentCustomerSession(
  tokenId: string,
  userId?: string
): Promise<number> {
  const result = await prisma.customerSession.updateMany({
    where: userId
      ? { tokenId, userId, revokedAt: null }
      : { tokenId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

export async function revokeAllUserCustomerSessions(
  userId: string,
  revokedAt = new Date()
): Promise<number> {
  const result = await prisma.customerSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt },
  });
  return result.count;
}

export async function validatePersistentCustomerSession(tokenClaims: {
  sub: string;
  jti: string;
}): Promise<PersistentCustomerAuthResult> {
  try {
    const session = await prisma.customerSession.findUnique({
      where: { tokenId: tokenClaims.jti },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            authProvider: true,
            customerId: true,
          },
        },
      },
    });

    if (!session) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Customer session not found or no longer active",
      };
    }

    if (session.userId !== tokenClaims.sub) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Invalid session ownership",
      };
    }

    if (session.revokedAt !== null) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Customer session has been revoked",
      };
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Customer session expired",
      };
    }

    if (!session.user) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Account no longer active",
      };
    }

    if (session.user.role !== "CUSTOMER") {
      await prisma.customerSession.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return {
        authorized: false,
        status: 403,
        error: "Forbidden: Customer account required",
      };
    }

    return {
      authorized: true,
      user: {
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: "customer",
        authProvider: session.user.authProvider,
        customerId: session.user.customerId || undefined,
      },
      sessionId: session.id,
    };
  } catch (error) {
    console.error("[CUSTOMER_SESSION_FAIL_CLOSED]", {
      message: error instanceof Error ? error.message : "Database unavailable",
    });
    return {
      authorized: false,
      status: 503,
      error: "Authentication verification temporarily unavailable",
    };
  }
}
