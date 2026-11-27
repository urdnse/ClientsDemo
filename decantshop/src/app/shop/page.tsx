"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import {
  Audience,
  DecantCategory,
  FragranceFamily,
  PRODUCTS,
} from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

const PAGE_SIZE = 9;

function ShopContent() {
  const searchParams = useSearchParams();
  const audienceParam = searchParams.get("audience") as Audience | null;
  const categoryParam = searchParams.get("category") as DecantCategory | null;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFamilies, setSelectedFamilies] = useState<FragranceFamily[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<DecantCategory[]>([]);
  const [selectedAudiences, setSelectedAudiences] = useState<Audience[]>([]);
  const [sortBy, setSortBy] = useState<string>("featured");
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
    setSortBy("featured");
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
        const fiveMlPrice = p.sizes[1]?.price ?? p.sizes[0].price;
        const matchesPrice = selectedPrices.some((range) => {
          if (range === "0-800") return fiveMlPrice < 800;
          if (range === "800-1200") return fiveMlPrice >= 800 && fiveMlPrice <= 1200;
          if (range === "1200+") return fiveMlPrice > 1200;
          return true;
        });
        if (!matchesPrice) return false;
      }
      return true;
    });

    if (sortBy === "price-low") {
      return [...list].sort((a, b) => a.sizes[0].price - b.sizes[0].price);
    }
    if (sortBy === "price-high") {
      return [...list].sort((a, b) => b.sizes[0].price - a.sizes[0].price);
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
    <div className="space-y-6 bg-[#1C1B1C] p-6 border border-[#33302B]">
      <div className="flex items-center justify-between pb-4 border-b border-[#33302B]">
        <h3 className="font-editorial text-lg text-[#F5F1E9]">Filters</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-[11px] text-[#E6C184] uppercase tracking-wider font-semibold hover:underline"
        >
          Reset All
        </button>
      </div>

      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold text-[#E6C184] uppercase tracking-wider">
          Audience
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "men", label: "Men's Decants" },
              { val: "women", label: "Women's Decants" },
              { val: "unisex", label: "Unisex Decants" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedAudiences.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedAudiences, item.val, setSelectedAudiences)
                }
                className="w-4 h-4 accent-[#C9A66B]"
              />
              <span className="text-sm text-[#B8B0A2] group-hover:text-[#F5F1E9]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-[#33302B]">
        <h4 className="text-xs font-semibold text-[#E6C184] uppercase tracking-wider">
          Fragrance Family
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "woody", label: "Woody & Earthy" },
              { val: "floral", label: "Floral Absolutes" },
              { val: "oriental", label: "Oriental & Amber" },
              { val: "fresh", label: "Fresh & Aquatic" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedFamilies.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedFamilies, item.val, setSelectedFamilies)
                }
                className="w-4 h-4 accent-[#C9A66B]"
              />
              <span className="text-sm text-[#B8B0A2] group-hover:text-[#F5F1E9]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-[#33302B]">
        <h4 className="text-xs font-semibold text-[#E6C184] uppercase tracking-wider">
          5ml Sample Price (₹)
        </h4>
        <div className="space-y-2">
          {[
            { val: "0-800", label: "Under ₹800" },
            { val: "800-1200", label: "₹800 - ₹1,200" },
            { val: "1200+", label: "Above ₹1,200" },
          ].map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedPrices.includes(item.val)}
                onChange={() => toggleItem(selectedPrices, item.val, setSelectedPrices)}
                className="w-4 h-4 accent-[#C9A66B]"
              />
              <span className="text-sm text-[#B8B0A2] group-hover:text-[#F5F1E9]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-[#33302B]">
        <h4 className="text-xs font-semibold text-[#E6C184] uppercase tracking-wider">
          Collection
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "niche-decants", label: "Niche Decants" },
              { val: "designer-decants", label: "Designer Decants" },
              { val: "oud-resins", label: "Oud & Resins" },
              { val: "discovery-sets", label: "Discovery Sets" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedCategories, item.val, setSelectedCategories)
                }
                className="w-4 h-4 accent-[#C9A66B]"
              />
              <span className="text-sm text-[#B8B0A2] group-hover:text-[#F5F1E9]">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-full bg-[#131314]">
      <section className="w-full bg-[#1C1B1C] py-12 px-4 sm:px-6 mb-8 border-b border-[#33302B]">
        <div className="max-w-7xl mx-auto text-center space-y-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9A66B] font-semibold block">
            3ml • 5ml • 10ml • 20ml Retail Decants
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#F5F1E9]">
            Shop All Perfume Decants
          </h1>
          <p className="text-sm text-[#B8B0A2] max-w-xl mx-auto">
            Browse sample decants with pan-India shipping from Hyderabad. Select your preferred ml size directly on any card.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <aside className="hidden lg:block lg:col-span-1 h-fit sticky top-24">
            {FilterPanel}
          </aside>

          {mobileFiltersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
              <div className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-[#1C1B1C] border border-[#33302B] p-4">
                <div className="flex justify-end mb-2">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-1.5 text-[#B8B0A2] hover:text-[#F5F1E9]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {FilterPanel}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full mt-4 bg-[#C9A66B] text-[#131314] py-3 text-xs uppercase font-bold tracking-wider"
                >
                  Show {filteredProducts.length} Sample Decants
                </button>
              </div>
            </div>
          )}

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-[#1C1B1C] p-4 border border-[#33302B] flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              <div className="flex items-center gap-3 flex-1 bg-[#131314] border border-[#33302B] px-3 py-2">
                <Search className="w-4 h-4 text-[#C9A66B]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search decants by name or note..."
                  className="bg-transparent text-sm text-[#F5F1E9] outline-none w-full placeholder:text-[#B8B0A2]/60"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-[#131314] border border-[#33302B] text-xs uppercase tracking-wider text-[#E6C184]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                </button>

                <span className="text-xs text-[#B8B0A2] whitespace-nowrap">
                  <strong className="text-[#F5F1E9]">{filteredProducts.length}</strong> sample decants
                </span>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-[#131314] text-[#F5F1E9] px-3 py-2 text-xs border border-[#33302B] outline-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="bg-[#1C1B1C] p-12 border border-[#33302B] text-center space-y-4">
                <p className="text-sm text-[#B8B0A2]">
                  No sample decants match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="bg-[#C9A66B] text-[#131314] px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-9 h-9 border border-[#33302B] bg-[#1C1B1C] text-[#F5F1E9] disabled:opacity-40 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-9 h-9 text-xs font-bold border flex items-center justify-center transition-colors ${
                      currentPage === page
                        ? "bg-[#C9A66B] text-[#131314] border-[#C9A66B]"
                        : "bg-[#1C1B1C] text-[#F5F1E9] border-[#33302B] hover:border-[#C9A66B]"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-9 h-9 border border-[#33302B] bg-[#1C1B1C] text-[#F5F1E9] disabled:opacity-40 flex items-center justify-center"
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
    <Suspense fallback={<div className="min-h-screen bg-[#131314]" />}>
      <ShopContent />
    </Suspense>
  );
}
