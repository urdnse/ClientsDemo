"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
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

  const [selectedFamilies, setSelectedFamilies] = useState<FragranceFamily[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CollectionCategory[]>([]);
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
    setSelectedFamilies([]);
    setSelectedPrices([]);
    setSelectedCategories([]);
    setSelectedAudiences([]);
    setSortBy("featured");
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    const list = PRODUCTS.filter((p) => {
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
    if (sortBy === "newest") {
      return [...list].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    }
    return list;
  }, [selectedFamilies, selectedCategories, selectedAudiences, selectedPrices, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const FilterPanel = (
    <div className="space-y-6 bg-surface-container-low p-6 rounded-xl border border-outline-variant/15">
      <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
        <h3 className="font-editorial text-base text-on-surface uppercase tracking-wider">
          Filters
        </h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-[11px] text-primary uppercase tracking-wider hover:underline"
        >
          Reset All
        </button>
      </div>

      {/* Audience */}
      <div className="space-y-3">
        <h4 className="font-editorial text-xs text-on-surface uppercase tracking-wider">
          Collection Edit
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "women", label: "Women's Fragrances" },
              { val: "men", label: "Men's Fragrances" },
              { val: "unisex", label: "Unisex Collection" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedAudiences.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedAudiences, item.val, setSelectedAudiences)
                }
                className="w-4 h-4 accent-[#e6c184] bg-surface-container"
              />
              <span className="text-sm text-on-surface-variant group-hover:text-on-surface">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Fragrance Family */}
      <div className="space-y-3 pt-4 border-t border-outline-variant/20">
        <h4 className="font-editorial text-xs text-on-surface uppercase tracking-wider">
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
            <label key={item.val} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedFamilies.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedFamilies, item.val, setSelectedFamilies)
                }
                className="w-4 h-4 accent-[#e6c184] bg-surface-container"
              />
              <span className="text-sm text-on-surface-variant group-hover:text-on-surface">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-3 pt-4 border-t border-outline-variant/20">
        <h4 className="font-editorial text-xs text-on-surface uppercase tracking-wider">
          Sample Price Range (₹)
        </h4>
        <div className="space-y-2">
          {[
            { val: "0-8000", label: "Under ₹8,000" },
            { val: "8000-12000", label: "₹8,000 - ₹12,000" },
            { val: "12000+", label: "Above ₹12,000" },
          ].map((item) => (
            <label key={item.val} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedPrices.includes(item.val)}
                onChange={() => toggleItem(selectedPrices, item.val, setSelectedPrices)}
                className="w-4 h-4 accent-[#e6c184] bg-surface-container"
              />
              <span className="text-sm text-on-surface-variant group-hover:text-on-surface">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="space-y-3 pt-4 border-t border-outline-variant/20">
        <h4 className="font-editorial text-xs text-on-surface uppercase tracking-wider">
          Category
        </h4>
        <div className="space-y-2">
          {(
            [
              { val: "private-blend", label: "Private Blend" },
              { val: "oud-series", label: "Oud Series" },
              { val: "extrait", label: "Extrait de Parfum" },
              { val: "eau", label: "Eau de Parfum" },
            ] as const
          ).map((item) => (
            <label key={item.val} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(item.val)}
                onChange={() =>
                  toggleItem(selectedCategories, item.val, setSelectedCategories)
                }
                className="w-4 h-4 accent-[#e6c184] bg-surface-container"
              />
              <span className="text-sm text-on-surface-variant group-hover:text-on-surface">
                {item.label}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-full">
      {/* Hero Banner */}
      <section className="relative w-full bg-surface-container-low py-12 md:py-16 px-4 sm:px-6 mb-8 md:mb-12 overflow-hidden border-b border-outline-variant/15">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 80% 20%, #e6c184 0%, transparent 50%)",
          }}
        />
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center relative z-10">
          <span className="text-xs text-primary uppercase tracking-[0.2em] mb-2">
            CURATED COLLECTION
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl text-on-surface mb-3">
            The Atelier Catalogue
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant max-w-2xl">
            Explore rare olfactory compositions crafted from sustainably sourced botanicals and ancient rare essences.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-1 h-fit sticky top-24">
            {FilterPanel}
          </aside>

          {/* Mobile Filter Modal/Drawer */}
          {mobileFiltersOpen && (
            <div className="fixed inset-0 z-50 lg:hidden bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-surface-container-low rounded-xl border border-outline-variant/30 p-4">
                <div className="flex justify-end mb-2">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-1.5 text-on-surface-variant hover:text-primary"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {FilterPanel}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full mt-4 bg-primary text-on-primary py-3 text-xs uppercase font-bold tracking-wider"
                >
                  Show {filteredProducts.length} Results
                </button>
              </div>
            </div>
          )}

          {/* Product Grid */}
          <div className="lg:col-span-3 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-surface-container-low p-4 rounded-xl gap-4 border border-outline-variant/15">
              <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                <span className="text-sm text-on-surface-variant">
                  Showing <strong className="text-on-surface">{filteredProducts.length}</strong>{" "}
                  sample compositions
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-outline-variant/30 text-xs uppercase tracking-wider text-primary"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                </button>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-xs text-on-surface-variant whitespace-nowrap">
                  Sort by:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-surface-container text-on-surface px-3.5 py-2 rounded-lg text-sm outline-none border border-outline-variant/25 w-full sm:w-auto"
                >
                  <option value="featured">Featured Compositions</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Newest Releases</option>
                </select>
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="bg-surface-container-low p-12 rounded-xl text-center space-y-4 border border-outline-variant/15">
                <p className="text-base text-on-surface-variant">
                  No compositions match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="bg-primary text-on-primary px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} showSizeSelector />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-10 h-10 rounded-lg bg-surface-container text-on-surface hover:bg-surface-bright disabled:opacity-40 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-lg font-bold flex items-center justify-center transition-colors ${
                      currentPage === page
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface hover:bg-surface-bright"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-10 h-10 rounded-lg bg-surface-container text-on-surface hover:bg-surface-bright disabled:opacity-40 flex items-center justify-center"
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
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <ShopContent />
    </Suspense>
  );
}
