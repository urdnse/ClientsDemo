"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const NAV_ITEMS = [
  { label: "Overview", path: "/dashboard", icon: "dashboard" },
  { label: "Products", path: "/products", icon: "diamond" },
  { label: "Categories", path: "/categories", icon: "category" },
  { label: "Inventory", path: "/inventory", icon: "inventory_2" },
  { label: "Orders", path: "/orders", icon: "shopping_bag" },
  { label: "Customers", path: "/customers", icon: "group" },
  { label: "Payments", path: "/payments", icon: "payments" },
  { label: "Coupons & Offers", path: "/coupons", icon: "loyalty" },
  { label: "Shipping", path: "/shipping", icon: "local_shipping" },
  { label: "Analytics", path: "/analytics", icon: "monitoring" },
  { label: "Store Settings", path: "/settings", icon: "settings" },
];

export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Backdrop */}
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
              {/* Mobile Close Button */}
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/60"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="mt-space-sm pt-space-xs">
              <span className="font-label-md text-label-md uppercase tracking-widest text-primary-fixed-dim/70">
                Atelier Administration
              </span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex flex-col gap-1 px-space-md">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.path ||
                (item.path !== "/dashboard" && pathname.startsWith(item.path));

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
                  <span className="font-body-md text-body-md font-semibold tracking-wide">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions & Profile */}
        <div className="p-space-md flex flex-col gap-space-sm bg-surface-container-lowest/40 backdrop-blur-md">
          <Link
            href="/settings"
            onClick={onClose}
            className="flex items-center gap-space-sm px-space-sm py-space-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">help</span>
            <span className="font-body-sm text-body-sm">Help & Concierge Support</span>
          </Link>

          <div className="flex items-center gap-space-sm px-space-sm py-space-xs rounded bg-surface-container-low/70">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-label-md text-[10px] text-on-surface-variant tracking-wider uppercase font-semibold">
              Live Store • Sync Active
            </span>
          </div>

          <div className="flex items-center justify-between p-space-sm rounded-lg bg-surface-container">
            <div className="flex items-center gap-space-sm min-w-0">
              <div className="w-8 h-8 rounded-full bg-surface-container-high border border-primary/40 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                RS
              </div>
              <div className="flex flex-col truncate">
                <span className="font-title-md text-body-sm text-on-surface truncate font-semibold">
                  Riddhi Sharma
                </span>
                <span className="font-label-md text-[10px] text-primary truncate">
                  Store Director
                </span>
              </div>
            </div>
            <Link
              href="/login"
              className="text-on-surface-variant hover:text-primary transition-colors shrink-0 p-1"
              title="Sign out of Atelier Vault"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
