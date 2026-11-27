"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { Product, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  product: Product;
  showSizeSelector?: boolean;
  compact?: boolean;
}

export function ProductCard({
  product,
  showSizeSelector = false,
  compact = false,
}: ProductCardProps) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState<"50ml" | "100ml">(
    product.sizes[1]?.label ?? "100ml"
  );

  const isWishlisted = wishlist.includes(product.id);
  const currentSizeObj =
    product.sizes.find((s) => s.label === selectedSize) ?? product.sizes[product.sizes.length - 1];

  return (
    <div className="bg-surface-container-low rounded-xl overflow-hidden group flex flex-col justify-between border border-outline-variant/15 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30">
      <div
        className={`relative overflow-hidden bg-surface-container ${
          compact ? "h-44 sm:h-56" : "aspect-square"
        }`}
      >
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        <button
          type="button"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => toggleWishlist(product.id)}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
            isWishlisted
              ? "bg-primary text-on-primary"
              : "bg-surface/80 text-on-surface hover:text-primary"
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        <span className="absolute bottom-3 left-3 bg-surface/85 backdrop-blur-md px-2.5 py-1 text-[10px] tracking-[0.1em] text-primary uppercase">
          {product.familyLabel}
        </span>
      </div>

      <div className={`${compact ? "p-3.5 sm:p-4" : "p-5"} flex flex-col flex-grow justify-between`}>
        <div>
          {showSizeSelector && (
            <span className="text-[11px] text-on-surface-variant block mb-1">
              {product.collectionLabel}
            </span>
          )}
          <Link href={`/product/${product.slug}`}>
            <h3 className="font-editorial text-base text-on-surface group-hover:text-primary transition-colors truncate">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">
            {product.shortNotes}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-outline-variant/15 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-medium text-primary">
              {formatINR(currentSizeObj.price)}
            </span>

            {showSizeSelector ? (
              <div className="flex gap-1">
                {product.sizes.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSize(s.label)}
                    className={`px-2 py-1 text-[10px] uppercase tracking-wider transition-colors ${
                      selectedSize === s.label
                        ? "bg-primary text-on-primary font-bold"
                        : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(product.id, selectedSize, 1)}
                className="bg-primary text-on-primary px-3 py-2 text-[10px] uppercase font-bold tracking-wider hover:bg-primary-fixed transition-colors flex items-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Bag</span>
              </button>
            )}
          </div>

          {showSizeSelector && (
            <button
              type="button"
              onClick={() => addToCart(product.id, selectedSize, 1)}
              className="w-full bg-primary text-on-primary py-2.5 text-xs uppercase font-bold tracking-wider hover:bg-primary-fixed transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
