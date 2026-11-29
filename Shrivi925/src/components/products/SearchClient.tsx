"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { CATEGORIES } from "@/data/categories";
import { ProductCard } from "@/components/products/ProductCard";

export function SearchClient() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "Silver Earrings";
  const [query, setQuery] = useState(initialQuery);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
      if (!q) return matchesCat;
      const matchesText =
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (q.includes("silver") && true);
      return matchesCat && matchesText;
    });
  }, [query, categoryFilter]);

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Search Catalogue
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          {query.trim() ? `Results for "${query.trim()}"` : "Search SHRIVI Jewellery"}
        </h1>

        <div className="mt-lg max-w-xl relative">
          <Search className="w-4 h-4 text-muted-grey absolute left-md top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search earrings, rings, pendants, bracelets..."
            aria-label="Search jewellery"
            className="w-full bg-surface-container border border-outline rounded-sm pl-10 pr-md py-md text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-sm overflow-x-auto pt-md">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-md py-xs rounded-full border font-label text-label-sm uppercase whitespace-nowrap ${
              categoryFilter === "all"
                ? "bg-primary text-on-primary border-primary"
                : "bg-surface-container text-on-surface border-outline"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategoryFilter(c.slug)}
              className={`px-md py-xs rounded-full border font-label text-label-sm uppercase whitespace-nowrap ${
                categoryFilter === c.slug
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container text-on-surface border-outline"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center flex flex-col items-center gap-md">
          <h2 className="font-headline text-headline-sm text-on-surface">
            No Matching Pieces Found
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md">
            Try searching for &ldquo;Silver&rdquo;, &ldquo;Earrings&rdquo;, &ldquo;Ring&rdquo;, or &ldquo;Pendant&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategoryFilter("all");
            }}
            className="bg-primary text-on-primary px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Show All Pieces
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-md md:gap-lg">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
