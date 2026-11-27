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
    product.sizes.find((s) => s.label === selectedSize) ??
    product.sizes[product.sizes.length - 1];

  return (
    <div className="bg-white border border-[#E2DCD0] group flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div
        className={`relative overflow-hidden bg-[#FAF8F3] ${
          compact ? "aspect-[4/5] sm:aspect-square" : "aspect-[4/5]"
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
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-xs ${
            isWishlisted
              ? "bg-[#B99A65] text-white"
              : "bg-white/90 text-[#202020] hover:text-[#B99A65]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        <span className="absolute bottom-2.5 left-2.5 bg-white/95 px-2.5 py-1 text-[10px] tracking-[0.08em] text-[#202020] uppercase font-medium border border-[#E2DCD0]">
          {product.collectionLabel}
        </span>
      </div>

      <div className={`${compact ? "p-3 sm:p-4" : "p-4 sm:p-5"} flex flex-col flex-grow justify-between`}>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-[#B99A65] font-medium block mb-0.5">
            {product.familyLabel}
          </span>
          <Link href={`/product/${product.slug}`}>
            <h3 className="font-editorial text-sm sm:text-base text-[#202020] group-hover:text-[#B99A65] transition-colors truncate">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[#77736D] mt-1 line-clamp-1">
            {product.shortNotes}
          </p>
        </div>

        <div className="mt-3 pt-3 border-t border-[#EDE7DC] space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-semibold text-[#202020]">
                {formatINR(currentSizeObj.price)}
              </span>
              {currentSizeObj.compareAtPrice && (
                <span
                  title="Sample demo reference price"
                  className="text-[11px] text-[#77736D] line-through"
                >
                  {formatINR(currentSizeObj.compareAtPrice)}
                </span>
              )}
            </div>

            {showSizeSelector && (
              <div className="flex gap-1">
                {product.sizes.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSize(s.label)}
                    className={`px-2 py-0.5 text-[10px] uppercase tracking-wider border transition-colors ${
                      selectedSize === s.label
                        ? "bg-[#202020] text-white border-[#202020] font-semibold"
                        : "bg-[#FAF8F3] text-[#77736D] border-[#E2DCD0] hover:text-[#202020]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => addToCart(product.id, selectedSize, 1)}
            className="w-full bg-[#202020] text-white py-2.5 text-[11px] uppercase font-semibold tracking-wider hover:bg-[#B99A65] transition-colors flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
}
