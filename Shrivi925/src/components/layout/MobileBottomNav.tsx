"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const currentPath = pathname ?? "";
  const { cartCount, setCartOpen } = useStore();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-outline px-md py-xs grid grid-cols-4 text-center"
    >
      <Link
        href="/"
        prefetch={true}
        className={`flex flex-col items-center gap-0.5 py-xs ${
          currentPath === "/" ? "text-primary" : "text-on-surface-variant hover:text-primary"
        }`}
      >
        <Home className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
        <span className="font-label text-label-sm">Home</span>
      </Link>
      <Link
        href="/collections"
        prefetch={true}
        className={`flex flex-col items-center gap-0.5 py-xs ${
          currentPath.startsWith("/collections")
            ? "text-primary"
            : "text-on-surface-variant hover:text-primary"
        }`}
      >
        <LayoutGrid className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
        <span className="font-label text-label-sm">Shop</span>
      </Link>
      <Link
        href="/wishlist"
        prefetch={true}
        className={`flex flex-col items-center gap-0.5 py-xs ${
          currentPath.startsWith("/wishlist")
            ? "text-primary"
            : "text-on-surface-variant hover:text-primary"
        }`}
      >
        <Heart className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
        <span className="font-label text-label-sm">Wishlist</span>
      </Link>
      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="relative flex flex-col items-center gap-0.5 py-xs text-on-surface-variant hover:text-primary"
      >
        <ShoppingBag className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
        <span className="font-label text-label-sm tabular-nums">Bag ({cartCount})</span>
      </button>
    </nav>
  );
}
