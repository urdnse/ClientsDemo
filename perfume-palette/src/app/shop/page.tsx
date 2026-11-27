"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import {
  Audience,
  CollectionCategory,
  FragranceFamily,
  PRODUCTS,
} from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

const PAGE_SIZE = 9;

function ShopContent() {
  const searchParams = useSearchParams();
  const audienceParam = searchParams.get("audience") as Audience | null;
  const categoryParam = searchParams.get("category") as CollectionCategory | null;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFamilies, setSelectedFamilies] = useState<FragranceFamily[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CollectionCategory[]>([]);
  const [selectedAudiences, setSelectedAudiences] = useState<Audience[]>([]);
  const [sortBy, setSortBy] = useState<string>("popularity");
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedAudiences(audienceParam ? [audienceParam] : []);
    setSelectedCategories(categoryParam ? [categoryParam] : []);
    setCurrentPage(1);
  }, [audienceParam, categoryParam]);

  const toggleItem = <T extends string>(list: T[], val: T, setter: (v: T[]) => void) => {
    setCurrentPage(1);
    setter(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedFamilies([]);
    setSelectedPrices([]);
    setSelectedCategories([]);
    setSelectedAudiences([]);
    setSortBy("popularity");
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.shortNotes} ${p.familyLabel} ${p.collectionLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedFamilies.length > 0 && !selectedFamilies.includes(p.family)) {
        return false;
      }
      if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) {
        return false;
      }
      if (selectedAudiences.length > 0 && !selectedAudiences.includes(p.audience)) {
        return false;
      }
      if (selectedPrices.length > 0) {
        const basePrice = p.sizes[p.sizes.length - 1].price;
        const matchesPrice = selectedPrices.some((range) => {
          if (range === "0-8000") return basePrice < 8000;
          if (range === "8000-12000") return basePrice >= 8000 && basePrice <= 12000;
          if (range === "12000+") return basePrice > 12000;
          return true;
        });
        if (!matchesPrice) return false;
      }
      return true;
    });

    if (sortBy === "price-low") {
      return [...list].sort(
        (a, b) => a.sizes[a.sizes.length - 1].price - b.sizes[b.sizes.length - 1].price
      );
    }
    if (sortBy === "price-high") {
      return [...list].sort(
        (a, b) => b.sizes[b.sizes.length - 1].price - a.sizes[a.sizes.length - 1].price
      );
    }
    if (sortBy === "popularity") {
      return [...list].sort(
        (a, b) => Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller))
      );
    }
    return list;
  }, [
    searchQuery,
    selectedFamilies,
    selectedCategories,
    selectedAudiences,
    selectedPrices,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const FilterPanel = (
    <div className="space-y-6 bg-white p-6 border border-[#E2DCD0]">
      <div className="flex items-center justify-between pb-4 border-b border-[#EDE7DC]">
        <h3 className="font-editorial text-lg text-[#202020]">Filters</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-[11px] text-[#B99A65] uppercase tracking-wider font-semibold hover:underline"
        >
          Reset All
        </button>
      </div>

      {/* Audience */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold text-[#202020] uppercase tracking-wider">
          Category
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "women", label: "Perfumes for Women" },
              { val: "men", label: "Perfumes for Men" },
              { val: "unisex", label: "Unisex Fragrances" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedAudiences.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedAudiences, item.val, setSelectedAudiences)
                }
                className="w-4 h-4 accent-[#202020]"
              />
              <span className="text-sm text-[#77736D] group-hover:text-[#202020]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Fragrance Family */}
      <div className="space-y-2.5 pt-4 border-t border-[#EDE7DC]">
        <h4 className="text-xs font-semibold text-[#202020] uppercase tracking-wider">
          Fragrance Family
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "woody", label: "Woody & Earthy" },
              { val: "floral", label: "Floral Absolutes" },
              { val: "oriental", label: "Oriental & Amber" },
              { val: "fresh", label: "Fresh & Citrus" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedFamilies.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedFamilies, item.val, setSelectedFamilies)
                }
                className="w-4 h-4 accent-[#202020]"
              />
              <span className="text-sm text-[#77736D] group-hover:text-[#202020]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2.5 pt-4 border-t border-[#EDE7DC]">
        <h4 className="text-xs font-semibold text-[#202020] uppercase tracking-wider">
          Sample Price Range (₹)
        </h4>
        <div className="space-y-2">
          {[
            { val: "0-8000", label: "Under ₹8,000" },
            { val: "8000-12000", label: "₹8,000 - ₹12,000" },
            { val: "12000+", label: "Above ₹12,000" },
          ].map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedPrices.includes(item.val)}
                onChange={() => toggleItem(selectedPrices, item.val, setSelectedPrices)}
                className="w-4 h-4 accent-[#202020]"
              />
              <span className="text-sm text-[#77736D] group-hover:text-[#202020]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Collection */}
      <div className="space-y-2.5 pt-4 border-t border-[#EDE7DC]">
        <h4 className="text-xs font-semibold text-[#202020] uppercase tracking-wider">
          Collection
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "private-blend", label: "Private Blend" },
              { val: "oud-series", label: "Oud Series" },
              { val: "extrait", label: "Extrait de Parfum" },
              { val: "eau", label: "Eau de Parfum" },
              { val: "combos", label: "Perfume Combos" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedCategories, item.val, setSelectedCategories)
                }
                className="w-4 h-4 accent-[#202020]"
              />
              <span className="text-sm text-[#77736D] group-hover:text-[#202020]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-full bg-[#FAF8F3]">
      {/* Page Banner */}
      <section className="w-full bg-[#EDE7DC] py-12 px-4 sm:px-6 mb-8 border-b border-[#E2DCD0]">
        <div className="max-w-7xl mx-auto text-center space-y-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
            Sample Fragrance Catalogue
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#202020]">
            Shop All Fragrances
          </h1>
          <p className="text-sm text-[#77736D] max-w-xl mx-auto">
            Browse men&apos;s, women&apos;s, unisex fragrances, and sample discovery combos.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-1 h-fit sticky top-24">
            {FilterPanel}
          </aside>

          {/* Mobile Filter Modal */}
          {mobileFiltersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
              <div className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-white border border-[#E2DCD0] p-4">
                <div className="flex justify-end mb-2">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-1.5 text-[#77736D] hover:text-[#202020]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {FilterPanel}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full mt-4 bg-[#202020] text-white py-3 text-xs uppercase font-semibold tracking-wider"
                >
                  Show {filteredProducts.length} Sample Products
                </button>
              </div>
            </div>
          )}

          {/* Main Grid */}
          <div className="lg:col-span-3 space-y-6">
            {/* Search + Sort Bar */}
            <div className="bg-white p-4 border border-[#E2DCD0] flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              <div className="flex items-center gap-3 flex-1 bg-[#FAF8F3] border border-[#E2DCD0] px-3 py-2">
                <Search className="w-4 h-4 text-[#77736D]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search catalogue by name or note..."
                  className="bg-transparent text-sm text-[#202020] outline-none w-full placeholder:text-[#77736D]"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-[#FAF8F3] border border-[#E2DCD0] text-xs uppercase tracking-wider text-[#202020]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                </button>

                <span className="text-xs text-[#77736D] whitespace-nowrap">
                  <strong className="text-[#202020]">{filteredProducts.length}</strong> demo items
                </span>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-[#FAF8F3] text-[#202020] px-3 py-2 text-xs border border-[#E2DCD0] outline-none"
                >
                  <option value="popularity">Sort: Popularity (Demo)</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="bg-white p-12 border border-[#E2DCD0] text-center space-y-4">
                <p className="text-sm text-[#77736D]">
                  No sample products match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="bg-[#202020] text-white px-6 py-2.5 text-xs uppercase font-semibold tracking-wider"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} showSizeSelector />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-9 h-9 border border-[#E2DCD0] bg-white text-[#202020] disabled:opacity-40 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-9 h-9 text-xs font-semibold border flex items-center justify-center transition-colors ${
                      currentPage === page
                        ? "bg-[#202020] text-white border-[#202020]"
                        : "bg-white text-[#202020] border-[#E2DCD0] hover:border-[#B99A65]"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-9 h-9 border border-[#E2DCD0] bg-white text-[#202020] disabled:opacity-40 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F3]" />}>
      <ShopContent />
    </Suspense>
  );
}
