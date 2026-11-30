"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AdminHeaderProps {
  onMenuToggle?: () => void;
}

export default function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const pathname = usePathname();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const getPageTitle = (path: string) => {
    if (path.startsWith("/products/new")) return "Add New Masterpiece";
    if (path.startsWith("/products")) return "Product Catalogue";
    if (path.startsWith("/categories")) return "Categories & Collections";
    if (path.startsWith("/inventory")) return "Inventory Vault Ledger";
    if (path.startsWith("/orders")) return "Orders & Fulfillment";
    if (path.startsWith("/customers")) return "Patron Guild Directory";
    if (path.startsWith("/payments")) return "Treasury & Settlements";
    if (path.startsWith("/coupons")) return "Coupons & Privileges";
    if (path.startsWith("/shipping")) return "Logistics & White Glove Dispatch";
    if (path.startsWith("/analytics")) return "Performance Analytics";
    if (path.startsWith("/settings")) return "Store Settings";
    return "Salon Overview";
  };

  return (
    <header className="h-16 w-full px-4 lg:px-space-xl flex items-center justify-between gap-space-md border-t border-surface-container-high/40">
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
            <span className="text-on-surface-variant/80 hidden sm:inline">SHRIVI Admin</span>
            <span className="material-symbols-outlined text-[14px] hidden sm:inline">chevron_right</span>
            <span className="text-primary font-bold tracking-wide truncate">{getPageTitle(pathname)}</span>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-space-sm py-0.5 rounded-full bg-surface-container-high">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="font-label-md text-[10px] text-on-surface-variant uppercase tracking-wider font-semibold">
              925 Store Online
            </span>
          </div>
        </div>

        {/* Right: Search, Live Store, Notifications & Avatar */}
        <div className="flex items-center gap-space-sm sm:gap-space-md shrink-0">
          {/* Quick Search */}
          <div className="relative hidden md:block w-64 lg:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, SKUs, patrons..."
              className="w-full bg-surface-container-low text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-14 py-space-xs rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-inner border border-surface-container-high/40"
            />
            <span className="absolute right-2.5 top-2 font-tabular-data text-[10px] text-outline bg-surface-container-highest px-1.5 py-0.5 rounded">
              ⌘K
            </span>
          </div>

          {/* Live Store Link */}
          <a
            href="https://shrivi.bringx.bond"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary hover:text-primary-fixed font-label-md text-label-md transition-all shadow-sm border border-primary/20"
          >
            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            <span>View Live Store</span>
          </a>

          {/* Notifications Button */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-space-xs text-on-surface-variant hover:text-on-surface rounded-lg hover:bg-surface-container transition-colors"
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary ring-2 ring-surface"></span>
            </button>

            {/* Notifications Panel */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface-container-lowest border border-surface-container-high shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-surface-container-high">
                  <div className="flex items-center gap-2">
                    <span className="font-title-md text-body-md text-on-surface font-semibold">
                      Atelier Notifications
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary font-tabular-data text-[10px]">
                      3 New
                    </span>
                  </div>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-outline hover:text-on-surface text-xs"
                  >
                    Close
                  </button>
                </div>
                <div className="flex flex-col gap-3 py-3 max-h-72 overflow-y-auto">
                  <div className="flex items-start gap-3 p-2 rounded-lg bg-surface-container-low/80 hover:bg-surface-container">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0"></div>
                    <div className="flex flex-col text-xs">
                      <span className="text-on-surface font-medium">New Order #SH-9042 received</span>
                      <span className="text-outline">Aanya Mehta • ₹3,450 (Razorpay Captured)</span>
                      <span className="text-primary-fixed font-tabular-data text-[10px] mt-0.5">5m ago</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-2 rounded-lg bg-surface-container-low/80 hover:bg-surface-container">
                    <div className="w-2 h-2 rounded-full bg-secondary mt-1.5 shrink-0"></div>
                    <div className="flex flex-col text-xs">
                      <span className="text-on-surface font-medium">Low Stock Warning: Silver Floral Studs</span>
                      <span className="text-outline">Remaining Stock: 5 units (Vault B)</span>
                      <span className="text-secondary-fixed-dim font-tabular-data text-[10px] mt-0.5">25m ago</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-2 rounded-lg bg-surface-container-low/80 hover:bg-surface-container">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 shrink-0"></div>
                    <div className="flex flex-col text-xs">
                      <span className="text-on-surface font-medium">Treasury Settlement Completed</span>
                      <span className="text-outline">₹14,504 credited via HDFC NetBanking</span>
                      <span className="text-outline font-tabular-data text-[10px] mt-0.5">2h ago</span>
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-surface-container-high text-center">
                  <Link
                    href="/orders"
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    View All Orders & Activity
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Director Avatar */}
          <Link href="/settings" className="flex items-center pl-space-xs group">
            <div className="w-8 h-8 rounded-full bg-surface-container-high border border-primary/40 flex items-center justify-center text-primary font-bold text-xs ring-1 ring-primary/40 group-hover:ring-primary transition-all">
              RS
            </div>
          </Link>
        </div>
    </header>
  );
}
