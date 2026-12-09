"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Home,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  X,
} from "lucide-react";
import { PRIMARY_NAV } from "@/data/navigation";
import { useStore } from "@/context/StoreContext";
import { ShriviImage } from "@/components/ui/ShriviImage";

const ANNOUNCEMENTS = [
  "Flat ₹200 OFF orders above ₹1,499 with code SHRIVI200",
  "Discover timeless 925 Sterling Silver Jewellery · Hallmarked Purity",
  "Complimentary Signature Velvet Keepsake Box with Every Order",
  "Free Insured Shipping & Cash On Delivery across eligible pin codes",
  "SHRIVI by Riddhi Jewellers · Shine Your Way",
];

const SEARCH_SUGGESTIONS = [
  "Search 'Silver Rings'...",
  "Search 'Solitaire Pendants'...",
  "Search 'Gifts for Her'...",
  "Search 'Zircon Earrings'...",
  "Search 'Tennis Bracelets'...",
  "Search 'Men in Silver'...",
  "Search 'Evil Eye Anklets'...",
];

export function Header() {
  const pathname = usePathname();
  const isProductPage = pathname?.startsWith("/products/");
  const [isScrolledOnPDP, setIsScrolledOnPDP] = useState(false);
  const { cartCount, wishlist, setCartOpen, setSearchOpen, isAuthenticated, user } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [searchPlaceholderIndex, setSearchPlaceholderIndex] = useState(0);
  const [pincodeModal, setPincodeModal] = useState(false);
  const [deliveryPincode, setDeliveryPincode] = useState("560001");
  const [tempPincode, setTempPincode] = useState("");

  // Smart collapsible header on mobile Product Detail Pages
  useEffect(() => {
    if (!isProductPage) {
      setIsScrolledOnPDP(false);
      return;
    }

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          // Collapse when scrolled down beyond threshold, expand when back near top
          const scrolled = window.scrollY > 30;
          setIsScrolledOnPDP(scrolled);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isProductPage]);

  useEffect(() => {
    const annTimer = setInterval(() => {
      setAnnouncementIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4000);
    const searchTimer = setInterval(() => {
      setSearchPlaceholderIndex((prev) => (prev + 1) % SEARCH_SUGGESTIONS.length);
    }, 2800);
    return () => {
      clearInterval(annTimer);
      clearInterval(searchTimer);
    };
  }, []);

  const handlePincodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempPincode.trim().length === 6) {
      setDeliveryPincode(tempPincode.trim());
      setPincodeModal(false);
      setTempPincode("");
    }
  };

  return (
    <>
      {/* 1. Slim Announcement Bar */}
      <div className="bg-deep-burgundy text-on-primary py-1.5 px-4 text-center overflow-hidden border-b border-primary/20">
        <div className="shrivi-container flex items-center justify-between min-h-[22px]">
          <div className="hidden lg:flex items-center gap-2 text-[11px] uppercase tracking-widest text-secondary font-label">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            <span>925 Sterling Silver</span>
          </div>

          <div className="w-full lg:w-auto flex-1 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.p
                key={announcementIndex}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="font-label text-xs uppercase tracking-wider text-center font-medium"
              >
                {ANNOUNCEMENTS[announcementIndex]}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-[11px] tracking-wider text-on-primary/80">
            <Link href="/contact" prefetch={true} className="hover:text-secondary transition-colors">
              Store Locator
            </Link>
            <span>•</span>
            <Link href="/track-order" prefetch={true} className="hover:text-secondary transition-colors">
              Track Order
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Global Sticky Header */}
      <header className="sticky top-0 z-40 bg-surface/98 backdrop-blur-md border-b border-outline shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        {/* Desktop Main Header */}
        <div className="hidden md:block shrivi-container py-3">
          <div className="flex items-center justify-between gap-6">
            {/* Left: SHRIVI Brand Logo */}
            <div className="flex-shrink-0">
              <Link href="/" prefetch={true} className="flex flex-col items-start focus-visible:outline-none">
                <span className="font-display text-2xl lg:text-3xl tracking-[0.22em] text-primary font-bold leading-none">
                  SHRIVI
                </span>
                <span className="font-label text-[10px] text-on-surface-variant tracking-[0.28em] uppercase block mt-1">
                  by Riddhi Jewellers
                </span>
              </Link>
            </div>

            {/* Center: Pincode Location Selector + Integrated Search Input */}
            <div className="flex-1 max-w-2xl flex items-center gap-2">
              {/* Pincode Selector Pill */}
              <button
                type="button"
                onClick={() => setPincodeModal(true)}
                className="hidden xl:flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container border border-outline rounded-full text-xs text-on-surface transition-colors flex-shrink-0"
                title="Change delivery pincode"
              >
                <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                <span className="text-[11px] text-on-surface-variant font-medium">Deliver to:</span>
                <span className="font-semibold text-primary">{deliveryPincode}</span>
              </button>

              {/* Integrated Search Bar */}
              <div
                onClick={() => setSearchOpen(true)}
                className="w-full flex items-center bg-surface-container hover:bg-surface-container-high border border-outline hover:border-primary/50 rounded-full px-4 py-2 cursor-pointer transition-all duration-200 group shadow-inner"
              >
                <Search className="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors flex-shrink-0 mr-2" />
                <span className="text-xs text-on-surface-variant/80 flex-1 truncate font-body">
                  {SEARCH_SUGGESTIONS[searchPlaceholderIndex]}
                </span>
                <span className="hidden sm:inline-block text-[10px] font-label uppercase tracking-wider text-primary/70 bg-primary/10 px-2 py-0.5 rounded-full">
                  Press / to search
                </span>
              </div>
            </div>

            {/* Right: Actions (Stores, Account, Wishlist, Bag) */}
            <div className="flex items-center gap-5 lg:gap-6 flex-shrink-0">
              <Link
                href="/contact"
                prefetch={true}
                className="hidden lg:flex flex-col items-center gap-0.5 text-on-surface hover:text-primary transition-colors p-1"
                title="Find Stores"
              >
                <Store className="w-5 h-5" strokeWidth={1.6} />
                <span className="text-[10px] font-label uppercase tracking-wider text-on-surface-variant">
                  Stores
                </span>
              </Link>

              <Link
                href={isAuthenticated ? "/account" : "/login"}
                prefetch={true}
                className="flex flex-col items-center gap-0.5 text-on-surface hover:text-primary transition-colors p-1"
                title={isAuthenticated ? `Account (${user?.name || "Member"})` : "Sign In"}
              >
                <User className="w-5 h-5" strokeWidth={1.6} />
                <span className="text-[10px] font-label uppercase tracking-wider text-on-surface-variant">
                  {isAuthenticated ? (user?.name?.split(" ")[0] || "Account") : "Sign In"}
                </span>
              </Link>

              <Link
                href="/wishlist"
                prefetch={true}
                className="relative flex flex-col items-center gap-0.5 text-on-surface hover:text-primary transition-colors p-1"
                title="Wishlist"
              >
                <div className="relative">
                  <Heart className="w-5 h-5" strokeWidth={1.6} />
                  {wishlist.length > 0 && (
                    <span className="absolute -top-1 -right-2 bg-primary text-on-primary font-bold text-[10px] rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                      {wishlist.length}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-label uppercase tracking-wider text-on-surface-variant">
                  Wishlist
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative flex flex-col items-center gap-0.5 text-on-surface hover:text-primary transition-colors p-1"
                title="Shopping Bag"
              >
                <div className="relative">
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.6} />
                  <span className="absolute -top-1 -right-2 bg-primary text-on-primary font-bold text-[10px] rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                </div>
                <span className="text-[10px] font-label uppercase tracking-wider text-on-surface-variant">
                  Cart
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Quick Category Switcher Strip (Like GIVA's Silver / Gold / Demifine tabs) */}
        <div className="hidden md:block bg-surface-container-low border-t border-outline/60 text-xs">
          <div className="shrivi-container flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link
                href="/collections"
                prefetch={true}
                className="py-2 text-primary font-semibold border-b-2 border-primary tracking-wider uppercase text-[11px]"
              >
                Silver Jewellery
              </Link>
              <Link
                href="/collections?collection=timeless-classics"
                prefetch={true}
                className="py-2 text-on-surface-variant hover:text-primary transition-colors tracking-wider uppercase text-[11px]"
              >
                Gold Plated
              </Link>
              <Link
                href="/collections?collection=statement-silver"
                prefetch={true}
                className="py-2 text-on-surface-variant hover:text-primary transition-colors tracking-wider uppercase text-[11px]"
              >
                Demifine & Diamonds
              </Link>
              <Link
                href="/collections?category=men"
                prefetch={true}
                className="py-2 text-on-surface-variant hover:text-primary transition-colors tracking-wider uppercase text-[11px]"
              >
                Men In Silver
              </Link>
              <Link
                href="/gifting"
                prefetch={true}
                className="py-2 text-on-surface-variant hover:text-primary transition-colors tracking-wider uppercase text-[11px]"
              >
                Gifting Store
              </Link>
            </div>

            <div className="flex items-center gap-4 text-[11px] text-on-surface-variant">
              <span className="text-emerald-700 font-medium">✓ 100% Certified 925 Hallmark</span>
              <span>•</span>
              <span>Easy 30-Day Returns</span>
            </div>
          </div>
        </div>

        {/* Desktop Primary Category Navigation with Mega Menu */}
        <nav
          aria-label="Primary categories"
          className="hidden md:block border-t border-outline bg-surface relative"
        >
          <div className="shrivi-container">
            <ul className="flex items-center justify-center gap-6 lg:gap-8 py-2">
              {PRIMARY_NAV.map((item) =>
                item.megaMenu ? (
                  <li key={item.label} className="relative group">
                    <Link
                      href={item.href}
                      prefetch={true}
                      className="font-body text-xs lg:text-sm text-on-surface hover:text-primary transition-colors py-1 inline-flex items-center gap-1 font-medium"
                    >
                      <span>{item.label}</span>
                      <ChevronDown className="w-3 h-3 text-on-surface-variant group-hover:rotate-180 transition-transform" />
                    </Link>
                    <div className="hidden group-hover:grid group-focus-within:grid grid-cols-3 gap-6 absolute left-1/2 -translate-x-1/2 top-full w-[600px] bg-surface border border-outline shadow-xl p-6 z-50 rounded-md">
                      <div>
                        <p className="font-label text-xs uppercase text-primary font-bold tracking-wider mb-3">
                          By Style
                        </p>
                        <ul className="flex flex-col gap-2">
                          {item.megaMenu.byStyle.map((sub) => (
                            <li key={sub.label}>
                              <Link
                                href={sub.href}
                                className="text-xs text-on-surface-variant hover:text-primary transition-colors"
                              >
                                {sub.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-label text-xs uppercase text-primary font-bold tracking-wider mb-3">
                          Collections
                        </p>
                        <ul className="flex flex-col gap-2">
                          {item.megaMenu.collections.map((col) => (
                            <li key={col.label}>
                              <Link
                                href={col.href}
                                className="text-xs text-on-surface-variant hover:text-primary transition-colors"
                              >
                                {col.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-surface-container-low p-3 rounded-md">
                        <ShriviImage
                          src={item.megaMenu.featureImage}
                          alt={item.megaMenu.featureAlt}
                          className="w-full aspect-square object-cover rounded mb-2"
                        />
                        <p className="font-label text-xs text-primary font-medium text-center">
                          {item.megaMenu.featureCaption}
                        </p>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      className={`font-body text-xs lg:text-sm transition-colors py-1 inline-block font-medium ${
                        item.highlight
                          ? "text-primary font-semibold"
                          : "text-on-surface hover:text-primary"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>
        </nav>

        {/* Compact Mobile Header */}
        <div className="md:hidden px-4 py-2.5 flex items-center justify-between border-b border-outline/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 text-on-surface hover:text-primary"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 text-on-surface hover:text-primary"
              aria-label="Search"
            >
              <Search className="w-5 h-5" strokeWidth={1.8} />
            </button>
          </div>

          <Link href="/" className="text-center">
            <span className="font-display text-xl tracking-[0.2em] text-primary font-bold block leading-none">
              SHRIVI
            </span>
            <span className="font-label text-[9px] text-on-surface-variant uppercase tracking-widest block leading-none mt-1">
              by Riddhi Jewellers
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/wishlist"
              className="relative p-1.5 text-on-surface hover:text-primary"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" strokeWidth={1.8} />
              {wishlist.length > 0 && (
                <span className="absolute top-0 right-0 bg-primary text-on-primary text-[9px] font-bold rounded-full w-3.5 h-3.5 flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative p-1.5 text-on-surface hover:text-primary"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
              <span className="absolute top-0 right-0 bg-primary text-on-primary text-[9px] font-bold rounded-full w-3.5 h-3.5 flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Sub-Header on PDP: Search Strip & Quick Category Bar */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            isProductPage && isScrolledOnPDP
              ? "max-h-0 opacity-0 pointer-events-none -translate-y-2"
              : "max-h-[140px] opacity-100 translate-y-0"
          }`}
        >
          {/* Mobile Search Input Strip */}
          <div className="px-3 py-2 bg-surface-container-low border-b border-outline/50">
            <div
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 bg-surface border border-outline rounded-full px-3 py-1.5 text-xs text-on-surface-variant cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-primary" />
              <span className="truncate">{SEARCH_SUGGESTIONS[searchPlaceholderIndex]}</span>
            </div>
          </div>

          {/* Mobile Horizontally Scrollable Category Bar */}
          <nav
            aria-label="Mobile quick categories"
            className="border-t border-outline/40 bg-surface overflow-x-auto scrollbar-none"
          >
            <ul className="flex items-center gap-2 px-3 py-1.5 whitespace-nowrap">
              {PRIMARY_NAV.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={`inline-block px-2.5 py-1 rounded-full font-label text-[11px] uppercase tracking-wider ${
                      item.highlight
                        ? "bg-primary text-on-primary font-semibold"
                        : "bg-surface-container text-on-surface hover:text-primary"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Pincode Change Modal */}
      {pincodeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-charcoal/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPincodeModal(false);
          }}
        >
          <div className="bg-surface rounded-lg p-6 max-w-sm w-full border border-outline shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg text-primary font-semibold">Where to Deliver?</h3>
              <button
                type="button"
                onClick={() => setPincodeModal(false)}
                className="p-1 hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-on-surface-variant mb-4">
              Enter your 6-digit delivery pincode to see express delivery timelines and store availability.
            </p>
            <form onSubmit={handlePincodeSubmit} className="flex gap-2">
              <input
                type="text"
                pattern="[0-9]{6}"
                maxLength={6}
                value={tempPincode}
                onChange={(e) => setTempPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit pincode"
                className="flex-1 px-3 py-2 text-sm border border-outline rounded-md bg-surface text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
              <button
                type="submit"
                className="bg-primary text-on-primary px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider hover:bg-primary-hover"
              >
                Apply
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            className="fixed inset-0 z-50 bg-charcoal/60 md:hidden backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="w-4/5 max-w-xs h-full bg-surface p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-outline">
                  <div>
                    <span className="font-display text-xl tracking-widest text-primary font-bold">
                      SHRIVI
                    </span>
                    <span className="text-[9px] uppercase tracking-widest text-on-surface-variant block">
                      by Riddhi Jewellers
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 text-on-surface hover:text-primary"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" strokeWidth={1.6} />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1">
                  {/* Home Navigation Item (Top of Menu) */}
                  <Link
                    href="/"
                    prefetch={true}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                      pathname === "/"
                        ? "bg-primary text-on-primary font-semibold shadow-xs"
                        : "text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    <Home className="w-4 h-4 shrink-0" />
                    <span>Home</span>
                  </Link>

                  {PRIMARY_NAV.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                        item.highlight
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-on-surface hover:bg-surface-container"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="border-t border-outline my-3" />
                  <Link
                    href="/gifting"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-md text-sm font-medium text-primary hover:bg-surface-container"
                  >
                    🎁 Gifting Store
                  </Link>
                  <Link
                    href={isAuthenticated ? "/account" : "/login"}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-md text-sm text-on-surface hover:bg-surface-container"
                  >
                    {isAuthenticated ? "My Account & Orders" : "Sign In / Create Account"}
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-md text-sm text-on-surface hover:bg-surface-container"
                  >
                    Saved Wishlist ({wishlist.length})
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-md text-sm text-on-surface hover:bg-surface-container"
                  >
                    Find Nearest Store
                  </Link>
                </nav>
              </div>

              <div className="pt-6 border-t border-outline text-xs text-on-surface-variant">
                <p className="font-semibold text-primary">SHRIVI Concierge Support</p>
                <p className="mt-1">Call / WhatsApp: +91 93153 69925</p>
                <p className="mt-0.5">10:00 AM – 7:00 PM (Mon – Sat)</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
