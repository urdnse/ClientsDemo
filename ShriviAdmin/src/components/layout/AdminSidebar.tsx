"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasPermission, type AdminPermission } from "@/lib/permissions";
import type { AdminSessionUser } from "@/lib/server-auth";

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  user?: AdminSessionUser;
  permissions?: AdminPermission[];
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

const NAV_ITEMS: Array<{
  label: string;
  path: string;
  icon: string;
  permission: AdminPermission;
}> = [
  { label: "Dashboard", path: "/dashboard", icon: "dashboard", permission: "dashboard:read" },
  { label: "Products", path: "/products", icon: "diamond", permission: "products:read" },
  { label: "Bulk Import", path: "/products/bulk-import", icon: "upload_file", permission: "products:import" },
  { label: "Categories", path: "/categories", icon: "category", permission: "categories:read" },
  { label: "Inventory", path: "/inventory", icon: "inventory_2", permission: "inventory:read" },
  { label: "Orders", path: "/orders", icon: "shopping_bag", permission: "orders:read" },
  { label: "Customers", path: "/customers", icon: "group", permission: "customers:read" },
  { label: "Payments", path: "/payments", icon: "payments", permission: "payments:read" },
  { label: "Coupons & Offers", path: "/coupons", icon: "loyalty", permission: "coupons:read" },
  { label: "Shipping", path: "/shipping", icon: "local_shipping", permission: "shipping:read" },
  { label: "Analytics", path: "/analytics", icon: "monitoring", permission: "analytics:read" },
  { label: "Store Settings", path: "/settings", icon: "settings", permission: "settings:read" },
];

function getInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminSidebar({
  isOpen,
  onClose,
  user,
  permissions,
  onLogout,
  isLoggingOut = false,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const currentPath = pathname ?? "";

  const normalizedPathname =
    currentPath === "/admin" || currentPath === "/admin/"
      ? "/dashboard"
      : currentPath.startsWith("/admin/")
        ? currentPath.slice(6)
        : currentPath;

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (permissions && permissions.length > 0) {
      return permissions.includes(item.permission);
    }
    return hasPermission(user?.role, item.permission);
  });

  const roleLabel = user?.role === "admin" ? "Administrator" : "Staff Member";

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen w-72 bg-secondary-container z-50 flex flex-col justify-between overflow-y-auto shadow-[4px_0_24px_rgba(0,0,0,0.4)] transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Header Brand Section */}
          <div className="p-space-lg flex flex-col gap-space-xs relative">
            <div className="flex items-center justify-between">
              <Link href="/dashboard" className="flex items-center gap-space-md group">
                <div className="w-10 h-10 rounded-lg bg-surface-container-high/80 border border-primary/30 flex items-center justify-center text-primary shadow-inner">
                  <span className="material-symbols-outlined text-[24px]">diamond</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-headline-md text-headline-md text-primary tracking-wider leading-none font-bold">
                    SHRIVI
                  </span>
                  <span className="font-label-md text-[10px] text-on-secondary-container tracking-widest uppercase mt-1 font-bold">
                    Riddhi Jewellers
                  </span>
                </div>
              </Link>
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/60"
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="mt-space-sm pt-space-xs">
              <span className="font-label-md text-label-md uppercase tracking-widest text-primary-fixed-dim/70">
                Store Management
              </span>
            </div>
          </div>

          {/* Role-Filtered Navigation Items */}
          <nav className="flex flex-col gap-1 px-space-md">
            {visibleNavItems.map((item) => {
              const isActive =
                normalizedPathname === item.path ||
                (item.path === "/products"
                  ? normalizedPathname.startsWith("/products/") &&
                    !normalizedPathname.startsWith("/products/bulk-import")
                  : item.path !== "/dashboard" && normalizedPathname.startsWith(item.path));

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={onClose}
                  className={`group flex items-center gap-space-md px-space-md py-space-sm rounded-lg transition-all ${
                    isActive
                      ? "bg-primary text-on-primary font-bold shadow-[0_0_16px_rgba(198,166,107,0.3)]"
                      : "text-on-surface-variant hover:bg-surface-container-high/60 hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span className="font-body-md text-body-md font-semibold tracking-wide">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions & Profile */}
        <div className="p-space-md flex flex-col gap-space-sm bg-surface-container-lowest/40 backdrop-blur-md">
          {(permissions && permissions.length > 0
            ? permissions.includes("settings:read")
            : hasPermission(user?.role, "settings:read")) && (
            <Link
              href="/settings"
              onClick={onClose}
              className="flex items-center gap-space-sm px-space-sm py-space-xs text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
              <span className="font-body-sm text-body-sm">Admin Settings</span>
            </Link>
          )}

          <div className="flex items-center gap-space-sm px-space-sm py-space-xs rounded bg-surface-container-low/70">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-label-md text-[10px] text-on-surface-variant tracking-wider uppercase font-semibold">
              Authenticated Session
            </span>
          </div>

          <div className="flex items-center justify-between p-space-sm rounded-lg bg-surface-container">
            <div className="flex items-center gap-space-sm min-w-0">
              <div className="w-8 h-8 rounded-full bg-surface-container-high border border-primary/40 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                {getInitials(user?.name)}
              </div>
              <div className="flex flex-col truncate">
                <span className="font-title-md text-body-sm text-on-surface truncate font-semibold">
                  {user?.name || "Admin User"}
                </span>
                <span className="font-label-md text-[10px] text-primary truncate">
                  {roleLabel}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className="text-on-surface-variant hover:text-primary transition-colors shrink-0 p-1 disabled:opacity-50 disabled:cursor-not-allowed"
              title={isLoggingOut ? "Signing Out..." : "Sign Out"}
              aria-label="Sign Out"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
