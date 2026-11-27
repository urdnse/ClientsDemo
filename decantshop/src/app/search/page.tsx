"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { DecantCategory, FragranceFamily, PRODUCTS } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";

const TRENDING_TAGS = [
  "Santal",
  "Oud",
  "Rose",
  "Saffron",
  "Cedrus",
  "Neroli",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [selectedFamilies, setSelectedFamilies] = useState<FragranceFamily[]>([]);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<DecantCategory[]>([]);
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
        const price = p.sizes[1]?.price ?? p.sizes[0].price;
        const ok = selectedPrices.some((r) => {
          if (r === "0-800") return price < 800;
          if (r === "800-1200") return price >= 800 && price <= 1200;
          if (r === "1200+") return price > 1200;
          return true;
        });
        if (!ok) return false;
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
  }, [query, selectedFamilies, selectedCategories, selectedPrices, sortBy]);

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14 bg-[#131314]">
      <div className="flex flex-col mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] text-[#C9A66B] uppercase tracking-[0.2em] font-semibold block mb-1">
              Decant Search
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#F5F1E9]">
              Find Your Next Decant
            </h1>
          </div>
          <p className="text-sm text-[#B8B0A2] max-w-md">
            Search across sample 3ml, 5ml, 10ml, and 20ml perfume decants by fragrance name or olfactory note.
          </p>
        </div>

        <div className="bg-[#1C1B1C] px-4 sm:px-6 py-3.5 flex items-center gap-3 border border-[#33302B] focus-within:border-[#C9A66B] transition-colors">
          <Search className="w-5 h-5 text-[#C9A66B] flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search decants, notes, or accords (e.g. Santal, Oud, Rose)..."
            className="bg-transparent w-full text-sm sm:text-base text-[#F5F1E9] outline-none placeholder:text-[#B8B0A2]/60"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="p-1 text-[#B8B0A2] hover:text-[#F5F1E9]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 mt-4 flex-wrap">
          <span className="text-[11px] text-[#B8B0A2] uppercase tracking-wider mr-1">
            Popular:
          </span>
          {TRENDING_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(tag)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border transition-colors ${
                query.toLowerCase() === tag.toLowerCase()
                  ? "bg-[#C9A66B] text-[#131314] border-[#C9A66B] font-bold"
                  : "bg-[#1C1B1C] text-[#B8B0A2] border-[#33302B] hover:text-[#F5F1E9]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 bg-[#1C1B1C] p-6 flex flex-col gap-6 h-fit border border-[#33302B]">
          <div className="flex items-center justify-between pb-3 border-b border-[#33302B]">
            <h3 className="font-editorial text-lg text-[#F5F1E9]">Filters</h3>
            <button
              type="button"
              onClick={clearAll}
              className="text-[11px] text-[#E6C184] uppercase tracking-widest font-semibold hover:underline"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs text-[#E6C184] font-semibold uppercase tracking-wider mb-1">
              Fragrance Family
            </h4>
            {(
              [
                { val: "woody", label: "Woody & Earthy" },
                { val: "floral", label: "Floral Absolutes" },
                { val: "oriental", label: "Oriental & Amber" },
                { val: "fresh", label: "Fresh & Aquatic" },
              ] as const
            ).map((f) => (
              <label
                key={f.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#B8B0A2] hover:text-[#F5F1E9]"
              >
                <input
                  type="checkbox"
                  checked={selectedFamilies.includes(f.val)}
                  onChange={() =>
                    toggleItem(selectedFamilies, f.val, setSelectedFamilies)
                  }
                  className="w-4 h-4 accent-[#C9A66B]"
                />
                {f.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-[#33302B]">
            <h4 className="text-xs text-[#E6C184] font-semibold uppercase tracking-wider mb-1">
              5ml Sample Price
            </h4>
            {[
              { val: "0-800", label: "Under ₹800" },
              { val: "800-1200", label: "₹800 - ₹1,200" },
              { val: "1200+", label: "Above ₹1,200" },
            ].map((p) => (
              <label
                key={p.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#B8B0A2] hover:text-[#F5F1E9]"
              >
                <input
                  type="checkbox"
                  checked={selectedPrices.includes(p.val)}
                  onChange={() => toggleItem(selectedPrices, p.val, setSelectedPrices)}
                  className="w-4 h-4 accent-[#C9A66B]"
                />
                {p.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-[#33302B]">
            <h4 className="text-xs text-[#E6C184] font-semibold uppercase tracking-wider mb-1">
              Collection
            </h4>
            {(
              [
                { val: "niche-decants", label: "Niche Decants" },
                { val: "designer-decants", label: "Designer Decants" },
                { val: "oud-resins", label: "Oud & Resins" },
                { val: "discovery-sets", label: "Discovery Sets" },
              ] as const
            ).map((c) => (
              <label
                key={c.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#B8B0A2] hover:text-[#F5F1E9]"
              >
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(c.val)}
                  onChange={() =>
                    toggleItem(selectedCategories, c.val, setSelectedCategories)
                  }
                  className="w-4 h-4 accent-[#C9A66B]"
                />
                {c.label}
              </label>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#1C1B1C] px-5 py-3.5 gap-3 border border-[#33302B]">
            <span className="text-sm text-[#B8B0A2]">
              Showing <span className="text-[#E6C184] font-semibold">{results.length}</span>{" "}
              sample decants
            </span>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <span className="text-xs text-[#B8B0A2] uppercase tracking-wider">
                Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#131314] text-[#F5F1E9] text-xs px-3 py-1.5 outline-none border border-[#33302B]"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="bg-[#1C1B1C] p-12 text-center space-y-4 border border-[#33302B]">
              <p className="text-base text-[#B8B0A2]">
                No sample decants found for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="bg-[#C9A66B] text-[#131314] px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
