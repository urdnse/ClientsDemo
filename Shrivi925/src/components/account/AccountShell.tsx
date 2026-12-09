"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  User,
  LayoutDashboard,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

const ACCOUNT_LINKS = [
  { href: "/account", label: "Dashboard", icon: LayoutDashboard },
  { href: "/account/profile", label: "My Profile", icon: User },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/addresses", label: "Saved Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, logout } = useStore();

  useEffect(() => {
    if (!authLoading && !user) {
      const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${target}`);
    }
  }, [authLoading, user, pathname, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  if (authLoading || !user) {
    return (
      <div className="shrivi-container py-xl md:py-2xl">
        <div className="bg-surface-container border border-outline rounded-sm p-xl animate-pulse space-y-md">
          <div className="h-4 w-32 bg-surface-container-low rounded" />
          <div className="h-8 w-56 bg-surface-container-low rounded" />
          <div className="h-40 w-full bg-surface-container-low rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl flex flex-col md:flex-row md:items-end justify-between gap-sm">
        <div>
          <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest block mb-xs">
            Customer Account
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            {title}
          </h1>
          {subtitle && (
            <p className="font-body text-body-md text-on-surface-variant mt-xs">
              {subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-xs font-label text-label-sm uppercase text-on-surface-variant hover:text-primary self-start md:self-auto"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Mobile Horizontal Nav */}
      <nav
        aria-label="Account navigation"
        className="lg:hidden flex items-center gap-sm overflow-x-auto pb-md mb-lg"
      >
        {ACCOUNT_LINKS.map((item) => {
          const currentPath = pathname ?? "";
          const active =
            item.href === "/account"
              ? currentPath === "/account"
              : currentPath.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-md py-xs rounded-full border font-label text-label-sm uppercase whitespace-nowrap ${
                active
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container text-on-surface border-outline"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-surface-container border border-outline rounded-sm p-md">
          <ul className="flex flex-col gap-xs">
            {ACCOUNT_LINKS.map((item) => {
              const Icon = item.icon;
              const currentPath = pathname ?? "";
              const active =
                item.href === "/account"
                  ? currentPath === "/account"
                  : currentPath.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-sm px-md py-sm rounded-sm font-body text-body-sm transition-colors ${
                      active
                        ? "bg-primary text-on-primary"
                        : "text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
