export type AdminRole = "admin" | "staff" | "customer";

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

export const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  admin: ADMIN_PERMISSIONS,
  staff: STAFF_PERMISSIONS,
  customer: [],
};

export function hasPermission(
  role: string | undefined,
  permission: AdminPermission
): boolean {
  if (!role || !(role in ROLE_PERMISSIONS)) return false;
  return ROLE_PERMISSIONS[role as AdminRole].includes(permission);
}

const ROUTE_PERMISSION_MAP: Array<{ prefix: string; permission: AdminPermission }> = [
  { prefix: "/dashboard", permission: "dashboard:read" },
  { prefix: "/products/bulk-import", permission: "products:import" },
  { prefix: "/products/new", permission: "products:write" },
  { prefix: "/products", permission: "products:read" },
  { prefix: "/categories", permission: "categories:read" },
  { prefix: "/inventory", permission: "inventory:read" },
  { prefix: "/orders", permission: "orders:read" },
  { prefix: "/customers", permission: "customers:read" },
  { prefix: "/shipping", permission: "shipping:read" },
  { prefix: "/coupons", permission: "coupons:read" },
  { prefix: "/payments", permission: "payments:read" },
  { prefix: "/analytics", permission: "analytics:read" },
  { prefix: "/settings", permission: "settings:read" },
];

export function canAccessAdminRoute(
  role: string | undefined,
  pathname: string
): boolean {
  if (role !== "admin" && role !== "staff") {
    return false;
  }

  const normalized = pathname.startsWith("/admin")
    ? pathname.slice(6) || "/dashboard"
    : pathname;

  for (const rule of ROUTE_PERMISSION_MAP) {
    if (normalized === rule.prefix || normalized.startsWith(`${rule.prefix}/`)) {
      return hasPermission(role, rule.permission);
    }
  }

  return role === "admin" || role === "staff";
}
