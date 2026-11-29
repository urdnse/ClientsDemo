"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { PRIMARY_NAV } from "@/data/navigation";
import { useStore } from "@/context/StoreContext";
import { ShriviImage } from "@/components/ui/ShriviImage";

const ANNOUNCEMENTS = [
  "Discover timeless elegance in 925 Sterling Silver",
  "Complimentary Signature Gift Box with Every Order",
  "Cash on Delivery & Worldwide Shipping Available",
  "SHRIVI by Riddhi Jewellers · Shine Your Way.",
];

export function Header() {
  const { cartCount, wishlist, setCartOpen, setSearchOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementIndex, setAnnouncementIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Slim Rotating Announcement Bar */}
      <div className="bg-deep-burgundy text-on-primary py-xs md:py-sm shrivi-container text-center overflow-hidden">
        <div className="w-full flex items-center justify-center gap-md min-h-[20px]">
          <AnimatePresence mode="wait">
            <motion.p
              key={announcementIndex}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="font-label text-label-sm md:text-label-md uppercase tracking-wider md:tracking-widest"
            >
              {ANNOUNCEMENTS[announcementIndex]}
            </motion.p>
          </AnimatePresence>
          <span className="hidden lg:inline-block text-secondary/85 font-label text-label-sm uppercase tracking-wider border-l border-on-primary/20 pl-md">
            SHRIVI WEBSITE DESIGN PREVIEW
          </span>
        </div>
      </div>

      {/* Global Sticky Header */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-outline">
        {/* Desktop Header */}
        <div className="hidden md:grid shrivi-container py-md grid-cols-3 items-center">
          {/* Left: Search */}
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-sm text-on-surface hover:text-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-xs py-xs"
              aria-label="Search jewellery"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
              <span className="font-body text-body-sm">Search 925 Silver...</span>
            </button>
          </div>

          {/* Center: SHRIVI Wordmark */}
          <div className="flex flex-col items-center justify-center">
            <Link
              href="/"
              className="text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-sm"
            >
              <span className="font-display text-headline-md tracking-widest text-primary block leading-none">
                SHRIVI
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tracking-widest uppercase block mt-xs">
                by Riddhi Jewellers
              </span>
            </Link>
          </div>

          {/* Right: Account, Wishlist, Shopping Bag */}
          <div className="flex items-center justify-end gap-lg">
            <Link
              href="/account"
              className="inline-flex items-center gap-xs text-on-surface hover:text-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-xs"
              aria-label="Account"
            >
              <User className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
            </Link>
            <Link
              href="/wishlist"
              className="relative inline-flex items-center gap-xs text-on-surface hover:text-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-xs"
              aria-label="Wishlist"
            >
              <Heart className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
              <span className="font-label text-label-sm tabular-nums text-primary">
                {wishlist.length}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-xs text-on-surface hover:text-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-xs"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
              <span className="font-label text-label-sm tabular-nums bg-primary text-on-primary rounded-full w-5 h-5 inline-flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Category Navigation with Mega Menu */}
        <nav
          aria-label="Primary categories"
          className="hidden md:block border-t border-outline bg-surface relative"
        >
          <div className="shrivi-container">
            <ul className="flex items-center justify-center gap-lg lg:gap-xl py-sm">
              {PRIMARY_NAV.map((item) =>
                item.megaMenu ? (
                  <li key={item.label} className="relative group">
                    <Link
                      href={item.href}
                      className="font-body text-body-sm text-on-surface hover:text-primary transition-colors duration-state-change py-xs inline-flex items-center gap-xs"
                    >
                      <span>{item.label}</span>
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <div className="hidden group-hover:grid group-focus-within:grid grid-cols-3 gap-xl absolute left-0 top-full w-[560px] bg-surface-container border border-outline shadow-sm p-lg z-50 rounded-sm">
                      <div>
                        <p className="font-label text-label-md uppercase text-primary mb-sm">
                          By Style
                        </p>
                        <ul className="flex flex-col gap-xs">
                          {item.megaMenu.byStyle.map((sub) => (
                            <li key={sub.label}>
                              <Link
                                href={sub.href}
                                className="font-body text-body-sm text-on-surface-variant hover:text-primary"
                              >
                                {sub.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-label text-label-md uppercase text-primary mb-sm">
                          Collections
                        </p>
                        <ul className="flex flex-col gap-xs">
                          {item.megaMenu.collections.map((col) => (
                            <li key={col.label}>
                              <Link
                                href={col.href}
                                className="font-body text-body-sm text-on-surface-variant hover:text-primary"
                              >
                                {col.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-surface-container-low p-sm rounded-sm">
                        <ShriviImage
                          src={item.megaMenu.featureImage}
                          alt={item.megaMenu.featureAlt}
                          className="w-full aspect-square object-cover rounded-sm mb-xs"
                        />
                        <p className="font-label text-label-sm text-primary">
                          {item.megaMenu.featureCaption}
                        </p>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={`font-body text-body-sm transition-colors duration-state-change py-xs inline-block ${
                        item.highlight
                          ? "text-primary font-medium"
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
        <div className="md:hidden px-md py-sm flex items-center justify-between">
          <div className="flex items-center gap-xs">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-xs text-on-surface hover:text-primary"
              aria-label="Open menu"
            >
              <Menu className="w-[22px] h-[22px]" strokeWidth={1.6} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-xs text-on-surface hover:text-primary"
              aria-label="Search"
            >
              <Search className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <Link href="/" className="text-center">
            <span className="font-display text-headline-sm tracking-widest text-primary block leading-none">
              SHRIVI
            </span>
            <span className="font-label text-label-sm text-on-surface-variant uppercase block leading-none mt-xs">
              by Riddhi Jewellers
            </span>
          </Link>

          <div className="flex items-center gap-xs">
            <Link
              href="/wishlist"
              className="p-xs text-on-surface hover:text-primary"
              aria-label="Wishlist"
            >
              <Heart className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative p-xs text-on-surface hover:text-primary"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-[20px] h-[20px]" strokeWidth={1.6} aria-hidden="true" />
              <span className="absolute -top-0.5 -right-0.5 bg-primary text-on-primary font-label text-label-sm rounded-full w-4 h-4 flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Horizontally Scrollable Category Strip */}
        <nav
          aria-label="Mobile quick categories"
          className="md:hidden border-t border-outline bg-surface overflow-x-auto"
        >
          <ul className="flex items-center gap-sm px-md py-xs whitespace-nowrap">
            {PRIMARY_NAV.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className={`inline-block px-sm py-xs rounded-sm font-label text-label-sm uppercase tracking-wider ${
                    item.highlight
                      ? "bg-primary text-on-primary"
                      : "text-on-surface hover:text-primary"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            className="fixed inset-0 z-50 bg-charcoal/50 md:hidden"
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              className="w-4/5 max-w-xs h-full bg-surface p-lg flex flex-col justify-between border-r border-outline overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between border-b border-outline pb-md mb-md">
                  <div>
                    <span className="font-display text-headline-sm tracking-widest text-primary block">
                      SHRIVI
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Shine Your Way.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-xs text-on-surface"
                    aria-label="Close menu"
                  >
                    <X className="w-[22px] h-[22px]" />
                  </button>
                </div>

                <ul className="flex flex-col gap-md font-body text-body-md text-on-surface">
                  {PRIMARY_NAV.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`block py-xs hover:text-primary ${
                          item.highlight ? "text-primary font-medium" : ""
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                  <li className="border-t border-outline pt-md mt-xs">
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-xs hover:text-primary"
                    >
                      My Account
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-xs hover:text-primary"
                    >
                      About SHRIVI
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/contact"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-xs hover:text-primary"
                    >
                      Contact Us
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-outline pt-md mt-lg flex flex-col gap-xs text-on-surface-variant">
                <span className="font-body text-body-sm">WhatsApp: +91 9315369925</span>
                <span className="font-body text-body-sm">Instagram: @shrivi.jeweller</span>
                <span className="font-label text-label-sm uppercase text-primary mt-xs">
                  SHRIVI WEBSITE DESIGN PREVIEW
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
