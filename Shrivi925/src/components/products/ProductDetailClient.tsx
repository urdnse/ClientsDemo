"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  ChevronDown,
  Globe,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { Product } from "@/types";
import { PRODUCTS } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
}

const DETAILS_ACCORDIONS = [
  {
    title: "925 Sterling Silver & Hallmark",
    content:
      "Crafted in genuine 925 sterling silver and accompanied by a Hallmark Certificate in every order. Exact metal weight and certification serial numbers will be populated from the production catalogue.",
  },
  {
    title: "Signature Packaging & Care",
    content:
      "Arrives in SHRIVI's signature burgundy gift box with a soft protective pouch. Wipe gently with a dry cloth after wear and store away from moisture.",
  },
  {
    title: "Shipping, COD & Returns",
    content:
      "Cash on Delivery (COD) and secure online payments supported across eligible pin codes, with worldwide delivery available.",
  },
];

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, setCartOpen } = useStore();
  const [selectedImage, setSelectedImage] = useState(product.gallery[0] ?? product.image);
  const [selectedFinish, setSelectedFinish] = useState(product.finishOptions[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizeOptions?.[0]);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);

  const wishlisted = isWishlisted(product.id);
  const related = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedFinish, selectedSize);
    setCartOpen(true);
  };

  const handleBuyNowPreview = () => {
    addToCart(product, quantity, selectedFinish, selectedSize);
    router.push("/checkout");
  };

  return (
    <div className="shrivi-container py-lg md:py-2xl">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-lg font-body text-body-sm text-on-surface-variant flex items-center gap-xs">
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <Link href="/collections" className="hover:text-primary">
          Collection
        </Link>
        <span>/</span>
        <span className="text-on-surface">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl md:gap-2xl items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 flex flex-col gap-md">
          <div className="aspect-[4/5] bg-surface-container-low border border-outline rounded-sm overflow-hidden">
            <img
              src={selectedImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="grid grid-cols-3 gap-md">
            {product.gallery.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setSelectedImage(img)}
                className={`aspect-square bg-surface-container-low rounded-sm overflow-hidden border transition-colors ${
                  selectedImage === img
                    ? "border-primary ring-1 ring-primary"
                    : "border-outline hover:border-outline-strong"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} view ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Product Info */}
        <div className="lg:col-span-5 flex flex-col gap-lg">
          <div className="border-b border-outline pb-lg">
            <div className="flex items-center justify-between gap-sm mb-xs">
              <span className="font-label text-label-md uppercase text-primary tracking-widest">
                925 Sterling Silver · Demonstration Item
              </span>
              {product.badge && (
                <span className="bg-surface-container-low text-primary px-sm py-xs rounded-sm font-label text-label-sm uppercase">
                  {product.badge}
                </span>
              )}
            </div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {product.name}
            </h1>
            <p className="font-title text-title-lg text-on-surface tabular-nums mt-sm">
              {product.priceDisplay}
            </p>
            <p className="font-body text-body-md text-on-surface-variant mt-md">
              {product.description}
            </p>
          </div>

          {/* Finish Options */}
          <div>
            <p className="font-label text-label-md uppercase text-primary mb-sm">
              Finish: <span className="text-on-surface">{selectedFinish}</span>
            </p>
            <div className="flex flex-wrap gap-sm">
              {product.finishOptions.map((finish) => (
                <button
                  key={finish}
                  type="button"
                  onClick={() => setSelectedFinish(finish)}
                  className={`px-md py-sm rounded-sm border font-body text-body-sm transition-colors ${
                    selectedFinish === finish
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline bg-surface-container text-on-surface hover:border-primary"
                  }`}
                >
                  {finish}
                </button>
              ))}
            </div>
          </div>

          {/* Size Options */}
          {product.sizeOptions && product.sizeOptions.length > 0 && (
            <div>
              <p className="font-label text-label-md uppercase text-primary mb-sm">
                Size / Length: <span className="text-on-surface">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-sm">
                {product.sizeOptions.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-md py-sm rounded-sm border font-body text-body-sm transition-colors ${
                      selectedSize === size
                        ? "border-primary bg-primary text-on-primary"
                        : "border-outline bg-surface-container text-on-surface hover:border-primary"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-col gap-md pt-xs">
            <div className="flex items-center gap-md">
              <div className="inline-flex items-center border border-outline bg-surface-container rounded-sm">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-md text-on-surface hover:text-primary"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-md font-body text-body-md tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="p-md text-on-surface hover:text-primary"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 bg-primary text-on-primary hover:bg-primary-hover py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors"
              >
                Add to Bag
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`p-md border rounded-sm transition-colors ${
                  wishlisted
                    ? "border-primary text-primary bg-surface-container"
                    : "border-outline bg-surface-container text-on-surface hover:border-primary"
                }`}
              >
                <Heart
                  className="w-5 h-5"
                  fill={wishlisted ? "currentColor" : "none"}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleBuyNowPreview}
              className="w-full border border-primary text-primary hover:bg-primary hover:text-on-primary py-md px-xl rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors"
            >
              Buy Now (Checkout Preview)
            </button>
          </div>

          {/* Trust Highlights */}
          <div className="grid grid-cols-3 gap-sm bg-surface-container-low p-md rounded-sm border border-outline text-center">
            <div className="flex flex-col items-center gap-xs">
              <Award className="w-5 h-5 text-primary" />
              <span className="font-label text-label-sm text-on-surface">
                Hallmark Certificate
              </span>
            </div>
            <div className="flex flex-col items-center gap-xs">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span className="font-label text-label-sm text-on-surface">
                COD &amp; Secure
              </span>
            </div>
            <div className="flex flex-col items-center gap-xs">
              <Globe className="w-5 h-5 text-primary" />
              <span className="font-label text-label-sm text-on-surface">
                Worldwide Delivery
              </span>
            </div>
          </div>

          {/* Product Details Accordions */}
          <div className="border-t border-outline">
            {DETAILS_ACCORDIONS.map((item, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={item.title} className="border-b border-outline">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(isOpen ? null : idx)}
                    className="w-full py-md flex items-center justify-between text-left"
                  >
                    <span className="font-title text-title-md text-on-surface">
                      {item.title}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-primary transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-md font-body text-body-sm text-on-surface-variant">
                      {item.content}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Related Products */}
      <section className="mt-2xl md:mt-section pt-xl border-t border-outline">
        <div className="flex items-end justify-between mb-lg">
          <div>
            <span className="font-label text-label-md uppercase text-primary block mb-xs">
              Complete the Look
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              You May Also Like
            </h2>
          </div>
          <Link
            href="/collections"
            className="font-label text-label-md uppercase text-primary border-b border-primary pb-xs"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
