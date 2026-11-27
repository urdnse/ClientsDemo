"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { BRAND_ASSETS } from "@/data/products";
import { useStore } from "@/context/StoreContext";

const NAV_LINKS = [
  { label: "Home", href: "/", match: (p: string) => p === "/" },
  {
    label: "Shop All",
    href: "/shop",
    match: (p: string, a: string | null, c: string | null) =>
      p === "/shop" && !a && !c,
  },
  {
    label: "Men",
    href: "/shop?audience=men",
    match: (p: string, a: string | null) => p === "/shop" && a === "men",
  },
  {
    label: "Women",
    href: "/shop?audience=women",
    match: (p: string, a: string | null) => p === "/shop" && a === "women",
  },
  {
    label: "Unisex",
    href: "/shop?audience=unisex",
    match: (p: string, a: string | null) => p === "/shop" && a === "unisex",
  },
  {
    label: "Combos",
    href: "/shop?category=combos",
    match: (p: string, _a: string | null, c: string | null) =>
      p === "/shop" && c === "combos",
  },
  {
    label: "About Us",
    href: "/#about",
    match: () => false,
  },
];

export function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const audienceParam = searchParams.get("audience");
  const categoryParam = searchParams.get("category");
  const { cartCount, wishlist, setMobileMenuOpen, setWishlistOpen } = useStore();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <>
      {/* A. Promotional Announcement Bar (Demo) */}
      <div className="w-full bg-[#202020] text-[#FAF8F3] py-2 px-4 text-center text-[11px] tracking-[0.18em] uppercase">
        <span>DESIGN DEMONSTRATION BY BRINGX</span>
        <span className="hidden sm:inline text-[#B99A65] mx-2.5">•</span>
        <span className="hidden sm:inline text-[#EDE7DC]/90">
          SAMPLE FRAGRANCE CATALOGUE &amp; DISCOVERY SETS (DEMO ONLY)
        </span>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2DCD0] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center text-[#202020] hover:text-[#B99A65] transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link href="/" className="flex items-center gap-2.5 group">
              <img
                src={BRAND_ASSETS.logo}
                alt="Perfume Palette Logo"
                className="h-7 sm:h-8 w-auto object-contain rounded-sm hidden sm:block"
              />
              <div className="flex flex-col">
                <span className="font-editorial text-lg sm:text-2xl tracking-[0.1em] text-[#202020] leading-none font-medium">
                  PERFUME PALETTE
                </span>
                <span className="hidden sm:block text-[9px] tracking-[0.26em] text-[#B99A65] uppercase mt-0.5 font-medium">
                  FINE FRAGRANCES
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {NAV_LINKS.map((item) => {
              const active = item.match(pathname, audienceParam, categoryParam);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "text-[#202020] font-semibold border-b-2 border-[#B99A65]"
                      : "text-[#77736D] hover:text-[#202020]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/search"
              aria-label="Search fragrances"
              className={`p-2 transition-colors ${
                pathname === "/search"
                  ? "text-[#B99A65]"
                  : "text-[#202020] hover:text-[#B99A65]"
              }`}
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              aria-label="Demo Account Info"
              onClick={() => setAccountOpen(true)}
              className="p-2 text-[#202020] hover:text-[#B99A65] transition-colors hidden sm:inline-flex"
            >
              <User className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => setWishlistOpen(true)}
              className="relative p-2 text-[#202020] hover:text-[#B99A65] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#B99A65] text-white text-[10px] flex items-center justify-center font-bold">
                  {wishlist.length}
                </span>
              )}
            </button>

            <Link
              href="/bag"
              aria-label="Shopping Bag"
              className={`relative p-2 transition-colors ${
                pathname === "/bag"
                  ? "text-[#B99A65]"
                  : "text-[#202020] hover:text-[#B99A65]"
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#202020] text-white text-[10px] flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Demo Account Info Modal (No real authentication) */}
      {accountOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-[#E2DCD0] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE7DC]">
              <h3 className="font-editorial text-xl text-[#202020]">
                Client Presentation Mode
              </h3>
              <button
                type="button"
                aria-label="Close account modal"
                onClick={() => setAccountOpen(false)}
                className="p-1 text-[#77736D] hover:text-[#202020]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#77736D] leading-relaxed">
              This is a frontend presentation prototype created by <strong className="text-[#202020]">BringX</strong>. Customer login, user accounts, and order history are intentionally disabled in demo mode.
            </p>
            <div className="bg-[#FAF8F3] border border-[#EDE7DC] p-3 text-xs text-[#77736D]">
              Your sample bag and wishlist items are saved temporarily in your browser&apos;s local storage during this preview.
            </div>
            <button
              type="button"
              onClick={() => setAccountOpen(false)}
              className="w-full bg-[#202020] text-white py-3 text-xs uppercase font-semibold tracking-widest hover:bg-[#B99A65] transition-colors"
            >
              Continue Exploring Demo
            </button>
          </div>
        </div>
      )}
    </>
  );
}
