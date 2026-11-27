"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Flower2,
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
import { DecantSizeLabel, PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { buildProductDetailEnquiryUrl } from "@/lib/whatsapp";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { addToCart, wishlist, toggleWishlist } = useStore();

  const product = PRODUCTS.find((p) => p.slug === slug) ?? PRODUCTS[0];
  const [selectedSize, setSelectedSize] = useState<DecantSizeLabel>(
    product.sizes[1]?.label ?? product.sizes[0]?.label ?? "5ml"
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
    <div className="flex flex-col w-full bg-[#131314] text-[#F5F1E9]">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-6 pb-6 flex items-center justify-between text-xs text-[#B8B0A2]">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/" className="hover:text-[#E6C184] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#E6C184] transition-colors">
            {product.collectionLabel}
          </Link>
          <span>/</span>
          <span className="text-[#E6C184] font-medium">{product.name}</span>
        </div>
        <div className="hidden md:flex items-center gap-3 text-[11px] uppercase tracking-wider">
          <span>{product.vialType}</span>
          <span>•</span>
          <span>{product.concentration}</span>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pb-16">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="w-full aspect-[4/5] bg-[#1C1B1C] border border-[#33302B] overflow-hidden relative group">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute top-4 left-4 z-10 bg-[#131314]/85 backdrop-blur-md px-3 py-1 text-[10px] text-[#E6C184] uppercase tracking-[0.15em] border border-[#33302B] font-medium">
              {product.concentration}
            </div>
            <button
              type="button"
              aria-label="Zoom image"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 right-4 z-10 w-10 h-10 bg-[#131314]/85 backdrop-blur-md border border-[#33302B] flex items-center justify-center text-[#E6C184] hover:bg-[#C9A66B] hover:text-[#131314] transition-all"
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
                  className={`aspect-square bg-[#1C1B1C] border overflow-hidden transition-all ${
                    activeImageIdx === idx
                      ? "border-2 border-[#C9A66B] opacity-100"
                      : "border-[#33302B] opacity-65 hover:opacity-100"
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

        {/* Right: Details */}
        <div className="lg:col-span-5 flex flex-col gap-6 bg-[#1C1B1C] p-6 sm:p-8 border border-[#33302B]">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#C9A66B] uppercase tracking-[0.18em] font-semibold">
                {product.collectionLabel}
              </span>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`flex items-center gap-1.5 text-xs uppercase tracking-wider transition-colors ${
                  isWishlisted ? "text-[#E6C184]" : "text-[#B8B0A2] hover:text-[#F5F1E9]"
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
                {isWishlisted ? "Saved" : "Save"}
              </button>
            </div>
            <h1 className="font-editorial text-3xl lg:text-4xl text-[#F5F1E9] mt-2 mb-3">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-editorial text-2xl text-[#E6C184]">
                {formatINR(currentSizeObj.price)}
              </span>
              <span className="text-xs text-[#B8B0A2]">
                ({selectedSize} • {currentSizeObj.spraysApprox})
              </span>
              <span className="bg-[#131314] border border-[#33302B] text-[#B8B0A2] text-[10px] uppercase tracking-wider px-2.5 py-1">
                Sample Demo Price
              </span>
            </div>
          </div>

          <p className="text-sm text-[#B8B0A2] leading-relaxed">{product.description}</p>

          {/* Reusable 3ml / 5ml / 10ml / 20ml Size Selector */}
          <div className="flex flex-col gap-2.5">
            <label className="text-xs uppercase tracking-wider text-[#F5F1E9] font-semibold">
              Select Decant Size
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
              {product.sizes.map((s) => {
                const selected = selectedSize === s.label;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSize(s.label)}
                    className={`py-3 px-3 text-center relative transition-all border ${
                      selected
                        ? "bg-[#C9A66B] text-[#131314] border-[#C9A66B]"
                        : "bg-[#131314] text-[#F5F1E9] border-[#33302B] hover:border-[#C9A66B]"
                    }`}
                  >
                    <span className="block font-bold text-sm">{s.label}</span>
                    <span
                      className={`text-xs block ${
                        selected ? "text-[#131314]/85 font-medium" : "text-[#E6C184]"
                      }`}
                    >
                      {formatINR(s.price)}
                    </span>
                    <span
                      className={`text-[10px] block mt-0.5 ${
                        selected ? "text-[#131314]/75" : "text-[#B8B0A2]"
                      }`}
                    >
                      {s.spraysApprox}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & CTA */}
          <div className="flex flex-col gap-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-[#131314] border border-[#33302B]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-12 flex items-center justify-center text-[#B8B0A2] hover:text-[#F5F1E9]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-sm">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-11 h-12 flex items-center justify-center text-[#B8B0A2] hover:text-[#F5F1E9]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => addToCart(product.id, selectedSize, quantity)}
                className="flex-1 bg-[#C9A66B] text-[#131314] font-bold py-3.5 px-6 text-xs uppercase tracking-[0.14em] hover:bg-[#E6C184] transition-colors"
              >
                Add {selectedSize} to Bag
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="border border-[#C9A66B] text-[#E6C184] font-bold py-3 px-4 text-xs uppercase tracking-wider hover:bg-[#C9A66B]/10 transition-colors"
              >
                Buy Now (Demo)
              </button>
              <a
                href={buildProductDetailEnquiryUrl(
                  product,
                  selectedSize,
                  currentSizeObj.price
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#25D366]/10 border border-[#25D366]/45 text-[#25D366] font-bold py-3 px-4 text-xs uppercase tracking-wider hover:bg-[#25D366]/20 transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Enquire on WhatsApp
              </a>
            </div>
          </div>

          {/* Fragrance Notes */}
          <div className="border-t border-[#33302B] pt-5 space-y-3">
            <h3 className="font-editorial text-xl text-[#F5F1E9]">Olfactory Notes</h3>
            <div className="bg-[#131314] p-4 border border-[#33302B] space-y-3">
              <div className="flex items-start justify-between border-b border-[#33302B] pb-2.5">
                <div>
                  <span className="text-[10px] text-[#C9A66B] uppercase tracking-widest font-semibold block mb-0.5">
                    Top Notes
                  </span>
                  <span className="text-sm text-[#F5F1E9]">{product.notes.top}</span>
                </div>
                <Wind className="w-4 h-4 text-[#C9A66B]" />
              </div>
              <div className="flex items-start justify-between border-b border-[#33302B] pb-2.5">
                <div>
                  <span className="text-[10px] text-[#C9A66B] uppercase tracking-widest font-semibold block mb-0.5">
                    Heart Notes
                  </span>
                  <span className="text-sm text-[#F5F1E9]">{product.notes.heart}</span>
                </div>
                <Flower2 className="w-4 h-4 text-[#C9A66B]" />
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] text-[#C9A66B] uppercase tracking-widest font-semibold block mb-0.5">
                    Base Notes
                  </span>
                  <span className="text-sm text-[#F5F1E9]">{product.notes.base}</span>
                </div>
                <Sparkles className="w-4 h-4 text-[#C9A66B]" />
              </div>
            </div>
          </div>

          <div className="bg-[#131314] p-4 flex items-start gap-3 border border-[#33302B]">
            <Truck className="w-5 h-5 text-[#C9A66B] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-[#B8B0A2] leading-relaxed">
              <strong className="text-[#F5F1E9] block mb-0.5">
                Pan-India Shipping from Hyderabad
              </strong>
              Sample product listing for Decant Shop presentation. Pricing and availability are demonstration content only.
            </p>
          </div>
        </div>
      </section>

      {/* Related Decants */}
      <section className="w-full bg-[#1C1B1C] py-14 border-t border-[#33302B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs text-[#C9A66B] uppercase tracking-[0.2em] font-semibold mb-1 block">
                More Sample Decants
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#F5F1E9]">
                Related Fragrances
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs text-[#E6C184] uppercase tracking-widest hover:underline flex items-center gap-1 font-semibold"
            >
              Explore Full Catalogue <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <div
                key={rel.id}
                className="bg-[#131314] border border-[#33302B] flex flex-col group"
              >
                <Link
                  href={`/product/${rel.slug}`}
                  className="aspect-[4/3] bg-[#242325] relative overflow-hidden block"
                >
                  <img
                    src={rel.image}
                    alt={rel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-[#131314]/85 px-2.5 py-0.5 text-[10px] text-[#E6C184] uppercase tracking-widest border border-[#33302B]">
                    {rel.collectionLabel}
                  </span>
                </Link>
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <Link href={`/product/${rel.slug}`}>
                      <h3 className="font-editorial text-base text-[#F5F1E9] group-hover:text-[#E6C184] mb-1">
                        {rel.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#B8B0A2] line-clamp-2">{rel.shortNotes}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#33302B]">
                    <span className="font-editorial text-base text-[#E6C184]">
                      {formatINR(rel.sizes[0].price)} / {rel.sizes[0].label.toUpperCase()}
                    </span>
                    <Link
                      href={`/product/${rel.slug}`}
                      className="border border-[#33302B] hover:bg-[#C9A66B] hover:text-[#131314] hover:border-[#C9A66B] text-[#F5F1E9] px-4 py-2 text-xs uppercase font-semibold transition-colors"
                    >
                      View Details
                    </Link>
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
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomOpen(false)}
            className="absolute top-5 right-5 p-2 text-white hover:text-[#E6C184]"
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
