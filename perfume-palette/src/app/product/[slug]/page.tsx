"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Flower2,
  Gift,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Sparkles,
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
    <div className="flex flex-col w-full bg-[#FAF8F3] text-[#202020]">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-6 pb-6 flex items-center justify-between text-xs text-[#77736D]">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/" className="hover:text-[#202020] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#202020] transition-colors">
            {product.collectionLabel}
          </Link>
          <span>/</span>
          <span className="text-[#202020] font-medium">{product.name}</span>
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
          <div className="w-full aspect-[4/5] bg-white border border-[#E2DCD0] overflow-hidden relative group">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute top-4 left-4 z-10 bg-white/95 px-3 py-1 text-[10px] text-[#202020] uppercase tracking-[0.15em] border border-[#E2DCD0] font-medium">
              {product.concentration}
            </div>
            <button
              type="button"
              aria-label="Zoom image"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 right-4 z-10 w-10 h-10 bg-white/95 border border-[#E2DCD0] flex items-center justify-center text-[#202020] hover:bg-[#202020] hover:text-white transition-all"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square bg-white border overflow-hidden transition-all ${
                    activeImageIdx === idx
                      ? "border-2 border-[#202020] opacity-100"
                      : "border-[#E2DCD0] opacity-70 hover:opacity-100"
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
        <div className="lg:col-span-5 flex flex-col gap-6 bg-white p-6 sm:p-8 border border-[#E2DCD0]">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#B99A65] uppercase tracking-[0.18em] font-semibold">
                {product.collectionLabel}
              </span>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`flex items-center gap-1.5 text-xs uppercase tracking-wider transition-colors ${
                  isWishlisted ? "text-[#B99A65]" : "text-[#77736D] hover:text-[#202020]"
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
                {isWishlisted ? "Saved" : "Save"}
              </button>
            </div>
            <h1 className="font-editorial text-3xl lg:text-4xl text-[#202020] mt-2 mb-3">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-editorial text-2xl text-[#202020]">
                {formatINR(currentSizeObj.price)}
              </span>
              {currentSizeObj.compareAtPrice && (
                <span className="text-sm text-[#77736D] line-through">
                  {formatINR(currentSizeObj.compareAtPrice)}
                </span>
              )}
              <span className="bg-[#FAF8F3] border border-[#EDE7DC] text-[#77736D] text-[10px] uppercase tracking-wider px-2.5 py-1">
                Sample Demo Price
              </span>
            </div>
          </div>

          <p className="text-sm text-[#77736D] leading-relaxed">{product.description}</p>

          {/* Size Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-wider text-[#202020] font-semibold">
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
                    className={`py-3 px-4 text-center relative transition-all border ${
                      selected
                        ? "bg-[#202020] text-white border-[#202020]"
                        : "bg-[#FAF8F3] text-[#202020] border-[#E2DCD0] hover:border-[#B99A65]"
                    }`}
                  >
                    <span className="block font-semibold text-sm">{s.label}</span>
                    <span
                      className={`text-xs ${
                        selected ? "text-[#EDE7DC]" : "text-[#77736D]"
                      }`}
                    >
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
              <div className="flex items-center bg-[#FAF8F3] border border-[#E2DCD0]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-12 flex items-center justify-center text-[#77736D] hover:text-[#202020]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-semibold text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-11 h-12 flex items-center justify-center text-[#77736D] hover:text-[#202020]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => addToCart(product.id, selectedSize, quantity)}
                className="flex-1 bg-[#202020] text-white font-semibold py-3.5 px-6 text-xs uppercase tracking-[0.14em] hover:bg-[#B99A65] transition-colors"
              >
                Add to Bag
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="border border-[#202020] text-[#202020] font-semibold py-3 px-4 text-xs uppercase tracking-wider hover:bg-[#FAF8F3] transition-colors"
              >
                Buy Now (Demo)
              </button>
              <button
                type="button"
                onClick={() => openWhatsappModal(product)}
                className="bg-[#25D366]/10 border border-[#25D366]/40 text-[#1B9E4B] font-semibold py-3 px-4 text-xs uppercase tracking-wider hover:bg-[#25D366]/20 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Enquiry
              </button>
            </div>
          </div>

          {/* Fragrance Notes */}
          <div className="border-t border-[#EDE7DC] pt-5 space-y-3">
            <h3 className="font-editorial text-xl text-[#202020]">Fragrance Notes</h3>
            <div className="bg-[#FAF8F3] p-4 border border-[#E2DCD0] space-y-3">
              <div className="flex items-start justify-between border-b border-[#EDE7DC] pb-2.5">
                <div>
                  <span className="text-[10px] text-[#B99A65] uppercase tracking-widest font-semibold block mb-0.5">
                    Top Notes
                  </span>
                  <span className="text-sm text-[#202020]">{product.notes.top}</span>
                </div>
                <Wind className="w-4 h-4 text-[#B99A65]" />
              </div>
              <div className="flex items-start justify-between border-b border-[#EDE7DC] pb-2.5">
                <div>
                  <span className="text-[10px] text-[#B99A65] uppercase tracking-widest font-semibold block mb-0.5">
                    Heart Notes
                  </span>
                  <span className="text-sm text-[#202020]">{product.notes.heart}</span>
                </div>
                <Flower2 className="w-4 h-4 text-[#B99A65]" />
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] text-[#B99A65] uppercase tracking-widest font-semibold block mb-0.5">
                    Base Notes
                  </span>
                  <span className="text-sm text-[#202020]">{product.notes.base}</span>
                </div>
                <Sparkles className="w-4 h-4 text-[#B99A65]" />
              </div>
            </div>
          </div>

          {/* Sample Notice */}
          <div className="bg-[#EDE7DC]/70 p-4 flex items-start gap-3 border border-[#E2DCD0]">
            <Gift className="w-5 h-5 text-[#B99A65] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#77736D] leading-relaxed">
              <strong className="text-[#202020] block mb-0.5">
                Sample Product Demonstration
              </strong>
              Fragrance notes, pricing, and discovery options shown here are sample content for client presentation.
            </p>
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="w-full bg-white py-14 border-t border-[#E2DCD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs text-[#B99A65] uppercase tracking-[0.2em] font-semibold mb-1 block">
                More to Explore
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020]">
                Related Products
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs text-[#202020] uppercase tracking-widest hover:text-[#B99A65] flex items-center gap-1 font-semibold"
            >
              Explore Full Collection <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <div
                key={rel.id}
                className="bg-[#FAF8F3] border border-[#E2DCD0] flex flex-col group"
              >
                <Link
                  href={`/product/${rel.slug}`}
                  className="aspect-[4/3] bg-white relative overflow-hidden block"
                >
                  <img
                    src={rel.image}
                    alt={rel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-white/95 px-2.5 py-0.5 text-[10px] text-[#202020] uppercase tracking-widest border border-[#E2DCD0]">
                    {rel.collectionLabel}
                  </span>
                </Link>
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <Link href={`/product/${rel.slug}`}>
                      <h3 className="font-editorial text-base text-[#202020] group-hover:text-[#B99A65] mb-1">
                        {rel.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#77736D] line-clamp-2">
                      {rel.shortNotes}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#E2DCD0]">
                    <span className="font-editorial text-base text-[#202020] font-semibold">
                      {formatINR(rel.sizes[rel.sizes.length - 1].price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(rel.id, "100ml", 1)}
                      className="bg-[#202020] hover:bg-[#B99A65] text-white px-4 py-2 text-xs uppercase font-semibold transition-colors"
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

      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomOpen(false)}
            className="absolute top-5 right-5 p-2 text-white hover:text-[#B99A65]"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            className="max-w-full max-h-[88vh] object-contain"
          />
        </div>
      )}
    </div>
  );
}
