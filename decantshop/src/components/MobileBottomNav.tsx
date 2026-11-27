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
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#131314]/95 backdrop-blur-xl border-t border-[#33302B]"
    >
      <div className="flex justify-around items-center h-16 px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 w-16 h-14 transition-colors ${
            pathname === "/" ? "text-[#E6C184]" : "text-[#B8B0A2] hover:text-[#F5F1E9]"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Home</span>
        </Link>

        <Link
          href="/shop"
          className={`flex flex-col items-center justify-center gap-1 w-16 h-14 transition-colors ${
            pathname === "/shop" || pathname === "/search"
              ? "text-[#E6C184]"
              : "text-[#B8B0A2] hover:text-[#F5F1E9]"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Decants</span>
        </Link>

        <button
          type="button"
          onClick={() => setQuizOpen(true)}
          className="flex flex-col items-center justify-center gap-1 w-16 h-14 text-[#B8B0A2] hover:text-[#E6C184] transition-colors"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[10px] uppercase tracking-wider font-medium">Finder</span>
        </button>

        <button
          type="button"
          onClick={() => setWishlistOpen(true)}
          className="relative flex flex-col items-center justify-center gap-1 w-16 h-14 text-[#B8B0A2] hover:text-[#E6C184] transition-colors"
        >
          <Heart className="w-5 h-5" />
          {wishlist.length > 0 && (
            <span className="absolute top-1.5 right-3.5 w-4 h-4 rounded-full bg-[#C9A66B] text-[#131314] text-[9px] font-bold flex items-center justify-center">
              {wishlist.length}
            </span>
          )}
          <span className="text-[10px] uppercase tracking-wider font-medium">Saved</span>
        </button>
      </div>
    </nav>
  );
}
