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
  "Jasmine",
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
    <div className="flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14">
      {/* Search Header */}
      <div className="flex flex-col mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] text-primary uppercase tracking-[0.2em] block mb-1">
              Archive Search
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl text-on-surface">
              Explore Olfactory Masterpieces
            </h1>
          </div>
          <p className="text-sm text-on-surface-variant max-w-md">
            Search through our sample vault of rare botanicals, signature accords, and bespoke extraits.
          </p>
        </div>

        {/* Search Bar */}
        <div className="bg-surface-container px-4 sm:px-6 py-3.5 flex items-center gap-3 shadow-lg border border-outline-variant/25 focus-within:border-primary transition-colors">
          <Search className="w-5 h-5 text-primary flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search compositions, notes, or ingredients (e.g. Santal, Oud, Rose)..."
            className="bg-transparent w-full text-sm sm:text-base text-on-surface outline-none placeholder:text-on-surface-variant/50"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="p-1 text-on-surface-variant hover:text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Trending Tags */}
        <div className="flex items-center gap-2 mt-4 flex-wrap">
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider mr-1">
            Trending:
          </span>
          {TRENDING_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(tag)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
                query.toLowerCase() === tag.toLowerCase()
                  ? "bg-primary text-on-primary font-bold"
                  : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content: Sidebar + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 bg-surface-container-low p-6 flex flex-col gap-6 h-fit border border-outline-variant/15">
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
            <h3 className="font-editorial text-base text-on-surface uppercase tracking-wider">
              Filters
            </h3>
            <button
              type="button"
              onClick={clearAll}
              className="text-[11px] text-primary uppercase tracking-widest hover:underline"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs text-primary uppercase tracking-wider mb-1">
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
                className="flex items-center gap-2.5 cursor-pointer text-sm text-on-surface-variant hover:text-on-surface"
              >
                <input
                  type="checkbox"
                  checked={selectedFamilies.includes(f.val)}
                  onChange={() =>
                    toggleItem(selectedFamilies, f.val, setSelectedFamilies)
                  }
                  className="w-4 h-4 accent-[#e6c184]"
                />
                {f.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-outline-variant/20">
            <h4 className="text-xs text-primary uppercase tracking-wider mb-1">
              Price Range
            </h4>
            {[
              { val: "0-8000", label: "Under ₹8,000" },
              { val: "8000-12000", label: "₹8,000 - ₹12,000" },
              { val: "12000+", label: "Above ₹12,000" },
            ].map((p) => (
              <label
                key={p.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-on-surface-variant hover:text-on-surface"
              >
                <input
                  type="checkbox"
                  checked={selectedPrices.includes(p.val)}
                  onChange={() => toggleItem(selectedPrices, p.val, setSelectedPrices)}
                  className="w-4 h-4 accent-[#e6c184]"
                />
                {p.label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2.5 pt-4 border-t border-outline-variant/20">
            <h4 className="text-xs text-primary uppercase tracking-wider mb-1">
              Category
            </h4>
            {(
              [
                { val: "private-blend", label: "Private Blend" },
                { val: "oud-series", label: "Oud Series" },
                { val: "extrait", label: "Extrait de Parfum" },
                { val: "eau", label: "Eau de Parfum" },
              ] as const
            ).map((c) => (
              <label
                key={c.val}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-on-surface-variant hover:text-on-surface"
              >
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(c.val)}
                  onChange={() =>
                    toggleItem(selectedCategories, c.val, setSelectedCategories)
                  }
                  className="w-4 h-4 accent-[#e6c184]"
                />
                {c.label}
              </label>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-surface-container-low px-5 py-3.5 gap-3 border border-outline-variant/15">
            <span className="text-sm text-on-surface-variant">
              Showing <span className="text-primary font-bold">{results.length}</span>{" "}
              master compositions
            </span>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <span className="text-xs text-on-surface-variant uppercase tracking-wider">
                Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-surface-container text-on-surface text-sm px-3 py-1.5 outline-none border border-outline-variant/25"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="bg-surface-container-low p-12 text-center space-y-4 border border-outline-variant/15">
              <p className="text-base text-on-surface-variant">
                No sample compositions found for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="bg-primary text-on-primary px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
