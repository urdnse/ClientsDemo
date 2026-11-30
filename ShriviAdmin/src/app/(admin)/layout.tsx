"use client";

import React, { useState } from "react";
import AdminSidebar from "@/components/layout/AdminSidebar";
import AdminHeader from "@/components/layout/AdminHeader";
import PreviewSafetyBanner from "@/components/layout/PreviewSafetyBanner";

export default function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <AdminSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        <header className="fixed top-0 left-0 lg:left-72 right-0 z-40 bg-surface/95 backdrop-blur-xl border-b border-surface-container-high/60 shadow-[0_1px_12px_rgba(0,0,0,0.15)] flex flex-col">
          <PreviewSafetyBanner />
          <AdminHeader onMenuToggle={() => setMobileMenuOpen(true)} />
        </header>
        <main className="w-full pt-28 flex-1 min-h-[calc(100vh-7rem)]">
          {children}
        </main>
      </div>
    </div>
  );
}
