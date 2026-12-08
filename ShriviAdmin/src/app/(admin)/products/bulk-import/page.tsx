"use client";

import React from "react";
import Link from "next/link";
import { useAdminAuth } from "@/lib/admin-auth-context";
import BulkImportWorkspace from "./components/BulkImportWorkspace";

export default function BulkImportPage() {
  const { can } = useAdminAuth();

  if (!can("products:import")) {
    return (
      <div className="p-8 max-w-xl flex flex-col gap-3">
        <div
          role="alert"
          className="p-4 rounded-xl bg-error-container/30 border border-error/50 text-error text-xs"
        >
          Access Denied: Only Administrator accounts with <code>products:import</code> permission may access Bulk Product Import.
        </div>
        <Link href="/products" className="text-xs text-primary font-semibold hover:underline">
          ← Back to Products
        </Link>
      </div>
    );
  }

  return <BulkImportWorkspace />;
}
