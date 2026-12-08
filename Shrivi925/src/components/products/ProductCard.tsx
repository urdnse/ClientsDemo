"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Heart, Star } from "lucide-react";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";
import { ShriviImage } from "@/components/ui/ShriviImage";

interface ProductCardProps {
  product: Product;
  showWishlist?: boolean;
}

export function ProductCard({
  product,
  showWishlist = true,
}: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const wishlisted = isWishlisted(product.id);

  const isAvailable = (product.status ?? "active") === "active";
  const stockCount = typeof product.stock === "number" ? product.stock : 0;
  const isOutOfStock = !isAvailable || stockCount <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    const added = addToCart(product, 1);
    if (added) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1600);
    }
  };

  const rating = product.rating || 4.8;
  const reviewCount = product.reviewCount || 0;
  const originalPrice = product.originalPriceDisplay;
  const discount = product.discountPercent;
  const couponAmount = product.couponPrice;

  return (
    <article className="group bg-white border border-neutral-200/80 hover:border-[#430F22]/40 hover:shadow-lg transition-all duration-300 rounded-lg sm:rounded-xl overflow-hidden flex flex-col justify-between h-full">
      {/* 1. Large Product Image Area (Completely Clean: No Badges, No Overlay Clutter) */}
      <div className="relative aspect-square sm:aspect-[4/5] bg-neutral-50 overflow-hidden">
        {/* Wishlist Heart Button (Only rendered when showWishlist is true; removed on homepage) */}
        {showWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            className={`absolute top-2 right-2 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 backdrop-blur-sm border border-neutral-200 flex items-center justify-center transition-all ${
              wishlisted
                ? "text-[#430F22] border-[#430F22] bg-[#430F22]/10"
                : "text-neutral-500 hover:text-[#430F22] hover:bg-white"
            }`}
          >
            <Heart
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform active:scale-125"
              strokeWidth={1.8}
              fill={wishlisted ? "currentColor" : "none"}
            />
          </button>
        )}

        {/* Image with Secondary Hover Crossfade */}
        <Link href={`/products/${product.slug}`} prefetch={true} className="block w-full h-full relative">
          <ShriviImage
            src={product.image}
            alt={product.name}
            className={`w-full h-full object-cover transition-all duration-500 ${
              product.secondaryImage ? "group-hover:opacity-0 group-hover:scale-105" : "group-hover:scale-105"
            }`}
          />
          {product.secondaryImage && (
            <ShriviImage
              src={product.secondaryImage}
              alt={`${product.name} styled on model`}
              className="w-full h-full object-cover absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105"
            />
          )}
        </Link>
      </div>

      {/* Product Details Block */}
      <div className="p-2.5 sm:p-3.5 flex flex-col gap-1.5 flex-1 justify-between bg-white">
        <div>
          {/* 2. Star Rating & Optional Review Count */}
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{rating}</span>
            </span>
            {reviewCount > 0 ? (
              <>
                <span className="text-neutral-300">|</span>
                <span className="tabular-nums text-neutral-500">{reviewCount}</span>
              </>
            ) : (
              <span className="text-[10px] font-medium text-neutral-500">925 Silver</span>
            )}
          </div>

          {/* 3. Product Title */}
          <Link href={`/products/${product.slug}`} prefetch={true} className="block mt-1">
            <h3 className="font-body text-xs sm:text-sm font-medium text-neutral-900 line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] group-hover:text-[#430F22] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* 4 & 5. Pricing, Original Price & Discount */}
          <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1">
            <span className="font-bold text-sm sm:text-base text-neutral-900 tabular-nums">
              {product.priceDisplay}
            </span>
            {originalPrice && (
              <span className="font-body text-xs text-neutral-400 line-through tabular-nums">
                {originalPrice}
              </span>
            )}
            {discount && (
              <span className="font-semibold text-[11px] sm:text-xs text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded tabular-nums">
                {discount}% OFF
              </span>
            )}
          </div>

          {/* 6. Coupon & Live Stock Information */}
          {isOutOfStock ? (
            <div className="mt-1">
              <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-0.5 inline-block">
                Out of Stock
              </span>
            </div>
          ) : (
            <>
              {couponAmount && (
                <div className="mt-1">
                  <p className="text-[11px] font-medium text-[#430F22] bg-[#430F22]/5 border border-[#430F22]/15 rounded px-2 py-0.5 inline-block">
                    Get it for <span className="font-bold">₹{couponAmount.toLocaleString("en-IN")}</span> with coupon
                  </p>
                </div>
              )}
              {stockCount > 0 && stockCount <= 5 && (
                <p className="text-[10px] font-semibold text-amber-800 mt-1">
                  Only {stockCount} left in stock
                </p>
              )}
            </>
          )}
        </div>

        {/* 7. Add to Cart CTA */}
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={isOutOfStock}
          className={`mt-2.5 w-full py-2 px-3 rounded-md font-label text-xs uppercase tracking-wider font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
            isOutOfStock
              ? "bg-neutral-200 text-neutral-500 cursor-not-allowed"
              : justAdded
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-[#430F22] text-[#F8F5EF] hover:bg-[#350819] active:scale-[0.98] shadow-sm"
          }`}
        >
          {isOutOfStock ? (
            <span>Out of Stock</span>
          ) : justAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Added to Bag</span>
            </>
          ) : (
            <span>Add to Cart</span>
          )}
        </button>
      </div>
    </article>
  );
}
