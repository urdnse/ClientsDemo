"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { CATEGORIES, FEATURED_COLLECTIONS } from "@/data/categories";
import { ProductCard } from "@/components/products/ProductCard";

type SortOption = "featured" | "bestsellers" | "newest" | "name-asc";

export function CollectionClient() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "all";
  const initialCollection = searchParams.get("collection") ?? "all";
  const initialOccasion = searchParams.get("occasion") ?? "all";
  const initialColour = searchParams.get("colour") ?? "all";
  const initialPrice = searchParams.get("price") ?? "all";
  const initialSort = (searchParams.get("sort") as SortOption) || "featured";

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection);
  const [selectedOccasion, setSelectedOccasion] = useState<string>(initialOccasion);
  const [selectedColour, setSelectedColour] = useState<string>(initialColour);
  const [selectedPrice, setSelectedPrice] = useState<string>(initialPrice);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = [...PRODUCTS];
    if (selectedCategory !== "all") {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (selectedCollection !== "all") {
      list = list.filter((p) => p.collection === selectedCollection);
    }
    if (selectedOccasion !== "all") {
      list = list.filter((p) => p.occasions?.includes(selectedOccasion));
    }
    if (selectedColour !== "all") {
      list = list.filter((p) => p.colourTags?.includes(selectedColour));
    }
    if (selectedPrice === "under-1499") {
      list = list.filter((p) => p.illustrativeAmount <= 1999);
    } else if (selectedPrice === "under-1999") {
      list = list.filter((p) => p.illustrativeAmount <= 2399);
    } else if (selectedPrice === "premium") {
      list = list.filter((p) => p.illustrativeAmount >= 2499);
    }
    if (sortBy === "bestsellers") {
      list.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)));
    } else if (sortBy === "newest") {
      list.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [selectedCategory, selectedCollection, selectedOccasion, selectedColour, selectedPrice, sortBy]);

  const resetFilters = () => {
    setSelectedCategory("all");
    setSelectedCollection("all");
    setSelectedOccasion("all");
    setSelectedColour("all");
    setSelectedPrice("all");
    setSortBy("featured");
  };

  const FilterControls = () => (
    <div className="flex flex-col gap-lg">
      <div>
        <h3 className="font-label text-label-md uppercase text-primary mb-sm">
          Category
        </h3>
        <div className="flex flex-col gap-xs">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
              selectedCategory === "all"
                ? "bg-primary text-on-primary"
                : "text-on-surface hover:bg-surface-container-low"
            }`}
          >
            All Jewellery
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
                selectedCategory === cat.slug
                  ? "bg-primary text-on-primary"
                  : "text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-outline pt-md">
        <h3 className="font-label text-label-md uppercase text-primary mb-sm">
          Signature Edits
        </h3>
        <div className="flex flex-col gap-xs">
          <button
            type="button"
            onClick={() => setSelectedCollection("all")}
            className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
              selectedCollection === "all"
                ? "bg-primary text-on-primary"
                : "text-on-surface hover:bg-surface-container-low"
            }`}
          >
            All Collections
          </button>
          {FEATURED_COLLECTIONS.map((col) => (
            <button
              key={col.slug}
              type="button"
              onClick={() => setSelectedCollection(col.slug)}
              className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
                selectedCollection === col.slug
                  ? "bg-primary text-on-primary"
                  : "text-on-surface hover:bg-surface-container-low"
              }`}
            >
              {col.title}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-outline pt-md">
        <h3 className="font-label text-label-md uppercase text-primary mb-sm">
          Occasion
        </h3>
        <div className="flex flex-col gap-xs">
          {["all", "Everyday", "Office", "Festive", "Party", "Wedding", "Gifting", "Gifts for Her", "Gifts for Him"].map(
            (occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccasion(occ)}
                className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
                  selectedOccasion === occ
                    ? "bg-primary text-on-primary"
                    : "text-on-surface hover:bg-surface-container-low"
                }`}
              >
                {occ === "all" ? "All Occasions" : occ}
              </button>
            )
          )}
        </div>
      </div>

      <div className="border-t border-outline pt-md">
        <h3 className="font-label text-label-md uppercase text-primary mb-sm">
          Finish &amp; Tone
        </h3>
        <div className="flex flex-col gap-xs">
          {["all", "Silver", "Gold Plated", "Rose Gold", "Pearl", "Minimal", "Statement"].map(
            (col) => (
              <button
                key={col}
                type="button"
                onClick={() => setSelectedColour(col)}
                className={`text-left font-body text-body-sm py-xs px-sm rounded-sm transition-colors ${
                  selectedColour === col
                    ? "bg-primary text-on-primary"
                    : "text-on-surface hover:bg-surface-container-low"
                }`}
              >
                {col === "all" ? "All Finishes" : col}
              </button>
            )
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="border border-outline hover:border-primary text-on-surface py-sm px-md rounded-sm font-label text-label-md uppercase transition-colors"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      {/* Header Banner */}
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest block mb-xs">
          925 Sterling Silver · Hallmarked
        </span>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Signature Silver Collection
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-xs">
              Illustrative product catalogue for SHRIVI design confirmation.
            </p>
          </div>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-xs border border-outline bg-surface-container px-md py-sm rounded-sm font-label text-label-md uppercase text-on-surface"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-surface-container border border-outline rounded-sm px-md py-sm font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="bestsellers">Sort: Bestsellers</option>
              <option value="newest">Sort: New Arrivals</option>
              <option value="name-asc">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Quick Pills */}
      <div className="flex items-center gap-sm overflow-x-auto pb-md mb-lg">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`px-md py-xs rounded-full border font-label text-label-sm uppercase whitespace-nowrap transition-colors ${
            selectedCategory === "all"
              ? "bg-primary text-on-primary border-primary"
              : "bg-surface-container text-on-surface border-outline hover:border-primary"
          }`}
        >
          All ({PRODUCTS.length})
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`px-md py-xs rounded-full border font-label text-label-sm uppercase whitespace-nowrap transition-colors ${
              selectedCategory === cat.slug
                ? "bg-primary text-on-primary border-primary"
                : "bg-surface-container text-on-surface border-outline hover:border-primary"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-surface-container border border-outline rounded-sm p-lg sticky top-32">
          <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
            Filters
          </h2>
          <FilterControls />
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-md flex items-center justify-between">
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              Showing {filteredProducts.length} illustrative pieces
            </p>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center flex flex-col items-center gap-md">
              <p className="font-headline text-headline-sm text-on-surface">
                No Matching Pieces Found
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Try clearing one of your active filters to view more 925 silver designs.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="bg-primary text-on-primary px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-md md:gap-lg">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileFiltersOpen(false);
            }}
            className="fixed inset-0 z-50 bg-charcoal/50 lg:hidden flex justify-end"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              className="w-4/5 max-w-xs bg-surface h-full p-lg overflow-y-auto border-l border-outline"
            >
              <div className="flex items-center justify-between pb-md mb-md border-b border-outline">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterControls />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
