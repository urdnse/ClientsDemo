"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Heart,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RotateCw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { Product } from "@/types";
import { shriviApi } from "@/lib/api-client";
import {
  buildProductAccordions,
  getVerifiedPurityBadge,
  isValidIndianPincode,
} from "@/lib/product-content";
import type { PincodeLookupResult } from "@/server/services/locationService";
import {
  isPubliclyAvailableProduct,
  isValidApiProduct,
  mapApiProductToStorefront,
} from "@/lib/catalog-mapper";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "./ProductCard";
import { ShriviImage } from "@/components/ui/ShriviImage";

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter();
  const {
    products: catalogProducts,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setCartOpen,
  } = useStore();

  const [liveProduct, setLiveProduct] = useState<Product>(product);
  const [isUnavailable, setIsUnavailable] = useState<boolean>(
    !isPubliclyAvailableProduct(product)
  );

  useEffect(() => {
    setLiveProduct(product);
    setIsUnavailable(!isPubliclyAvailableProduct(product));

    let active = true;
    void shriviApi.products.get(product.slug).then((res) => {
      if (!active) return;
      if (res.success && isValidApiProduct(res.data)) {
        const mapped = mapApiProductToStorefront(res.data);
        if (!isPubliclyAvailableProduct(mapped)) {
          setIsUnavailable(true);
          return;
        }
        setLiveProduct(mapped);
        setIsUnavailable(false);
      } else if (res.error && res.error.toLowerCase().includes("not found")) {
        setIsUnavailable(true);
      }
    });

    return () => {
      active = false;
    };
  }, [product]);

  const [selectedImage, setSelectedImage] = useState(
    liveProduct.gallery[0] || liveProduct.image
  );

  // Sync selectedImage whenever product changes (fixes route changes and resets to first photo)
  useEffect(() => {
    setSelectedImage(liveProduct.gallery[0] || liveProduct.image);
  }, [liveProduct.id, liveProduct.gallery, liveProduct.image]);

  // Gallery swipe handlers for mobile
  const gallery =
    liveProduct.gallery && liveProduct.gallery.length > 0
      ? liveProduct.gallery
      : [liveProduct.image];
  const galleryIndex = gallery.indexOf(selectedImage);
  const currentIdx = galleryIndex >= 0 ? galleryIndex : 0;

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    // Detect horizontal swipe (> 35px threshold and horizontally dominant)
    if (Math.abs(deltaX) > 35 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      if (deltaX < 0) {
        // Swipe left -> next image
        const nextIdx = (currentIdx + 1) % gallery.length;
        setSelectedImage(gallery[nextIdx]);
      } else {
        // Swipe right -> prev image
        const prevIdx = (currentIdx - 1 + gallery.length) % gallery.length;
        setSelectedImage(gallery[prevIdx]);
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };
  const [selectedFinish, setSelectedFinish] = useState(
    liveProduct.finishOptions[0] || "925 Sterling Silver"
  );
  const [selectedSize, setSelectedSize] = useState(
    liveProduct.sizeOptions?.[0] || "Free Size / Adjustable"
  );

  useEffect(() => {
    const finishes = liveProduct.finishOptions || ["925 Sterling Silver"];
    if (!finishes.includes(selectedFinish)) {
      setSelectedFinish(finishes[0] || "925 Sterling Silver");
    }
    const sizes = liveProduct.sizeOptions || [];
    if (sizes.length > 0 && !sizes.includes(selectedSize)) {
      setSelectedSize(sizes[0]);
    }
  }, [liveProduct, selectedFinish, selectedSize]);
  const [quantity, setQuantity] = useState(1);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    details: true,
    specifications: false,
    packaging: false,
    care: false,
  });

  // Pincode check state (backed by /api/v1/location/pincode)
  const [pincode, setPincode] = useState("");
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const [pincodeResult, setPincodeResult] = useState<PincodeLookupResult | null>(null);
  const pinRequestInFlightRef = useRef(false);
  const [couponCopied, setCouponCopied] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const stockCount = typeof liveProduct.stock === "number" ? liveProduct.stock : 0;
  const isOutOfStock = isUnavailable || stockCount <= 0;

  useEffect(() => {
    if (stockCount > 0 && quantity > stockCount) {
      setQuantity(stockCount);
    }
  }, [stockCount, quantity]);

  const wishlisted = isWishlisted(liveProduct.id);
  const relatedProducts = catalogProducts
    .filter((p) => p.id !== liveProduct.id && p.category === liveProduct.category)
    .slice(0, 4);

  const toggleAccordion = (id: string) => {
    setOpenAccordions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const added = addToCart(liveProduct, quantity, selectedFinish, selectedSize);
    if (added) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
      setCartOpen(true);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const added = addToCart(liveProduct, quantity, selectedFinish, selectedSize);
    if (added) {
      router.push("/checkout");
    }
  };

  const handleCopyCoupon = () => {
    navigator.clipboard?.writeText("SHRIVI200");
    setCouponCopied(true);
    setTimeout(() => setCouponCopied(false), 2000);
  };

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinRequestInFlightRef.current) return;

    const cleanPin = pincode.trim();
    if (!isValidIndianPincode(cleanPin)) {
      setPincodeResult(null);
      setPincodeError("Please enter a valid 6-digit Indian PIN code (cannot start with 0).");
      return;
    }

    pinRequestInFlightRef.current = true;
    setPincodeLoading(true);
    setPincodeError(null);
    setPincodeResult(null);

    try {
      const res = await shriviApi.location.lookupPincode(cleanPin);
      if (!res.success || !res.data) {
        setPincodeError(
          res.error ||
            "Unable to verify this PIN code right now. Delivery availability will be confirmed at checkout."
        );
        return;
      }
      setPincodeResult(res.data);
    } catch {
      setPincodeError(
        "Network error while checking PIN code. Please try again or confirm your address at checkout."
      );
    } finally {
      pinRequestInFlightRef.current = false;
      setPincodeLoading(false);
    }
  };

  const rating = liveProduct.rating || 4.8;
  const reviewCount = liveProduct.reviewCount || 0;
  const originalPrice = liveProduct.originalPriceDisplay;
  const discount = liveProduct.discountPercent;
  const couponPrice = liveProduct.couponPrice;

  const purityBadge = getVerifiedPurityBadge(liveProduct);
  const specificationAccordions = buildProductAccordions(liveProduct);

  if (isUnavailable) {
    return (
      <div className="bg-[#FAF8F5] min-h-[60vh] flex items-center justify-center px-4 py-16">
        <div className="bg-white border border-neutral-200 rounded-xl p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <h1 className="font-headline text-2xl font-bold text-[#430F22]">
            Piece Currently Unavailable
          </h1>
          <p className="text-sm text-neutral-600">
            This 925 sterling silver piece is no longer active in our live catalogue.
          </p>
          <Link
            href="/collections"
            className="inline-block bg-[#430F22] text-[#F8F5EF] px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider"
          >
            Browse Active Jewellery
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF8F5] min-h-screen text-[#292522]">
      {/* Top Promotional Bar */}
      <div className="bg-[#430F22] text-[#F8F5EF] py-2 px-4 text-center text-xs tracking-wider flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-[#C6A66B]" />
        <span>
          Use Code <strong className="text-[#C6A66B]">SHRIVI200</strong> &amp; get
          flat <strong>₹200 OFF</strong> on orders above ₹1,499
        </span>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Breadcrumb Navigation (GIVA format) */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-neutral-500 mb-4 flex items-center gap-1.5 flex-wrap"
        >
          <Link href="/" className="hover:text-[#430F22] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
          <Link
            href="/collections"
            className="hover:text-[#430F22] transition-colors"
          >
            Jewellery
          </Link>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
          <Link
            href={`/collections/${liveProduct.category}`}
            className="hover:text-[#430F22] transition-colors capitalize"
          >
            {liveProduct.category}
          </Link>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
          <span className="text-[#292522] font-medium truncate max-w-xs sm:max-w-md">
            {liveProduct.name}
          </span>
        </nav>

        {/* Main PDP Grid: Left Gallery + Right Purchase Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
          {/* Left Column: High-Res Image Gallery (Static on mobile, sticky only on desktop) */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-3 sm:gap-4 relative lg:sticky lg:top-24">
            {/* Thumbnails Strip */}
            <div className="flex md:flex-col gap-2.5 sm:gap-3 overflow-x-auto md:overflow-y-auto scrollbar-none md:w-20 shrink-0 pb-1">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-md sm:rounded-lg overflow-hidden border-2 transition-all shrink-0 bg-white cursor-pointer ${
                    selectedImage === img
                      ? "border-[#430F22] ring-2 ring-[#C6A66B]/60 shadow-md scale-[1.03]"
                      : "border-neutral-200 hover:border-[#430F22]/50 opacity-70 hover:opacity-100"
                  }`}
                >
                  <ShriviImage
                    src={img}
                    alt={`${liveProduct.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            {/* Main Primary Viewport with Mobile Swipe Support */}
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="flex-1 relative aspect-square sm:aspect-[4/5] bg-white rounded-lg sm:rounded-xl border border-neutral-200/90 overflow-hidden shadow-sm touch-pan-y select-none"
            >
              <ShriviImage
                key={selectedImage}
                src={selectedImage}
                alt={liveProduct.name}
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
              />

              {/* Hallmarking Purity Badge on Image */}
              <div className="absolute top-3 left-3 bg-[#430F22]/90 backdrop-blur-xs text-[#F8F5EF] text-[11px] font-semibold px-2.5 py-1 rounded shadow-sm flex items-center gap-1.5 pointer-events-none">
                <Award className="w-3.5 h-3.5 text-[#C6A66B]" />
                <span>925 Sterling Silver</span>
              </div>

              {/* Wishlist Button */}
              <button
                type="button"
                onClick={() => toggleWishlist(liveProduct.id)}
                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs border border-neutral-200 flex items-center justify-center transition-all shadow-sm ${
                  wishlisted
                    ? "text-[#430F22] bg-[#430F22]/10 border-[#430F22]"
                    : "text-neutral-600 hover:text-[#430F22]"
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={2}
                  fill={wishlisted ? "currentColor" : "none"}
                />
              </button>

              {/* Mobile Swipe Pagination Dots Indicator */}
              {gallery.length > 1 && (
                <div className="md:hidden absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-full pointer-events-none">
                  {gallery.map((_, dotIdx) => (
                    <span
                      key={dotIdx}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        dotIdx === currentIdx ? "w-4 bg-[#C6A66B]" : "w-1.5 bg-white/60"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Purchasing & Details Section */}
          <div className="lg:col-span-5 flex flex-col space-y-5">
            {/* Header info */}
            <div className="border-b border-neutral-200 pb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#430F22]">
                  SHRIVI 925 JEWELLERY {liveProduct.sku ? `· ${liveProduct.sku}` : ""}
                </span>
                {liveProduct.badge && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded">
                    {liveProduct.badge}
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-3xl text-[#292522] font-bold leading-tight">
                {liveProduct.name}
              </h1>

              {/* Star Rating & Live Stock Availability */}
              <div className="flex items-center flex-wrap gap-2 mt-2">
                <div className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-emerald-800 text-xs font-semibold">
                  <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                  <span>{rating}</span>
                </div>
                {reviewCount > 0 ? (
                  <span className="text-xs text-neutral-500 font-medium">
                    {reviewCount} Customer Ratings
                  </span>
                ) : (
                  <span className="text-xs text-neutral-500 font-medium">
                    BIS 925 Hallmarked
                  </span>
                )}
                <span className="text-xs text-neutral-300">|</span>
                {isOutOfStock ? (
                  <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                    Out of Stock
                  </span>
                ) : stockCount <= 5 ? (
                  <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    Only {stockCount} left in stock
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700">
                    In Stock ({stockCount} available)
                  </span>
                )}
              </div>

              {/* Pricing Line (GIVA style) */}
              <div className="flex items-baseline gap-3 mt-3">
                <span className="font-bold text-2xl sm:text-3xl text-[#292522] tabular-nums">
                  {liveProduct.priceDisplay}
                </span>
                {originalPrice && (
                  <span className="text-sm text-neutral-400 line-through tabular-nums">
                    MRP {originalPrice}
                  </span>
                )}
                {discount && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                    {discount}% OFF
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                Inclusive of all taxes · Free insured express shipping
              </p>
              <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                {liveProduct.description}
              </p>
            </div>

            {/* GIVA Coupon Callout Banner */}
            <div className="bg-amber-50/80 border border-amber-200/90 rounded-lg p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#430F22] text-[#F8F5EF] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#C6A66B]" />
                </div>
                <div>
                  {couponPrice !== undefined ? (
                    <p className="text-xs font-semibold text-[#292522]">
                      Get it for{" "}
                      <strong className="text-[#430F22] font-bold">
                        ₹{couponPrice.toLocaleString("en-IN")}
                      </strong>{" "}
                      with coupon
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-[#292522]">
                      Save <strong className="text-[#430F22] font-bold">₹200</strong> on orders of ₹1,499+
                    </p>
                  )}
                  <p className="text-[11px] text-neutral-500">
                    Use code <span className="font-mono font-bold text-[#430F22]">SHRIVI200</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCoupon}
                className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-neutral-300 rounded text-xs font-semibold text-[#430F22] hover:bg-neutral-50 transition-colors shadow-2xs"
              >
                {couponCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Metal Tone / Finish Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                  Metal &amp; Finish:{" "}
                  <strong className="text-[#430F22]">{selectedFinish}</strong>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {liveProduct.finishOptions.map((finish) => (
                  <button
                    key={finish}
                    type="button"
                    onClick={() => setSelectedFinish(finish)}
                    className={`px-3 py-1.5 rounded border text-xs font-medium transition-all ${selectedFinish === finish
                      ? "border-[#430F22] bg-[#430F22] text-white shadow-2xs"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-[#430F22]"
                      }`}
                  >
                    {finish}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Options (with Size Guide link modal) */}
            {liveProduct.sizeOptions && liveProduct.sizeOptions.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Select Size:{" "}
                    <strong className="text-[#430F22]">{selectedSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs text-[#430F22] hover:underline font-medium"
                  >
                    <Ruler className="w-3 h-3" />
                    <span>Find Your Size</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {liveProduct.sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-3.5 py-1.5 rounded border text-xs font-medium transition-all ${selectedSize === size
                        ? "border-[#430F22] bg-[#430F22] text-white shadow-2xs"
                        : "border-neutral-300 bg-white text-neutral-700 hover:border-[#430F22]"
                        }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                Quantity:
              </span>
              <div className="inline-flex items-center border border-neutral-300 bg-white rounded">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-1 text-neutral-600 hover:text-[#430F22] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-xs font-bold tabular-nums">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= stockCount}
                  onClick={() => setQuantity((q) => Math.min(stockCount, q + 1))}
                  className="px-2.5 py-1 text-neutral-600 hover:text-[#430F22] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Dual CTA Buttons (Add to Cart + Buy Now) */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`w-full py-3 px-4 rounded text-xs font-bold uppercase tracking-wider transition-all duration-200 border-2 ${
                  isOutOfStock
                    ? "border-neutral-300 bg-neutral-200 text-neutral-500 cursor-not-allowed"
                    : justAdded
                    ? "bg-emerald-700 border-emerald-700 text-white"
                    : "border-[#430F22] bg-white text-[#430F22] hover:bg-[#430F22]/5"
                }`}
              >
                {isOutOfStock ? "Out of Stock" : justAdded ? "Added to Bag ✓" : "Add to Cart"}
              </button>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className={`w-full py-3 px-4 rounded text-xs font-bold uppercase tracking-wider shadow-sm transition-all ${
                  isOutOfStock
                    ? "bg-neutral-300 text-neutral-500 cursor-not-allowed"
                    : "bg-[#430F22] text-white hover:bg-[#430F22]/90"
                }`}
              >
                {isOutOfStock ? "Unavailable" : "Buy Now"}
              </button>
            </div>

            {/* Pincode Delivery Estimator Widget */}
            <div className="border border-neutral-200 bg-white p-3.5 rounded-lg">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-wider text-neutral-700">
                <MapPin className="w-3.5 h-3.5 text-[#430F22]" />
                <span>Delivery &amp; Services Check</span>
              </div>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit Pincode"
                  aria-label="Enter 6-digit Indian PIN code"
                  value={pincode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setPincode(digits);
                    setPincodeError(null);
                    setPincodeResult(null);
                  }}
                  className="flex-1 border border-neutral-300 rounded px-3 py-1.5 text-xs text-[#292522] focus:outline-none focus:border-[#430F22]"
                />
                <button
                  type="submit"
                  disabled={pincodeLoading}
                  className="px-4 py-1.5 bg-[#430F22] text-white rounded text-xs font-semibold hover:bg-[#430F22]/90 transition-colors disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {pincodeLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{pincodeLoading ? "Checking..." : "Check"}</span>
                </button>
              </form>

              {pincodeResult ? (
                <div className="mt-2 text-xs text-emerald-800 space-y-0.5">
                  <p className="font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      PIN code {pincodeResult.pincode} verified:{" "}
                      {[pincodeResult.city || pincodeResult.district, pincodeResult.state]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </p>
                  <p className="text-[11px] text-neutral-500 pl-4.5">
                    Postal region verified. Shipping &amp; COD eligibility are confirmed at checkout.
                  </p>
                </div>
              ) : pincodeError ? (
                <p className="text-[11px] text-red-700 mt-1.5 flex items-start gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{pincodeError}</span>
                </p>
              ) : (
                <p className="text-[11px] text-neutral-500 mt-1.5">
                  Enter a valid 6-digit Indian PIN code to verify postal region.
                </p>
              )}
            </div>

            {/* Trust Assurances Icons Strip (GIVA style) */}
            <div className="grid grid-cols-3 gap-2 py-3 border-y border-neutral-200 text-center">
              <div className="flex flex-col items-center">
                <Award className="w-5 h-5 text-[#430F22] mb-1" />
                <span className="text-[11px] font-bold text-[#292522]">
                  {purityBadge.title}
                </span>
                <span className="text-[10px] text-neutral-500">
                  {purityBadge.subtitle}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <RotateCw className="w-5 h-5 text-[#430F22] mb-1" />
                <span className="text-[11px] font-bold text-[#292522]">
                  30-Day Easy Returns
                </span>
                <span className="text-[10px] text-neutral-500">Hassle-Free</span>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck className="w-5 h-5 text-[#430F22] mb-1" />
                <span className="text-[11px] font-bold text-[#292522]">
                  6-Month Warranty
                </span>
                <span className="text-[10px] text-neutral-500">Plating Guarantee</span>
              </div>
            </div>

            {/* Product Specification Accordions */}
            <div className="divide-y divide-neutral-200 border-t border-neutral-200">
              {specificationAccordions.map((acc) => (
                <div key={acc.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => toggleAccordion(acc.id)}
                    className="w-full flex items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-neutral-800 hover:text-[#430F22]"
                  >
                    <span>{acc.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${openAccordions[acc.id] ? "rotate-180" : ""
                        }`}
                    />
                  </button>
                  {openAccordions[acc.id] && (
                    <div className="mt-2 text-xs text-neutral-600 leading-relaxed whitespace-pre-line pl-1">
                      {acc.content}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* You May Also Like / Complete the Look Carousel */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 pt-8 border-t border-neutral-200">
            <div className="flex items-baseline justify-between mb-6">
              <div>
                <h2 className="font-headline text-2xl sm:text-3xl font-bold text-[#430F22]">
                  Complete the Look
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Hand-curated 925 sterling silver pairings styled together.
                </p>
              </div>
              <Link
                href={`/collections/${liveProduct.category}`}
                className="text-xs text-[#430F22] font-semibold uppercase tracking-wider hover:underline"
              >
                View all {liveProduct.category} →
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sizing Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setSizeGuideOpen(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-headline text-xl font-bold text-[#430F22] mb-2">
              Ring Sizing Guide
            </h3>
            <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
              Wrap a strip of paper around the base of your intended finger. Mark where the paper overlaps and measure the millimeters with a ruler.
            </p>
            <table className="w-full text-xs text-left border-collapse border border-neutral-200 mb-4">
              <thead>
                <tr className="bg-neutral-100 text-neutral-700">
                  <th className="p-2 border border-neutral-200">Indian Size</th>
                  <th className="p-2 border border-neutral-200">Diameter (mm)</th>
                  <th className="p-2 border border-neutral-200">Circumference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-neutral-600">
                <tr>
                  <td className="p-2 font-semibold">Size 6</td>
                  <td className="p-2">14.3 mm</td>
                  <td className="p-2">45.0 mm</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold">Size 7</td>
                  <td className="p-2">14.7 mm</td>
                  <td className="p-2">46.2 mm</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold">Size 8</td>
                  <td className="p-2">15.1 mm</td>
                  <td className="p-2">47.5 mm</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold">Size 9</td>
                  <td className="p-2">15.5 mm</td>
                  <td className="p-2">48.7 mm</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold">Size 10</td>
                  <td className="p-2">15.9 mm</td>
                  <td className="p-2">50.0 mm</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold">Adjustable</td>
                  <td className="p-2" colSpan={2}>
                    Flexible open band (fits Size 6 to 11 comfortably)
                  </td>
                </tr>
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(false)}
              className="w-full py-2 bg-[#430F22] text-white rounded text-xs font-semibold uppercase tracking-wider"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
