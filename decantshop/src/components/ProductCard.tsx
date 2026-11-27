"use client";

import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { Product, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { buildProductCardEnquiryUrl } from "@/lib/whatsapp";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const { wishlist, toggleWishlist } = useStore();
  const isWishlisted = wishlist.includes(product.id);

  // Starting variant (lowest volume available for this product)
  const startingVariant = product.sizes[0];

  return (
    <div className="bg-[#1C1B1C] border border-[#292B30] group flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C9A66B]/60">
      <div
        className={`relative overflow-hidden bg-[#131314] ${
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
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors backdrop-blur-md ${
            isWishlisted
              ? "bg-[#C9A66B] text-[#131314]"
              : "bg-[#131314]/80 text-[#F5F1E9] hover:text-[#E6C184]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className={`${compact ? "p-3.5 sm:p-4" : "p-4 sm:p-5"} flex flex-col flex-grow justify-between`}>
        <div>
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#C9A66B] font-medium block mb-1">
            {product.familyLabel}
          </span>
          <Link href={`/product/${product.slug}`}>
            <h3 className="font-editorial text-sm sm:text-base text-[#F5F1E9] group-hover:text-[#E6C184] transition-colors truncate">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[#B8B0A2] mt-1 line-clamp-2 leading-relaxed">
            {product.shortNotes}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#292B30] space-y-3">
          {startingVariant && (
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-semibold text-[#E6C184]">
                {formatINR(startingVariant.price)}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-[#B8B0A2]">
                / {startingVariant.label.toUpperCase()}
              </span>
            </div>
          )}

          <Link
            href={`/product/${product.slug}`}
            className="w-full border border-[#33302B] text-[#F5F1E9] py-2.5 text-[11px] uppercase font-semibold tracking-[0.14em] hover:bg-[#C9A66B] hover:text-[#131314] hover:border-[#C9A66B] transition-colors flex items-center justify-center"
          >
            VIEW DETAILS
          </Link>

          <a
            href={buildProductCardEnquiryUrl(product)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full text-[11px] text-[#B8B0A2] hover:text-[#25D366] transition-colors flex items-center justify-center gap-1.5 py-1"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
            <span>Enquire on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
