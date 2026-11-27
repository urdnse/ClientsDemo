"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, Sparkles } from "lucide-react";
import { BRAND_ASSETS } from "@/data/products";
import { useStore } from "@/context/StoreContext";

const NAV_LINKS = [
  { label: "Home", href: "/", match: (p: string) => p === "/" },
  {
    label: "Shop",
    href: "/shop",
    match: (p: string, q: string | null) => p === "/shop" && !q,
  },
  {
    label: "Men",
    href: "/shop?audience=men",
    match: (p: string, q: string | null) => p === "/shop" && q === "men",
  },
  {
    label: "Women",
    href: "/shop?audience=women",
    match: (p: string, q: string | null) => p === "/shop" && q === "women",
  },
  {
    label: "Unisex",
    href: "/shop?audience=unisex",
    match: (p: string, q: string | null) => p === "/shop" && q === "unisex",
  },
  {
    label: "About",
    href: "/#about",
    match: () => false,
  },
  {
    label: "Contact",
    href: "/#contact",
    match: () => false,
  },
];

export function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const audienceParam = searchParams.get("audience");
  const { cartCount, wishlist, setMobileMenuOpen, setWishlistOpen, setQuizOpen } = useStore();

  return (
    <>
      {/* Top Announcement & Demo Bar */}
      <div className="w-full bg-surface-container-high py-2 px-4 text-center text-[11px] sm:text-xs text-primary tracking-[0.2em] uppercase border-b border-outline-variant/20">
        <span>DISCOVER YOUR SIGNATURE FRAGRANCE</span>
        <span className="hidden sm:inline text-on-surface-variant/60 mx-3">•</span>
        <span className="hidden sm:inline text-on-surface-variant/80 tracking-[0.12em]">
          BRINGX INTERACTIVE PROTOTYPE
        </span>
      </div>

      {/* Sticky Glassmorphism Header */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/15 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center text-on-surface hover:text-primary transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link href="/" className="flex items-center gap-3 group">
              <img
                src={BRAND_ASSETS.logo}
                alt="Perfume Palette Logo"
                className="h-7 sm:h-8 w-auto object-contain hidden sm:block"
              />
              <div className="flex flex-col">
                <span className="font-editorial text-lg sm:text-2xl tracking-[0.12em] text-primary leading-none">
                  PERFUME PALETTE
                </span>
                <span className="hidden sm:block text-[9px] tracking-[0.28em] text-on-surface-variant uppercase mt-0.5">
                  ATELIER
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-2">
            {NAV_LINKS.map((item) => {
              const active = item.match(pathname, audienceParam);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`px-3.5 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-primary text-on-primary font-semibold"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setQuizOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-wider border border-primary/40 text-primary hover:bg-primary/10 transition-colors mr-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Scent Finder
            </button>

            <Link
              href="/search"
              aria-label="Search fragrances"
              className={`p-2 transition-colors ${
                pathname === "/search"
                  ? "text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => setWishlistOpen(true)}
              className="relative p-2 text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-surface-container-highest border border-primary/50 text-primary text-[10px] flex items-center justify-center font-semibold">
                  {wishlist.length}
                </span>
              )}
            </button>

            <Link
              href="/bag"
              aria-label="Shopping Bag"
              className={`relative p-2 transition-colors ${
                pathname === "/bag"
                  ? "text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-primary text-on-primary text-[10px] flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
