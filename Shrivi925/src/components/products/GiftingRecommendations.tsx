"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/products/ProductCard";
import {
  CatalogErrorBanner,
  ProductGridSkeleton,
} from "@/components/products/ProductGridStates";

export function GiftingRecommendations() {
  const { products, catalogLoading, catalogError, refreshCatalog } = useStore();

  const recommended = products
    .filter((p) => p.isBestseller || p.occasions?.includes("Gifting"))
    .slice(0, 4);

  const items = recommended.length > 0 ? recommended : products.slice(0, 4);

  if (catalogLoading && products.length === 0) {
    return (
      <ProductGridSkeleton
        count={4}
        gridClassName="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg"
      />
    );
  }

  if (catalogError && products.length === 0) {
    return (
      <CatalogErrorBanner
        message={catalogError}
        onRetry={() => void refreshCatalog()}
      />
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-surface-container border border-outline rounded-sm p-xl text-center">
        <p className="font-body text-body-md text-on-surface-variant mb-md">
          No gift recommendations are currently active.
        </p>
        <Link
          href="/collections"
          className="inline-block bg-primary text-on-primary px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
        >
          Browse Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg">
      {items.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
