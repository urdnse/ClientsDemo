"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const POPULAR_SEARCHES = [
  "Silver Earrings",
  "Solitaire Ring",
  "Heart",
  "Bracelet",
  "Anklet",
];

export function SearchOverlay() {
  const {
    products,
    catalogLoading,
    catalogError,
    refreshCatalog,
    isSearchOpen,
    setSearchOpen,
  } = useStore();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(trimmed) ||
            p.category.toLowerCase().includes(trimmed) ||
            p.description.toLowerCase().includes(trimmed) ||
            (p.sku && p.sku.toLowerCase().includes(trimmed))
        )
        .slice(0, 4)
    : products.slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim() || "Silver Earrings")}`);
  };

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-50 bg-charcoal/50 flex items-start justify-center pt-xl md:pt-3xl px-md"
        >
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="w-full max-w-3xl bg-surface-container border border-outline rounded-sm p-lg md:p-xl"
          >
            <div className="flex items-center justify-between pb-md border-b border-outline">
              <span className="font-label text-label-md uppercase tracking-widest text-primary">
                Search SHRIVI
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-xs text-on-surface hover:text-primary"
                aria-label="Close search"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-md flex items-center gap-sm">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-grey absolute left-md top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 925 silver earrings, rings, pendants..."
                  className="w-full bg-surface border border-outline rounded-sm pl-10 pr-md py-md text-body-md text-on-surface placeholder:text-muted-grey focus:border-primary focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="bg-primary text-on-primary hover:bg-primary-hover px-lg py-md rounded-sm font-label text-label-md uppercase tracking-widest transition-colors duration-state-change"
              >
                Search
              </button>
            </form>

            <div className="mt-md flex flex-wrap items-center gap-sm">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Popular:
              </span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    router.push(`/search?q=${encodeURIComponent(term)}`);
                  }}
                  className="px-sm py-xs bg-surface-container-low hover:border-primary border border-outline rounded-sm font-body text-body-sm text-on-surface transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>

            <div className="mt-lg pt-md border-t border-outline">
              <div className="flex items-center justify-between mb-md">
                <p className="font-label text-label-md uppercase text-primary">
                  {trimmed ? "Matching Pieces" : "Featured 925 Silver Pieces"}
                </p>
                <Link
                  href={`/search?q=${encodeURIComponent(query.trim() || "Silver Earrings")}`}
                  onClick={() => setSearchOpen(false)}
                  className="font-label text-label-sm uppercase text-primary inline-flex items-center gap-xs hover:underline"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {catalogLoading && products.length === 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="border border-outline rounded-sm overflow-hidden bg-surface animate-pulse"
                    >
                      <div className="aspect-square bg-neutral-100" />
                      <div className="p-sm space-y-1.5">
                        <div className="h-3.5 w-3/4 bg-neutral-100 rounded" />
                        <div className="h-3 w-1/3 bg-neutral-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : catalogError && products.length === 0 ? (
                <div className="p-md border border-rose-200 bg-surface rounded-sm text-center">
                  <p className="font-body text-body-sm text-on-surface-variant mb-sm">
                    {catalogError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refreshCatalog()}
                    className="px-md py-xs bg-primary text-on-primary rounded-sm font-label text-label-sm uppercase"
                  >
                    Retry
                  </button>
                </div>
              ) : matches.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant py-md">
                  No matching 925 silver pieces found. Try another keyword.
                </p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
                  {matches.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="group block border border-outline rounded-sm overflow-hidden bg-surface"
                    >
                      <div className="aspect-square bg-surface-container-low overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-zoom"
                        />
                      </div>
                      <div className="p-sm">
                        <p className="font-title text-body-sm text-on-surface truncate">
                          {item.name}
                        </p>
                        <p className="font-body text-label-sm text-on-surface-variant tabular-nums">
                          {item.priceDisplay}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
