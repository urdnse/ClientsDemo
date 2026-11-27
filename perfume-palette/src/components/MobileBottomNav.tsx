"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Home, Sparkles } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { wishlist, setQuizOpen, setWishlistOpen } = useStore();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-outline-variant/20"
    >
      <div className="flex justify-around items-center h-16 px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 w-16 h-14 transition-colors ${
            pathname === "/" ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Home</span>
        </Link>

        <Link
          href="/shop"
          className={`flex flex-col items-center justify-center gap-1 w-16 h-14 transition-colors ${
            pathname === "/shop" || pathname === "/search"
              ? "text-primary"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Discover</span>
        </Link>

        <button
          type="button"
          onClick={() => setQuizOpen(true)}
          className="flex flex-col items-center justify-center gap-1 w-16 h-14 text-on-surface-variant hover:text-primary transition-colors"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Quiz</span>
        </button>

        <button
          type="button"
          onClick={() => setWishlistOpen(true)}
          className="relative flex flex-col items-center justify-center gap-1 w-16 h-14 text-on-surface-variant hover:text-primary transition-colors"
        >
          <Heart className="w-5 h-5" />
          {wishlist.length > 0 && (
            <span className="absolute top-1.5 right-3.5 w-4 h-4 rounded-full bg-primary text-on-primary text-[9px] font-bold flex items-center justify-center">
              {wishlist.length}
            </span>
          )}
          <span className="text-[10px] uppercase tracking-wider font-medium">Saved</span>
        </button>
      </div>
    </nav>
  );
}
