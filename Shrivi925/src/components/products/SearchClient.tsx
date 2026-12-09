"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import {
  isPubliclyAvailableProduct,
  isValidApiProduct,
  mapApiProductToStorefront,
} from "@/lib/catalog-mapper";
import { ProductCard } from "@/components/products/ProductCard";
import {
  CatalogErrorBanner,
  ProductGridSkeleton,
} from "@/components/products/ProductGridStates";

export function SearchClient() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get("q") ?? "";
  const {
    products: catalogProducts,
    categories,
    catalogLoading,
    catalogError,
    refreshCatalog,
  } = useStore();

  const [query, setQuery] = useState(initialQuery);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    setQuery(searchParams?.get("q") ?? "");
  }, [searchParams]);

  const trimmedQuery = query.trim();
  const isFilteredSearch = trimmedQuery.length > 0 || categoryFilter !== "all";

  useEffect(() => {
    if (!isFilteredSearch) {
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      const res = await shriviApi.products.list({
        status: "active",
        search: trimmedQuery || undefined,
        category: categoryFilter !== "all" ? categoryFilter : undefined,
        limit: 100,
      });

      if (cancelled) return;

      if (!res.success || !Array.isArray(res.data)) {
        setSearchError(res.error || "Unable to search jewellery catalogue.");
        setSearchLoading(false);
        return;
      }

      const mapped = res.data
        .filter(isValidApiProduct)
        .map(mapApiProductToStorefront)
        .filter(isPubliclyAvailableProduct);

      setSearchResults(mapped);
      setSearchLoading(false);
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery, categoryFilter, isFilteredSearch, retryNonce]);

  const results = isFilteredSearch ? searchResults : catalogProducts;
  const loading = isFilteredSearch
    ? searchLoading
    : catalogLoading && catalogProducts.length === 0;
  const error = isFilteredSearch
    ? searchError
    : catalogError && catalogProducts.length === 0
    ? catalogError
    : null;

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
          {categories.map((c) => (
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

      {loading ? (
        <ProductGridSkeleton
          count={8}
          gridClassName="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-md md:gap-lg"
        />
      ) : error ? (
        <CatalogErrorBanner
          message={error}
          onRetry={() => {
            if (!query.trim() && categoryFilter === "all") {
              void refreshCatalog();
            } else {
              setRetryNonce((n) => n + 1);
            }
          }}
        />
      ) : results.length === 0 ? (
        <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center flex flex-col items-center gap-md">
          <h2 className="font-headline text-headline-sm text-on-surface">
            No Matching Pieces Found
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md">
            Try searching for &ldquo;Silver&rdquo;, &ldquo;Earrings&rdquo;, &ldquo;Ring&rdquo;, or &ldquo;Bracelet&rdquo;.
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
