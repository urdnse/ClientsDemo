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

export function authenticateRequest(request: Request): AuthenticatedUser | null {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7).trim();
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
