import React from "react";
import { redirect } from "next/navigation";
import AdminShellClient from "@/components/layout/AdminShellClient";
import { getServerAdminSessionResult } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionResult = await getServerAdminSessionResult();

  if (sessionResult.status === "invalid") {
    redirect("/api/admin/auth/cleanup");
  }

  if (sessionResult.status === "unavailable") {
    redirect("/login?reason=unavailable");
  }

  if (sessionResult.status === "unauthenticated") {
    redirect("/login");
  }

  const storefrontUrl =
    process.env.STOREFRONT_URL?.trim() ||
    process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim() ||
    undefined;
  const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <AdminShellClient
      user={sessionResult.data.user}
      permissions={sessionResult.data.permissions}
      storefrontUrl={storefrontUrl}
      demoMode={demoMode}
    >
      {children}
    </AdminShellClient>
  );
}
