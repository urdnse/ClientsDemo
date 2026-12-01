/**
 * SHRIVI Server Middleware - Role-Based Access Control (RBAC)
 */

import { verifyAdminToken, verifyToken } from "../auth/tokens";
import { AdminPermission, isAdminPortalRole } from "../auth/permissions";
import {
  PersistentAdminAuthResult,
  validatePersistentAdminSession,
} from "../auth/adminSessions";
import { UserRole } from "../types/api";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export const SESSION_COOKIE_NAME = "shrivi_session";
export const ADMIN_SESSION_COOKIE_NAME = "shrivi_admin_session";
export const ORDER_RECEIPT_COOKIE_NAME = "shrivi_order_receipt";

export function extractCookieValue(request: Request, cookieName: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");
  for (const entry of cookies) {
    const idx = entry.indexOf("=");
    if (idx === -1) continue;
    const name = entry.slice(0, idx).trim();
    if (name === cookieName) {
      const value = entry.slice(idx + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

export function authenticateRequest(request: Request): AuthenticatedUser | null {
  const authHeader = request.headers.get("Authorization");
  let token: string | null = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7).trim();
  } else {
    token = extractCookieValue(request, SESSION_COOKIE_NAME);
  }

  if (!token) {
    return null;
  }

  const payload = verifyToken(token);

  if (!payload) return null;

  return {
    userId: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

export function requireRole(
  user: AuthenticatedUser | null,
  allowedRoles: UserRole[]
): boolean {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}

export type RoleAuthResult =
  | { authorized: true; user: AuthenticatedUser }
  | { authorized: false; status: 401 | 403; error: string };

export function requireAuthorizedRole(
  request: Request,
  allowedRoles: UserRole[],
  options: {
    unauthorizedMessage?: string;
    forbiddenMessage?: string;
  } = {}
): RoleAuthResult {
  const user = authenticateRequest(request);
  if (!user) {
    return {
      authorized: false,
      status: 401,
      error: options.unauthorizedMessage || "Unauthorized: Missing or invalid credentials",
    };
  }

  if (!requireRole(user, allowedRoles)) {
    return {
      authorized: false,
      status: 403,
      error:
        options.forbiddenMessage ||
        "Forbidden: Administrator or staff privileges required",
    };
  }

  return { authorized: true, user };
}

export function extractAuthToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.substring(7).trim();
    if (bearer) return bearer;
  }
  return extractCookieValue(request, SESSION_COOKIE_NAME);
}

export function extractAdminAuthToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.substring(7).trim();
    if (bearer) return bearer;
  }
  return extractCookieValue(request, ADMIN_SESSION_COOKIE_NAME);
}

export type ServerAdminAuthResult = PersistentAdminAuthResult;

/**
 * Authenticates admin/staff requests against PostgreSQL AdminSession + live User role & RBAC.
 * Fails closed (401/403/503) if the token is missing, revoked, expired, downgraded, or DB fails.
 */
export async function requireServerAdminAuth(
  request: Request,
  requiredPermission?: AdminPermission
): Promise<ServerAdminAuthResult> {
  const token = extractAdminAuthToken(request);
  if (!token) {
    return {
      authorized: false,
      status: 401,
      error: "Unauthorized: Valid session required",
    };
  }

  const payload = verifyAdminToken(token);
  if (!payload) {
    return {
      authorized: false,
      status: 401,
      error: "Unauthorized: Valid session required",
    };
  }

  // Verified customer tokens never have AdminSession rows; fail explicitly with 403 Forbidden
  if (!isAdminPortalRole(payload.role)) {
    return {
      authorized: false,
      status: 403,
      error: "Forbidden: Administrator or staff privileges required",
    };
  }

  return validatePersistentAdminSession(
    { sub: payload.sub, jti: payload.jti },
    requiredPermission
  );
}
