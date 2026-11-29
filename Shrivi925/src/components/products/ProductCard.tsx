"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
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

  const handleQuickAdd = () => {
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group bg-surface-container border border-outline hover:border-outline-strong transition-colors duration-state-change rounded-sm overflow-hidden flex flex-col justify-between">
      <div className="relative aspect-[4/5] bg-surface-container-low overflow-hidden">
        {product.badge && (
          <span className="absolute top-sm left-sm md:top-md md:left-md z-10 bg-surface-container/95 text-primary px-sm py-xs rounded-sm font-label text-label-sm uppercase border border-outline">
            {product.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute top-sm right-sm md:top-md md:right-md z-10 w-8 h-8 md:w-9 md:h-9 rounded-full bg-surface-container/90 border border-outline flex items-center justify-center transition-colors duration-state-change ${
            wishlisted ? "text-primary" : "text-on-surface hover:text-primary"
          }`}
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={1.6}
            fill={wishlisted ? "currentColor" : "none"}
          />
        </button>
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <ShriviImage
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-image-zoom ease-image-zoom group-hover:scale-105"
          />
        </Link>
      </div>

      <div className="p-sm md:p-md flex flex-col gap-xs flex-1 justify-between">
        <div>
          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="font-title text-body-md md:text-title-md text-on-surface group-hover:text-primary transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums mt-xs">
            {product.priceDisplay}
          </p>
        </div>
        <button
          type="button"
          onClick={handleQuickAdd}
          className={`mt-sm md:mt-md w-full py-sm px-md border rounded-sm font-label text-label-md uppercase transition-colors duration-state-change ${
            justAdded
              ? "bg-primary text-on-primary border-primary"
              : "border-primary text-primary hover:bg-primary hover:text-on-primary"
          }`}
        >
          {justAdded ? "Added to Bag" : "Quick Add"}
        </button>
      </div>
    </article>
  );
}
