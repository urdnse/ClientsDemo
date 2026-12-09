"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import type { AdminSessionUser } from "@/lib/server-auth";

interface AdminHeaderProps {
  onMenuToggle?: () => void;
  user?: AdminSessionUser;
  storefrontUrlProp?: string;
}

function getInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getStorefrontUrl(): string {
  const configured = process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (apiUrl) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      // Fallback handled below
    }
  }
  return process.env.NODE_ENV === "production"
    ? "https://shrivi.bringx.bond"
    : "http://localhost:3000";
}

export default function AdminHeader({
  onMenuToggle,
  user,
  storefrontUrlProp,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const storefrontUrl = storefrontUrlProp?.trim().replace(/\/$/, "") || getStorefrontUrl();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  };

  const getPageTitle = (path: string) => {
    const normalizedPath =
      path === "/admin" || path === "/admin/"
        ? "/dashboard"
        : path.startsWith("/admin/")
          ? path.slice(6)
          : path;
    if (normalizedPath.startsWith("/products/new")) return "Add Product";
    if (normalizedPath.startsWith("/products")) return "Products";
    if (normalizedPath.startsWith("/categories")) return "Categories";
    if (normalizedPath.startsWith("/inventory")) return "Inventory";
    if (normalizedPath.startsWith("/orders")) return "Orders";
    if (normalizedPath.startsWith("/customers")) return "Customers";
    if (normalizedPath.startsWith("/payments")) return "Payments";
    if (normalizedPath.startsWith("/coupons")) return "Coupons & Offers";
    if (normalizedPath.startsWith("/shipping")) return "Shipping";
    if (normalizedPath.startsWith("/analytics")) return "Analytics";
    if (normalizedPath.startsWith("/settings")) return "Store Settings";
    return "Dashboard";
  };

  return (
    <div className="h-16 w-full px-4 lg:px-space-xl flex items-center justify-between gap-space-md border-t border-surface-container-high/40">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-space-md min-w-0">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          aria-label="Open Navigation Menu"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        <div className="flex items-center gap-space-xs font-body-sm text-body-sm text-on-surface-variant truncate">
          <span className="text-on-surface-variant/80 hidden sm:inline">Admin</span>
          <span className="material-symbols-outlined text-[14px] hidden sm:inline">chevron_right</span>
          <span className="text-primary font-bold tracking-wide truncate">{getPageTitle(pathname ?? "")}</span>
        </div>

        <div className="hidden xl:flex items-center gap-2 px-space-sm py-0.5 rounded-full bg-surface-container-high">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="font-label-md text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
            Store Connected
          </span>
        </div>
      </div>

      {/* Right: Quick Product Search, View Store, Operations Popover & Avatar */}
      <div className="flex items-center gap-space-sm sm:gap-space-md shrink-0">
        <form onSubmit={handleQuickSearchSubmit} className="relative hidden md:block w-64 lg:w-72">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
            search
          </span>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products (Enter)..."
            aria-label="Quick search products"
            className="w-full bg-surface-container-low text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-14 py-space-xs rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-inner border border-surface-container-high/40"
          />
          <span className="absolute right-2.5 top-2 font-tabular-data text-[10px] text-outline bg-surface-container-highest px-1.5 py-0.5 rounded pointer-events-none">
            ⌘K
          </span>
        </form>

        {/* View Storefront Button */}
        <Link
          href={storefrontUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:flex items-center gap-1.5 px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary hover:text-primary-fixed font-label-md text-label-md transition-all shadow-sm border border-primary/20"
          title={`Open Storefront (${storefrontUrl})`}
        >
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          <span>View Store</span>
        </Link>

        {/* Operational Status Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            aria-label="View Store Alerts & Shortcuts"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
          </button>

          {showNotifications && (
            <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-2rem)] sm:w-80 rounded-xl bg-surface-container-high border border-primary/20 shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-surface-container-highest">
                <span className="font-title-md text-body-md text-on-surface font-semibold">
                  Operations &amp; Alerts
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-outline hover:text-on-surface text-xs"
                >
                  Close
                </button>
              </div>
              <p className="text-xs text-on-surface-variant py-3 leading-relaxed">
                Live push alerts are not enabled. Review current database orders and stock alerts directly below:
              </p>
              <div className="flex flex-col gap-2 pb-1">
                <Link
                  href="/orders"
                  onClick={() => setShowNotifications(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low/80 hover:bg-surface-container text-xs font-semibold text-primary"
                >
                  <span>Inspect Live Orders</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
                <Link
                  href="/inventory"
                  onClick={() => setShowNotifications(false)}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-low/80 hover:bg-surface-container text-xs font-semibold text-primary"
                >
                  <span>Check Low Stock Alerts</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Badge */}
        <div
          className="w-8 h-8 rounded-full bg-surface-container border border-primary/30 flex items-center justify-center text-primary font-bold text-xs"
          title={user ? `${user.name} (${user.role})` : "Admin"}
        >
          {getInitials(user?.name)}
        </div>
      </div>
    </div>
  );
}
