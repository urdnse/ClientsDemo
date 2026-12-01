/**
 * SHRIVI Server Middleware - Role-Based Access Control (RBAC)
 */

import { verifyToken } from "../auth/tokens";
import { UserRole } from "../types/api";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export const SESSION_COOKIE_NAME = "shrivi_session";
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
