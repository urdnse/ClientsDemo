/**
 * SHRIVI Persistent Admin Session Store
 *
 * Backs admin/staff JWT `jti` claims with Neon PostgreSQL `AdminSession` records
 * so logout revocation, role-downgrade invalidation, and multi-device sessions
 * enforce consistently across all serverless instances.
 */

import { prisma } from "../db/prisma";
import { User } from "../types/api";
import { AdminPermission, hasPermission, isAdminPortalRole } from "./permissions";

export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
export const LAST_USED_THROTTLE_MS = 5 * 60 * 1000; // ~5 minutes

export type PersistentAdminAuthResult =
  | {
      authorized: true;
      user: Omit<User, "passwordHash">;
      sessionId: string;
    }
  | {
      authorized: false;
      status: 401 | 403 | 503;
      error: string;
    };

function mapPrismaUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  avatar: string | null;
  createdAt: Date;
}): Omit<User, "passwordHash"> {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.toLowerCase() as User["role"],
    phone: user.phone || undefined,
    avatar: user.avatar || undefined,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function createPersistentAdminSession(params: {
  userId: string;
  tokenId: string;
  expiresAt: Date;
}): Promise<{ id: string }> {
  const created = await prisma.adminSession.create({
    data: {
      userId: params.userId,
      tokenId: params.tokenId,
      expiresAt: params.expiresAt,
      lastUsedAt: new Date(),
    },
    select: { id: true },
  });
  return created;
}

export async function revokePersistentAdminSession(
  tokenId: string,
  userId?: string
): Promise<number> {
  const result = await prisma.adminSession.updateMany({
    where: userId
      ? { tokenId, userId, revokedAt: null }
      : { tokenId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

export async function revokeAllUserAdminSessions(
  userId: string,
  revokedAt = new Date()
): Promise<number> {
  const result = await prisma.adminSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt },
  });
  return result.count;
}

export async function validatePersistentAdminSession(
  tokenClaims: { sub: string; jti: string },
  requiredPermission?: AdminPermission
): Promise<PersistentAdminAuthResult> {
  try {
    const session = await prisma.adminSession.findUnique({
      where: { tokenId: tokenClaims.jti },
      include: { user: true },
    });

    if (!session) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Admin session not found or no longer active",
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
        error: "Unauthorized: Admin session has been revoked",
      };
    }

    const now = new Date();
    if (session.expiresAt.getTime() <= now.getTime()) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Admin session expired",
      };
    }

    if (!session.user) {
      return {
        authorized: false,
        status: 401,
        error: "Unauthorized: Account no longer active",
      };
    }

    const safeUser = mapPrismaUser(session.user);

    if (!isAdminPortalRole(safeUser.role)) {
      // Role downgraded or disabled: revoke all active sessions for this user inside a transaction
      await prisma.$transaction([
        prisma.adminSession.updateMany({
          where: { userId: session.userId, revokedAt: null },
          data: { revokedAt: now },
        }),
      ]);

      return {
        authorized: false,
        status: 403,
        error: "Forbidden: Administrator or staff privileges required",
      };
    }

    if (requiredPermission && !hasPermission(safeUser.role, requiredPermission)) {
      return {
        authorized: false,
        status: 403,
        error: `Forbidden: Missing required permission '${requiredPermission}'`,
      };
    }

    const shouldTouchLastUsed =
      !session.lastUsedAt ||
      now.getTime() - session.lastUsedAt.getTime() >= LAST_USED_THROTTLE_MS;

    if (shouldTouchLastUsed) {
      await prisma.adminSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { lastUsedAt: now },
      });
    }

    return {
      authorized: true,
      user: safeUser,
      sessionId: session.id,
    };
  } catch (error) {
    console.error("[ADMIN_SESSION_FAIL_CLOSED]", {
      message: error instanceof Error ? error.message : "Unknown session validation error",
    });
    return {
      authorized: false,
      status: 503,
      error: "Service unavailable: Unable to validate admin session",
    };
  }
}
