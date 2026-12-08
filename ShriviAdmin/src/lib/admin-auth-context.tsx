"use client";

import React, { createContext, useContext } from "react";
import type { AdminPermission } from "@/lib/permissions";
import type { AdminSessionUser } from "@/lib/server-auth";

export interface AdminAuthContextValue {
  user: AdminSessionUser | null;
  permissions: AdminPermission[];
  can: (permission: AdminPermission) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  user: null,
  permissions: [],
  can: () => false,
});

export function AdminAuthProvider({
  user,
  permissions,
  children,
}: {
  user: AdminSessionUser;
  permissions: AdminPermission[];
  children: React.ReactNode;
}) {
  return (
    <AdminAuthContext.Provider
      value={{
        user,
        permissions,
        can: (permission: AdminPermission) => permissions.includes(permission),
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  return useContext(AdminAuthContext);
}
