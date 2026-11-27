"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Flower2,
  Gift,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Sparkles,
  Truck,
  Wind,
  X,
  ZoomIn,
} from "lucide-react";
import { PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { addToCart, wishlist, toggleWishlist, openWhatsappModal } = useStore();

  const product = PRODUCTS.find((p) => p.slug === slug) ?? PRODUCTS[0];
  const [selectedSize, setSelectedSize] = useState<"50ml" | "100ml">(
    product.sizes[1]?.label ?? "100ml"
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const currentSizeObj =
    product.sizes.find((s) => s.label === selectedSize) ?? product.sizes[0];
  const isWishlisted = wishlist.includes(product.id);
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];
  const activeImage = gallery[activeImageIdx] ?? product.image;

  const relatedProducts = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 3);

  const handleBuyNow = () => {
    addToCart(product.id, selectedSize, quantity);
    router.push("/checkout");
  };

  return (
    <div className="flex flex-col w-full text-on-surface">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-6 pb-6 flex items-center justify-between text-xs text-on-surface-variant">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-primary transition-colors">
            {product.collectionLabel}
          </Link>
          <span>/</span>
          <span className="text-primary">{product.name}</span>
        </div>
        <div className="hidden md:flex items-center gap-3 text-[11px] uppercase tracking-wider">
          <span>{product.batchNumber}</span>
          <span>•</span>
          <span>{product.concentration}</span>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pb-16">
        {/* Left: Gallery (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="w-full aspect-[4/5] bg-surface-container rounded-lg overflow-hidden relative group border border-outline-variant/15">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute top-4 left-4 z-10 bg-surface/85 backdrop-blur-md px-3 py-1 rounded text-[10px] text-primary uppercase tracking-[0.15em] border border-outline-variant/30">
              {product.concentration}
            </div>
            <button
              type="button"
              aria-label="Zoom image"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 right-4 z-10 w-10 h-10 bg-surface/85 backdrop-blur-md rounded flex items-center justify-center text-primary hover:bg-primary hover:text-on-primary transition-all"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
          </div>

          {/* Thumbnails */}
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square bg-surface-container rounded overflow-hidden transition-all ${
                    activeImageIdx === idx
                      ? "ring-2 ring-primary opacity-100"
                      : "opacity-65 hover:opacity-100"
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
          )}
        </div>

        {/* Right: Details (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-primary uppercase tracking-[0.2em] block">
                {product.collectionLabel}
              </span>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`flex items-center gap-1.5 text-xs uppercase tracking-wider transition-colors ${
                  isWishlisted ? "text-primary" : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
                {isWishlisted ? "Saved" : "Save"}
              </button>
            </div>
            <h1 className="font-editorial text-3xl lg:text-4xl text-on-surface mt-2 mb-3">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-editorial text-2xl text-primary">
                {formatINR(currentSizeObj.price)}
              </span>
              {currentSizeObj.compareAtPrice && (
                <span className="text-sm text-on-surface-variant line-through">
                  {formatINR(currentSizeObj.compareAtPrice)}
                </span>
              )}
              <span className="bg-secondary-container/40 text-secondary-fixed text-[10px] uppercase tracking-wider px-2.5 py-1 rounded">
                Sample Demo Price
              </span>
            </div>
          </div>

          <p className="text-sm text-on-surface-variant leading-relaxed">
            {product.description}
          </p>

          {/* Size Selector */}
          <div className="flex flex-col gap-2.5">
            <label className="text-xs uppercase tracking-wider text-on-surface font-medium">
              Select Volume
            </label>
            <div className="grid grid-cols-2 gap-3">
              {product.sizes.map((s) => {
                const selected = selectedSize === s.label;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSize(s.label)}
                    className={`py-3.5 px-4 bg-surface-container rounded text-center relative overflow-hidden transition-all ${
                      selected
                        ? "border-2 border-primary"
                        : "border border-outline-variant/30 hover:border-primary/60"
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-0 right-0 bg-primary text-on-primary text-[9px] uppercase px-2 py-0.5 font-bold">
                        Selected
                      </span>
                    )}
                    <span
                      className={`block font-bold text-sm ${
                        selected ? "text-primary" : "text-on-surface"
                      }`}
                    >
                      {s.label}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      {formatINR(s.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & CTA */}
          <div className="flex flex-col gap-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-surface-container border border-outline-variant/30 rounded">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-12 flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-11 h-12 flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => addToCart(product.id, selectedSize, quantity)}
                className="flex-1 bg-primary text-on-primary font-bold py-3.5 px-6 text-xs uppercase tracking-[0.14em] rounded hover:bg-primary-fixed transition-all text-center"
              >
                Add to Bag
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="border border-primary text-primary font-bold py-3 px-4 text-xs uppercase tracking-wider rounded hover:bg-primary/10 transition-all text-center"
              >
                Buy Now (Demo)
              </button>
              <button
                type="button"
                onClick={() => openWhatsappModal(product)}
                className="bg-[#25D366]/10 border border-[#25D366]/35 text-[#25D366] font-bold py-3 px-4 text-xs uppercase tracking-wider rounded hover:bg-[#25D366]/20 transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Concierge
              </button>
            </div>
          </div>

          {/* Olfactory Pyramid */}
          <div className="border-t border-outline-variant/20 pt-6 flex flex-col gap-3">
            <h3 className="font-editorial text-xl text-on-surface">Olfactory Pyramid</h3>
            <div className="bg-surface-container-low p-4 rounded-lg flex flex-col gap-3 border border-outline-variant/15">
              <div className="flex items-start justify-between border-b border-outline-variant/15 pb-3">
                <div>
                  <span className="text-[10px] text-primary uppercase tracking-widest block mb-1">
                    Top Notes
                  </span>
                  <span className="text-sm text-on-surface">{product.notes.top}</span>
                </div>
                <Wind className="w-5 h-5 text-primary" />
              </div>
              <div className="flex items-start justify-between border-b border-outline-variant/15 pb-3">
                <div>
                  <span className="text-[10px] text-primary uppercase tracking-widest block mb-1">
                    Heart Notes
                  </span>
                  <span className="text-sm text-on-surface">{product.notes.heart}</span>
                </div>
                <Flower2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] text-primary uppercase tracking-widest block mb-1">
                    Base Notes
                  </span>
                  <span className="text-sm text-on-surface">{product.notes.base}</span>
                </div>
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
            </div>
          </div>

          {/* Discovery Notice */}
          <div className="bg-surface-container p-4 rounded-lg flex items-start gap-3 border border-outline-variant/20">
            <Gift className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h4 className="font-semibold text-sm text-on-surface">
                Complimentary Discovery Set Included
              </h4>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Every full-size bottle in this concept includes a matching 2ml sample vial and two curated discovery samples.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-on-surface-variant text-xs">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              <span>Complimentary Express Shipping</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>Authentic Botanical Formula</span>
            </div>
          </div>
        </div>
      </section>

      {/* Related Compositions */}
      <section className="w-full bg-surface-container-low py-14 border-t border-outline-variant/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs text-primary uppercase tracking-[0.2em] mb-1 block">
                Curated Pairings
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-on-surface">
                Related Compositions
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs text-primary uppercase tracking-widest hover:underline flex items-center gap-1"
            >
              Explore Full Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <div
                key={rel.id}
                className="bg-surface rounded-lg overflow-hidden border border-outline-variant/20 flex flex-col group"
              >
                <Link
                  href={`/product/${rel.slug}`}
                  className="aspect-[4/3] bg-surface-container relative overflow-hidden block"
                >
                  <img
                    src={rel.image}
                    alt={rel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-surface/85 backdrop-blur-md px-2.5 py-0.5 rounded text-[10px] text-primary uppercase tracking-widest">
                    {rel.collectionLabel}
                  </span>
                </Link>
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <Link href={`/product/${rel.slug}`}>
                      <h3 className="font-editorial text-base text-on-surface group-hover:text-primary mb-1">
                        {rel.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-on-surface-variant line-clamp-2">
                      {rel.shortNotes}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-outline-variant/15">
                    <span className="font-editorial text-base text-primary">
                      {formatINR(rel.sizes[rel.sizes.length - 1].price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(rel.id, "100ml", 1)}
                      className="bg-surface-container hover:bg-primary hover:text-on-primary text-primary px-4 py-1.5 rounded text-xs uppercase font-bold transition-all"
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Zoom Modal */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomOpen(false)}
            className="absolute top-5 right-5 p-2 text-on-surface hover:text-primary"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            className="max-w-full max-h-[88vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
