"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "@/components/BrandLogo";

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
    label: "Discovery",
    href: "/shop?category=discovery-sets",
    match: (p: string, _a: string | null, c: string | null) =>
      p === "/shop" && c === "discovery-sets",
  },
  {
    label: "About",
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
      {/* Promotional / Location Announcement Bar */}
      <div className="w-full bg-[#0E0E0F] text-[#E6C184] py-2 px-4 text-center text-[10px] sm:text-[11px] tracking-[0.18em] uppercase border-b border-[#33302B]">
        <span>HYDERABAD, INDIA • PAN-INDIA SHIPPING</span>
        <span className="hidden sm:inline text-[#B8B0A2]/60 mx-2.5">•</span>
        <span className="hidden sm:inline text-[#B8B0A2]">
          3ML, 5ML, 10ML &amp; 20ML RETAIL DECANTS (DEMO)
        </span>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#131314]/95 backdrop-blur-xl border-b border-[#33302B] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center text-[#F5F1E9] hover:text-[#E6C184] transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link href="/">
              <BrandLogo />
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {NAV_LINKS.map((item) => {
              const active = item.match(pathname, audienceParam, categoryParam);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "text-[#E6C184] font-semibold border-b-2 border-[#C9A66B]"
                      : "text-[#B8B0A2] hover:text-[#F5F1E9]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/search"
              aria-label="Search decants"
              className={`p-2 transition-colors ${
                pathname === "/search"
                  ? "text-[#E6C184]"
                  : "text-[#B8B0A2] hover:text-[#F5F1E9]"
              }`}
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              aria-label="Demo Account Info"
              onClick={() => setAccountOpen(true)}
              className="p-2 text-[#B8B0A2] hover:text-[#F5F1E9] transition-colors hidden sm:inline-flex"
            >
              <User className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => setWishlistOpen(true)}
              className="relative p-2 text-[#B8B0A2] hover:text-[#F5F1E9] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#242325] border border-[#C9A66B] text-[#E6C184] text-[10px] flex items-center justify-center font-bold">
                  {wishlist.length}
                </span>
              )}
            </button>

            <Link
              href="/bag"
              aria-label="Shopping Bag"
              className={`relative p-2 transition-colors ${
                pathname === "/bag"
                  ? "text-[#E6C184]"
                  : "text-[#B8B0A2] hover:text-[#F5F1E9]"
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#C9A66B] text-[#131314] text-[10px] flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Demo Account Info Modal */}
      {accountOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#1C1B1C] border border-[#33302B] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#33302B]">
              <h3 className="font-editorial text-xl text-[#E6C184]">
                Decant Shop Presentation Mode
              </h3>
              <button
                type="button"
                aria-label="Close account modal"
                onClick={() => setAccountOpen(false)}
                className="p-1 text-[#B8B0A2] hover:text-[#F5F1E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#B8B0A2] leading-relaxed">
              This is an interactive frontend prototype for <strong className="text-[#F5F1E9]">Decant Shop</strong> (@decantshop.in). Customer authentication and order tracking are intentionally not connected in this demo.
            </p>
            <div className="bg-[#131314] border border-[#33302B] p-3 text-xs text-[#B8B0A2]">
              Your selected decant sizes, bag items, and wishlist are saved temporarily in browser localStorage.
            </div>
            <button
              type="button"
              onClick={() => setAccountOpen(false)}
              className="w-full bg-[#C9A66B] text-[#131314] py-3 text-xs uppercase font-bold tracking-widest hover:bg-[#E6C184] transition-colors"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      )}
    </>
  );
}
