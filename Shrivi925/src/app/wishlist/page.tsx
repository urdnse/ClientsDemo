"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "@/components/products/ProductCard";
import {
  CatalogErrorBanner,
  ProductGridSkeleton,
} from "@/components/products/ProductGridStates";

export default function WishlistPage() {
  const {
    products,
    catalogLoading,
    catalogError,
    refreshCatalog,
    wishlist,
  } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl flex flex-col sm:flex-row sm:items-end justify-between gap-md">
        <div>
          <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
            Saved Favourites
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            My Wishlist ({savedProducts.length})
          </h1>
        </div>
        <Link
          href="/collections"
          className="font-label text-label-md uppercase text-primary border-b border-primary pb-xs self-start sm:self-auto"
        >
          Explore Collection
        </Link>
      </div>

      {catalogLoading && products.length === 0 ? (
        <ProductGridSkeleton
          count={4}
          gridClassName="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg"
        />
      ) : catalogError && products.length === 0 ? (
        <CatalogErrorBanner
          message={catalogError}
          onRetry={() => void refreshCatalog()}
        />
      ) : savedProducts.length === 0 ? (
        <div className="bg-surface-container border border-outline rounded-sm p-2xl text-center flex flex-col items-center gap-md">
          <Heart className="w-10 h-10 text-muted-grey" strokeWidth={1.3} />
          <h2 className="font-headline text-headline-sm text-on-surface">
            Your Wishlist Is Empty
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md">
            Tap the heart icon on any 925 sterling silver piece to save it here.
          </p>
          <Link
            href="/collections"
            className="bg-primary text-on-primary px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Browse Jewellery
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
