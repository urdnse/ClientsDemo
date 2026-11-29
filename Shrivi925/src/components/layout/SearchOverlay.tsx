"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { useStore } from "@/context/StoreContext";

const POPULAR_SEARCHES = [
  "Silver Earrings",
  "Solitaire Ring",
  "Heart Pendant",
  "Bracelet",
  "Gifting",
];

export function SearchOverlay() {
  const { isSearchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.category.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed)
      ).slice(0, 4)
    : PRODUCTS.slice(0, 4);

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
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-50 bg-charcoal/50 flex items-start justify-center pt-xl md:pt-3xl px-md"
        >
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
