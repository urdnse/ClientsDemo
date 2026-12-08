"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "@/components/layout/AdminSidebar";
import AdminHeader from "@/components/layout/AdminHeader";
import { adminApi } from "@/lib/api-client";
import { AdminAuthProvider } from "@/lib/admin-auth-context";
import { performAdminLogout } from "@/lib/logout-flow";
import { canAccessAdminRoute, type AdminPermission } from "@/lib/permissions";
import type { AdminSessionUser } from "@/lib/server-auth";

interface AdminShellClientProps {
  user: AdminSessionUser;
  permissions: AdminPermission[];
  storefrontUrl?: string;
  demoMode?: boolean;
  children: React.ReactNode;
}

export default function AdminShellClient({
  user,
  permissions,
  storefrontUrl,
  demoMode,
  children,
}: AdminShellClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const isRouteAllowed = canAccessAdminRoute(user.role, pathname ?? "");

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError(null);

    const outcome = await performAdminLogout(
      () => adminApi.auth.logout(),
      () => {
        router.replace("/login");
        router.refresh();
      }
    );

    if (!outcome.ok) {
      setLogoutError(outcome.error);
      setIsLoggingOut(false);
    }
  };

  const isDemoMode = demoMode ?? process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <AdminSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        user={user}
        permissions={permissions}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        <header className="fixed top-0 left-0 lg:left-72 right-0 z-40 bg-surface/95 backdrop-blur-xl border-b border-surface-container-high/60 shadow-[0_1px_12px_rgba(0,0,0,0.15)] flex flex-col">
          {isDemoMode && (
            <div
              role="status"
              className="w-full px-4 py-1.5 bg-amber-950/90 border-b border-amber-500/40 text-amber-200 text-[11px] font-semibold text-center tracking-wide"
            >
              PRIVATE DEMO ENVIRONMENT — Sample Fictional Data Only — Not Connected to Live Production
            </div>
          )}
          <AdminHeader
            onMenuToggle={() => setMobileMenuOpen(true)}
            user={user}
            storefrontUrlProp={storefrontUrl}
          />
        </header>
        <main
          className={`w-full flex-1 min-h-[calc(100vh-5rem)] ${
            isDemoMode ? "pt-28 sm:pt-24" : "pt-20"
          }`}
        >
          {logoutError && (
            <div
              role="alert"
              className="mx-6 mt-4 p-3.5 rounded-lg bg-error-container/40 border border-error text-error text-xs flex items-center justify-between gap-3"
            >
              <span>{logoutError}</span>
              <button
                type="button"
                onClick={() => setLogoutError(null)}
                className="text-error hover:opacity-80 font-semibold shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}
          {isRouteAllowed ? (
            <AdminAuthProvider user={user} permissions={permissions}>
              {children}
            </AdminAuthProvider>
          ) : (
            <div className="p-8 max-w-xl mx-auto mt-12 rounded-xl bg-surface-container-low border border-error/40 shadow-xl text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-error">
                gpp_bad
              </span>
              <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold">
                Access Restricted (403)
              </h1>
              <p className="text-sm text-on-surface-variant">
                Your role ({user.role.toUpperCase()}) does not have permission to access this module.
              </p>
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold border border-primary/20"
              >
                Return to Dashboard
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
