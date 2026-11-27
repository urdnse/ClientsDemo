"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { CollectionCategory, FragranceFamily, PRODUCTS } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

const TRENDING_TAGS = [
  "Santal",
  "Oud",
  "Rose",
  "Vanilla",
  "Bergamot",
  "Combo",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [selectedFamilies, setSelectedFamilies] = useState<FragranceFamily[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<CollectionCategory[]>([]);
  const [sortBy, setSortBy] = useState("featured");

  const toggleItem = <T extends string>(list: T[], val: T, setter: (v: T[]) => void) => {
    setter(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const clearAll = () => {
    setQuery("");
    setSelectedFamilies([]);
    setSelectedPrices([]);
    setSelectedCategories([]);
    setSortBy("featured");
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.shortNotes} ${p.description} ${p.familyLabel} ${p.collectionLabel} ${p.notes.top} ${p.notes.heart} ${p.notes.base}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedFamilies.length > 0 && !selectedFamilies.includes(p.family)) {
        return false;
      }
      if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) {
        return false;
      }
      if (selectedPrices.length > 0) {
        const price = p.sizes[p.sizes.length - 1].price;
        const ok = selectedPrices.some((r) => {
          if (r === "0-8000") return price < 8000;
          if (r === "8000-12000") return price >= 8000 && price <= 12000;
          if (r === "12000+") return price > 12000;
          return true;
        });
        if (!ok) return false;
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
    return list;
  }, [query, selectedFamilies, selectedCategories, selectedPrices, sortBy]);

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14 bg-[#FAF8F3]">
      <div className="flex flex-col mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] text-[#B99A65] uppercase tracking-[0.2em] font-semibold block mb-1">
              Catalogue Search
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#202020]">
              Find Your Signature Scent
            </h1>
          </div>
          <p className="text-sm text-[#77736D] max-w-md">
            Search across sample compositions, fragrance notes, and discovery combos.
          </p>
        </div>

        <div className="bg-white px-4 sm:px-6 py-3.5 flex items-center gap-3 border border-[#E2DCD0] focus-within:border-[#B99A65] transition-colors">
          <Search className="w-5 h-5 text-[#B99A65] flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search compositions, notes, or ingredients (e.g. Santal, Oud, Rose)..."
            className="bg-transparent w-full text-sm sm:text-base text-[#202020] outline-none placeholder:text-[#77736D]/70"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="p-1 text-[#77736D] hover:text-[#202020]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 mt-4 flex-wrap">
          <span className="text-[11px] text-[#77736D] uppercase tracking-wider mr-1">
            Popular:
          </span>
          {TRENDING_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(tag)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border transition-colors ${
                query.toLowerCase() === tag.toLowerCase()
                  ? "bg-[#202020] text-white border-[#202020] font-semibold"
                  : "bg-white text-[#77736D] border-[#E2DCD0] hover:text-[#202020]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 bg-white p-6 flex flex-col gap-6 h-fit border border-[#E2DCD0]">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE7DC]">
            <h3 className="font-editorial text-lg text-[#202020]">Filters</h3>
            <button
              type="button"
              onClick={clearAll}
              className="text-[11px] text-[#B99A65] uppercase tracking-widest font-semibold hover:underline"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs text-[#202020] font-semibold uppercase tracking-wider mb-1">
              Fragrance Family
            </h4>
            {(
              [
                { val: "woody", label: "Woody & Earthy" },
                { val: "floral", label: "Floral Absolutes" },
                { val: "oriental", label: "Oriental & Amber" },
                { val: "fresh", label: "Fresh & Citrus" },
              ] as const
            ).map((f) => (
              <label
                key={f.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#77736D] hover:text-[#202020]"
              >
                <input
                  type="checkbox"
                  checked={selectedFamilies.includes(f.val)}
                  onChange={() =>
                    toggleItem(selectedFamilies, f.val, setSelectedFamilies)
                  }
                  className="w-4 h-4 accent-[#202020]"
                />
                {f.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-[#EDE7DC]">
            <h4 className="text-xs text-[#202020] font-semibold uppercase tracking-wider mb-1">
              Price Range
            </h4>
            {[
              { val: "0-8000", label: "Under ₹8,000" },
              { val: "8000-12000", label: "₹8,000 - ₹12,000" },
              { val: "12000+", label: "Above ₹12,000" },
            ].map((p) => (
              <label
                key={p.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#77736D] hover:text-[#202020]"
              >
                <input
                  type="checkbox"
                  checked={selectedPrices.includes(p.val)}
                  onChange={() => toggleItem(selectedPrices, p.val, setSelectedPrices)}
                  className="w-4 h-4 accent-[#202020]"
                />
                {p.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-[#EDE7DC]">
            <h4 className="text-xs text-[#202020] font-semibold uppercase tracking-wider mb-1">
              Category
            </h4>
            {(
              [
                { val: "private-blend", label: "Private Blend" },
                { val: "oud-series", label: "Oud Series" },
                { val: "extrait", label: "Extrait de Parfum" },
                { val: "eau", label: "Eau de Parfum" },
                { val: "combos", label: "Perfume Combos" },
              ] as const
            ).map((c) => (
              <label
                key={c.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#77736D] hover:text-[#202020]"
              >
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(c.val)}
                  onChange={() =>
                    toggleItem(selectedCategories, c.val, setSelectedCategories)
                  }
                  className="w-4 h-4 accent-[#202020]"
                />
                {c.label}
              </label>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white px-5 py-3.5 gap-3 border border-[#E2DCD0]">
            <span className="text-sm text-[#77736D]">
              Showing <span className="text-[#202020] font-semibold">{results.length}</span>{" "}
              sample compositions
            </span>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <span className="text-xs text-[#77736D] uppercase tracking-wider">
                Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#FAF8F3] text-[#202020] text-xs px-3 py-1.5 outline-none border border-[#E2DCD0]"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="bg-white p-12 text-center space-y-4 border border-[#E2DCD0]">
              <p className="text-base text-[#77736D]">
                No sample compositions found for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="bg-[#202020] text-white px-6 py-2.5 text-xs uppercase font-semibold tracking-wider"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} showSizeSelector />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
