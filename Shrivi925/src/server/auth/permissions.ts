/**
 * SHRIVI Admin Role-Based Access Control (RBAC) Permission Matrix
 *
 * Strictly enforced server-side from verified DB identity (never trusting browser role claims).
 */

import { UserRole } from "../types/api";

export type AdminPermission =
  | "dashboard:read"
  | "products:read"
  | "products:write"
  | "products:delete"
  | "products:import"
  | "categories:read"
  | "categories:write"
  | "inventory:read"
  | "inventory:write"
  | "orders:read"
  | "orders:write"
  | "customers:read"
  | "coupons:read"
  | "coupons:write"
  | "payments:read"
  | "payments:write"
  | "shipping:read"
  | "analytics:read"
  | "settings:read"
  | "settings:write"
  | "users:manage";

const STAFF_PERMISSIONS: readonly AdminPermission[] = [
  "dashboard:read",
  "products:read",
  "products:write",
  "categories:read",
  "inventory:read",
  "inventory:write",
  "orders:read",
  "orders:write",
  "customers:read",
  "shipping:read",
];

const ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  ...STAFF_PERMISSIONS,
  "products:delete",
  "products:import",
  "categories:write",
  "coupons:read",
  "coupons:write",
  "payments:read",
  "payments:write",
  "analytics:read",
  "settings:read",
  "settings:write",
  "users:manage",
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly AdminPermission[]> = {
  admin: ADMIN_PERMISSIONS,
  staff: STAFF_PERMISSIONS,
  customer: [],
};

export function isAdminPortalRole(role: string): role is "admin" | "staff" {
  return role === "admin" || role === "staff";
}

export function getPermissionsForRole(role: UserRole): AdminPermission[] {
  return [...(ROLE_PERMISSIONS[role] ?? [])];
}

export function hasPermission(role: UserRole, permission: AdminPermission): boolean {
  return (ROLE_PERMISSIONS[role] ?? []).includes(permission);
}
