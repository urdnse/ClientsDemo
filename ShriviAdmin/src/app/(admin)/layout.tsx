import React from "react";
import { redirect } from "next/navigation";
import AdminShellClient from "@/components/layout/AdminShellClient";
import { getServerAdminSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerAdminSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AdminShellClient user={session.user} permissions={session.permissions}>
      {children}
    </AdminShellClient>
  );
}
