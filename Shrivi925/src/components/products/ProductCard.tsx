"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Heart, Star } from "lucide-react";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";
import { ShriviImage } from "@/components/ui/ShriviImage";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const wishlisted = isWishlisted(product.id);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const rating = product.rating || 4.8;
  const reviewCount = product.reviewCount || 420;
  const originalPrice = product.originalPriceDisplay || "₹3,499";
  const discount = product.discountPercent || 44;
  const couponAmount = product.couponPrice || Math.round(product.illustrativeAmount * 0.9);

  return (
    <article className="group bg-surface-container border border-outline/80 hover:border-primary/40 hover:shadow-md transition-all duration-300 rounded-md overflow-hidden flex flex-col justify-between h-full">
      {/* Product Image Area */}
      <div className="relative aspect-square sm:aspect-[4/5] bg-surface-container-low overflow-hidden">
        {/* Top Badges */}
        {product.badge && (
          <span className="absolute top-2 left-2 z-10 bg-deep-burgundy text-on-primary px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider shadow-sm">
            {product.badge}
          </span>
        )}

        {/* Wishlist Heart Button */}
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
          className={`absolute top-2 right-2 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface/90 backdrop-blur-sm border border-outline flex items-center justify-center transition-all ${
            wishlisted
              ? "text-primary border-primary bg-primary/10"
              : "text-on-surface-variant hover:text-primary hover:bg-surface"
          }`}
        >
          <Heart
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform active:scale-125"
            strokeWidth={1.8}
            fill={wishlisted ? "currentColor" : "none"}
          />
        </button>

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
      <div className="p-2.5 sm:p-3 flex flex-col gap-1.5 flex-1 justify-between bg-surface">
        <div>
          {/* Star Rating Line */}
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600 bg-amber-50 px-1 py-0.2 rounded border border-amber-200/60">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{rating}</span>
            </span>
            <span className="text-on-surface-variant/40">|</span>
            <span className="tabular-nums">{reviewCount}</span>
          </div>

          {/* Product Title */}
          <Link href={`/products/${product.slug}`} prefetch={true} className="block mt-1">
            <h3 className="font-body text-xs sm:text-sm font-medium text-on-surface line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] group-hover:text-primary transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          {/* Pricing Line */}
          <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1">
            <span className="font-bold text-sm sm:text-base text-on-surface tabular-nums">
              {product.priceDisplay}
            </span>
            <span className="font-body text-xs text-on-surface-variant/70 line-through tabular-nums">
              {originalPrice}
            </span>
            <span className="font-semibold text-[11px] sm:text-xs text-emerald-700 bg-emerald-50 px-1 rounded tabular-nums">
              {discount}% OFF
            </span>
          </div>

          {/* Coupon Savings Line */}
          <div className="mt-1">
            <p className="text-[11px] font-medium text-primary bg-primary/5 border border-primary/15 rounded px-1.5 py-0.5 inline-block">
              Get it for <span className="font-bold">₹{couponAmount.toLocaleString("en-IN")}</span> with coupon
            </p>
          </div>
        </div>

        {/* Add to Cart CTA */}
        <button
          type="button"
          onClick={handleQuickAdd}
          className={`mt-2 w-full py-1.5 sm:py-2 px-2 rounded font-label text-xs uppercase tracking-wider font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
            justAdded
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-primary text-on-primary hover:bg-primary-hover active:scale-[0.98] shadow-sm"
          }`}
        >
          {justAdded ? (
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
