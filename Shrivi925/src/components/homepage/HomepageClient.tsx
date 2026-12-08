"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Gift,
  HeartHandshake,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  CATEGORY_STORIES,
  PRICE_TIERS_GIVA,
  SHOP_BY_BOND_ARCHES,
  SHOP_BY_COLOUR,
} from "@/data/categories";
import { STITCH_IMAGES } from "@/data/images";
import { ProductCard } from "@/components/products/ProductCard";
import {
  CatalogErrorBanner,
  ProductGridSkeleton,
} from "@/components/products/ProductGridStates";
import { ShriviImage } from "@/components/ui/ShriviImage";
import { useStore } from "@/context/StoreContext";
import { MobileWeddingCampaign } from "./MobileWeddingCampaign";
import { WorldOfShriviSection } from "./WorldOfShriviSection";

const HERO_SLIDES = [
  {
    id: "love-for-silver",
    tag: "LIMITED EDITION",
    headline: "Love for Silver",
    offer: "UPTO 20% OFF",
    subtext: "On all premium 925 silver jewellery · Limited festive pricing",
    primaryCta: { label: "Shop Now", href: "/collections?sort=bestsellers" },
    secondaryCta: { label: "Explore Collection", href: "/collections" },
    image: STITCH_IMAGES.heroLoveForSilver,
    alt: "Love for Silver - UPTO 20% OFF on Silver Jewellery",
    isFullBanner: true,
  },
  {
    id: "pendant-edit",
    tag: "NEW LAUNCH",
    headline: "The New Pendant Edit",
    offer: "TIMELESS ELEGANCE",
    subtext: "Small details, timeless elegance · Discover our latest pendant collection",
    primaryCta: { label: "Explore Collection", href: "/collections/necklaces" },
    secondaryCta: { label: "View Pendants", href: "/collections/necklaces" },
    image: STITCH_IMAGES.heroPendantEdit,
    alt: "The New Pendant Edit - Small Details. Timeless Elegance.",
    isFullBanner: true,
  },
  {
    id: "heart-collection",
    tag: "SIGNATURE EDIT",
    headline: "The Heart Collection",
    offer: "A HEART THAT SPEAKS",
    subtext: "Discover the beauty of our new heart-shaped pendants in pure silver",
    primaryCta: { label: "Discover Now", href: "/collections/necklaces?theme=Heart" },
    secondaryCta: { label: "Shop All", href: "/collections" },
    image: STITCH_IMAGES.heroHeartCollection,
    alt: "The Heart Collection - A Heart That Speaks",
    isFullBanner: true,
  },
  {
    id: "art-of-red",
    tag: "RUBY & ZIRCON",
    headline: "The Art of Red",
    offer: "ELEGANCE IN EVERY SPARKLE",
    subtext: "Discover our new earrings collection with ruby red gemstones and brilliant zircon",
    primaryCta: { label: "Explore Collection", href: "/collections/earrings" },
    secondaryCta: { label: "Shop Earrings", href: "/collections/earrings" },
    image: STITCH_IMAGES.heroArtOfRed,
    alt: "SHRIVI Presents The Art of Red - Elegance in Every Sparkle",
    isFullBanner: true,
  },
  {
    id: "complete-look",
    tag: "CURATED SETS",
    headline: "The Complete Look",
    offer: "FOUR BEAUTIFUL WAYS",
    subtext: "Every detail tells a story · Four beautiful ways to express your style",
    primaryCta: { label: "Explore Collection", href: "/collections" },
    secondaryCta: { label: "View All", href: "/collections" },
    image: STITCH_IMAGES.heroCompleteLook,
    alt: "SHRIVI Presents The Complete Look - Every Detail Tells a Story",
    isFullBanner: true,
  },
];

const EXPLORE_TABS = [
  { id: "all", label: "All" },
  { id: "bestsellers", label: "Bestsellers" },
  { id: "rings", label: "Rings" },
  { id: "earrings", label: "Earrings" },
  { id: "necklaces", label: "Necklaces & Pendants" },
  { id: "bracelets", label: "Bracelets" },
  { id: "anklets", label: "Anklets" },
  { id: "men", label: "Men in Silver" },
];

export function HomepageClient() {
  const {
    products,
    categories,
    catalogLoading,
    catalogError,
    refreshCatalog,
  } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  // Auto-play hero slider every 4.5 seconds like giva.co
  useEffect(() => {
    if (isHeroPaused) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isHeroPaused, heroIndex]);

  const activeSlide = HERO_SLIDES[heroIndex] || HERO_SLIDES[0];

  // Mobile Hero Touch Swipe Handling
  const heroTouchStartX = useRef<number | null>(null);
  const heroTouchStartY = useRef<number | null>(null);
  const heroIsSwiping = useRef(false);

  const handleHeroTouchStart = (e: React.TouchEvent) => {
    setIsHeroPaused(true);
    heroTouchStartX.current = e.touches[0].clientX;
    heroTouchStartY.current = e.touches[0].clientY;
    heroIsSwiping.current = false;
  };

  const handleHeroTouchMove = (e: React.TouchEvent) => {
    if (heroTouchStartX.current === null || heroTouchStartY.current === null) return;
    const deltaX = e.touches[0].clientX - heroTouchStartX.current;
    const deltaY = e.touches[0].clientY - heroTouchStartY.current;
    if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
      heroIsSwiping.current = true;
    }
  };

  const handleHeroTouchEnd = (e: React.TouchEvent) => {
    setIsHeroPaused(false);
    if (heroTouchStartX.current === null || heroTouchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - heroTouchStartX.current;
    const deltaY = e.changedTouches[0].clientY - heroTouchStartY.current;

    // Detect horizontal swipe (> 35px threshold and horizontally dominant)
    if (Math.abs(deltaX) > 35 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      if (deltaX < 0) {
        // Swipe left -> next slide
        setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
      } else {
        // Swipe right -> previous slide
        setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
      }
    }

    heroTouchStartX.current = null;
    heroTouchStartY.current = null;
    setTimeout(() => {
      heroIsSwiping.current = false;
    }, 100);
  };

  const exploreTabs =
    categories.length > 0
      ? [
          { id: "all", label: "All" },
          { id: "bestsellers", label: "Bestsellers" },
          ...categories.map((cat) => ({ id: cat.slug, label: cat.name })),
        ]
      : EXPLORE_TABS;

  // Filter live products for "Explore Now" tabbed showcase
  const filteredProducts = products.filter((p) => {
    if (activeTab === "all") return true;
    if (activeTab === "bestsellers") return p.isBestseller;
    return p.category === activeTab;
  });

  const scrollCategories = (direction: "left" | "right") => {
    if (!categoryScrollRef.current) return;
    const offset = direction === "left" ? -440 : 440;
    categoryScrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <div className="w-full flex flex-col gap-5 sm:gap-8 md:gap-14 pb-12 sm:pb-16">
      {/* =========================================================================
          SECTION 1: SQUIRCLE CATEGORY STORIES BAR (ENLARGED LUXURY BROWSING)
      ========================================================================= */}
      <section className="bg-[#FCFAF7] border-b border-[#EAE2D5]/80 py-2.5 sm:py-3.5 md:py-6 lg:py-8 relative">
        <div className="shrivi-container relative">
          {/* Scroll Buttons for Desktop */}
          <button
            type="button"
            onClick={() => scrollCategories("left")}
            aria-label="Scroll categories left"
            className="hidden md:flex absolute -left-3 lg:-left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-white shadow-lg border border-[#EAE2D5] items-center justify-center text-[#430F22] hover:bg-[#430F22] hover:text-[#F8F5EF] transition-all hover:scale-110 active:scale-95"
          >
            <ChevronLeft className="w-5 h-5 lg:w-6 lg:h-6" />
          </button>

          <button
            type="button"
            onClick={() => scrollCategories("right")}
            aria-label="Scroll categories right"
            className="hidden md:flex absolute -right-3 lg:-right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-white shadow-lg border border-[#EAE2D5] items-center justify-center text-[#430F22] hover:bg-[#430F22] hover:text-[#F8F5EF] transition-all hover:scale-110 active:scale-95"
          >
            <ChevronRight className="w-5 h-5 lg:w-6 lg:h-6" />
          </button>

          {/* Horizontal Scrolling Squircle Bar */}
          <div
            ref={categoryScrollRef}
            className="flex items-center gap-2.5 sm:gap-4 md:gap-6 lg:gap-7 xl:gap-8 overflow-x-auto scrollbar-none py-1.5 scroll-smooth"
          >
            {CATEGORY_STORIES.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                prefetch={true}
                className="flex flex-col items-center gap-1 sm:gap-1.5 flex-shrink-0 group focus:outline-none"
              >
                {/* Squircle Card Container */}
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 md:w-24 md:h-24 lg:w-28 lg:h-28 xl:w-32 xl:h-32 rounded-xl sm:rounded-2xl md:rounded-3xl bg-[#FAF7F2] p-0.5 sm:p-1 md:p-1.5 shadow-xs border border-[#C6A66B]/50 group-hover:border-[#430F22] group-hover:shadow-lg group-hover:-translate-y-1 transition-all duration-300 flex items-center justify-center overflow-hidden">
                  {cat.badge && (
                    <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 md:top-1.5 md:right-1.5 z-10 bg-amber-400 text-[#430F22] text-[8px] sm:text-[9px] md:text-[10px] font-extrabold px-1.5 py-0.2 md:px-2 md:py-0.5 rounded-full uppercase tracking-tighter shadow-xs">
                      {cat.badge}
                    </span>
                  )}
                  <ShriviImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-lg sm:rounded-xl md:rounded-2xl group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="text-[10px] sm:text-xs md:text-sm lg:text-[15px] font-semibold text-neutral-800 text-center whitespace-nowrap group-hover:text-[#430F22] transition-colors mt-0.5 sm:mt-1 md:mt-1.5">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: CAMPAIGN HERO SLIDER (AUTO-CHANGING GIVA STYLE CAROUSEL)
      ========================================================================= */}
      <section
        onMouseEnter={() => setIsHeroPaused(true)}
        onMouseLeave={() => setIsHeroPaused(false)}
        onTouchStart={handleHeroTouchStart}
        onTouchMove={handleHeroTouchMove}
        onTouchEnd={handleHeroTouchEnd}
        className="relative overflow-hidden bg-surface-container-low border-b border-outline group touch-pan-y"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={heroIndex}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.85 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="w-full"
          >
            {/* Designed Graphic Banners (5 GIVA-Style 3:1 Landscape Hero Banners) */}
            <Link
              href={activeSlide.primaryCta.href}
              prefetch={true}
              onClickCapture={(e) => {
                if (heroIsSwiping.current) {
                  e.preventDefault();
                }
              }}
              className="block relative w-full aspect-[1024/341] overflow-hidden bg-[#240612] group/banner focus:outline-none"
            >
              <span className="sr-only">
                {activeSlide.headline} — {activeSlide.alt}
              </span>
              <ShriviImage
                src={activeSlide.image}
                alt={activeSlide.alt}
                className="w-full h-full object-cover object-center group-hover/banner:scale-[1.01] transition-transform duration-700"
              />
            </Link>
          </motion.div>
        </AnimatePresence>

        {/* Floating Side Navigation Arrows on Desktop (GIVA style - strictly hidden on mobile) */}
        <button
          type="button"
          onClick={() => setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          className="hidden md:flex absolute left-3 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 lg:w-11 lg:h-11 rounded-full bg-white/85 hover:bg-white text-[#430F22] shadow-md border border-[#EAE2D5] items-center justify-center transition-all hover:scale-110 active:scale-95"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-5 h-5 lg:w-6 lg:h-6" />
        </button>

        <button
          type="button"
          onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
          className="hidden md:flex absolute right-3 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 lg:w-11 lg:h-11 rounded-full bg-white/85 hover:bg-white text-[#430F22] shadow-md border border-[#EAE2D5] items-center justify-center transition-all hover:scale-110 active:scale-95"
          aria-label="Next slide"
        >
          <ChevronRight className="w-5 h-5 lg:w-6 lg:h-6" />
        </button>

        {/* Hero Slider Dots & Controls (Mobile: Swipe-first with clean centered dots; Desktop: dots + arrow controls) */}
        <div className="shrivi-container py-1.5 sm:py-2.5 bg-surface/90 border-t border-outline flex items-center justify-center md:justify-between">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {HERO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setHeroIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                  idx === heroIndex ? "w-6 sm:w-8 bg-primary" : "w-1.5 sm:w-2 bg-outline-strong/40 hover:bg-outline-strong"
                }`}
              />
            ))}
          </div>

          {/* Desktop-only secondary arrow controls (strictly hidden on mobile as per requirement) */}
          <div className="hidden md:flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
              className="p-1 rounded hover:bg-surface-container text-on-surface"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
              className="p-1 rounded hover:bg-surface-container text-on-surface"
              aria-label="Next slide"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          MOBILE-EXCLUSIVE: THE SHRIVI WEDDING SEASON EDIT (PHASE 1-6)
          Strictly hidden on tablet & desktop (md:hidden)
      ========================================================================= */}
      <MobileWeddingCampaign />

      {/* =========================================================================
          SECTION: GIFTING MADE EASY (CLEAN GIVA-STYLE 3-BUTTON SECTION)
      ========================================================================= */}
      <section className="shrivi-container py-3 sm:py-5 md:py-6">
        {/* Section Heading */}
        <div className="text-center mb-3 sm:mb-4 md:mb-5">
          <h2 className="font-display text-base sm:text-xl md:text-2xl font-semibold text-neutral-800 tracking-tight">
            Gifting Made Easy
          </h2>
        </div>

        {/* 3 Simple Image Buttons (Under 1499, Under 1999, Premium Gifts) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3.5 md:gap-5 lg:gap-6">
          {PRICE_TIERS_GIVA.map((tier) => (
            <Link
              key={tier.id}
              href={tier.href}
              prefetch={true}
              className="group block relative rounded-xl sm:rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            >
              <span className="sr-only">{tier.label}</span>
              <ShriviImage
                src={tier.image}
                alt={tier.label}
                className="w-full h-auto object-cover rounded-xl sm:rounded-2xl group-hover:scale-[1.02] transition-transform duration-300"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================================
          SECTION 5: SHOP BY BOND (DUAL PROMOTIONAL BANNERS)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="text-center mb-3 sm:mb-6">
          <span className="font-label text-[10px] sm:text-xs uppercase tracking-widest text-primary font-semibold">
            CHERISHED RELATIONSHIPS
          </span>
          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl text-on-surface font-bold mt-0.5">
            Shop by Bond
          </h2>
          <p className="text-[11px] sm:text-sm text-on-surface-variant mt-0.5 hidden sm:block">
            Celebrate every milestone with jewellery that endures as long as your memories.
          </p>
        </div>

        {/* Dual Promotional Banners: 2 Columns Side-by-Side (Gifts for Him & Her) */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:gap-6">
          {SHOP_BY_BOND_ARCHES.map((arch) => (
            <Link
              key={arch.id}
              href={arch.href}
              prefetch={true}
              aria-label={arch.title}
              className="group relative rounded-xl sm:rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 border border-outline hover:border-primary/40 block bg-[#F6EEED]"
            >
              <div className="relative w-full aspect-[1024/341] overflow-hidden">
                <ShriviImage
                  src={arch.image}
                  alt={arch.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================================
          SECTION 6: THE WORLD OF SHRIVI (FULL-WIDTH EDITORIAL CAROUSEL)
      ========================================================================= */}
      <WorldOfShriviSection />

      {/* =========================================================================
          SECTION 8: SHOP BY COLOUR / METAL PURITY
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="text-center mb-6">
          <span className="font-label text-xs uppercase tracking-widest text-primary font-semibold">
            FINISHES & TONES
          </span>
          <h2 className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
            Shop by Colour
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Choose your signature metal tone, from radiant silver to warm rose and gold.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
          {SHOP_BY_COLOUR.map((tone) => (
            <Link
              key={tone.label}
              href={tone.href}
              prefetch={true}
              className="group relative block overflow-hidden rounded-2xl bg-white border border-neutral-200/70 hover:border-[#430F22]/40 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="relative w-full aspect-[500/461] overflow-hidden bg-white">
                <ShriviImage
                  src={tone.image}
                  alt={`Shop ${tone.label} Jewellery`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================================
          SECTION 9: EXPLORE NOW (FLAGSHIP MERCHANDISING PRODUCT SHOWCASE)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="text-center mb-6">
          <span className="font-label text-xs uppercase tracking-widest text-primary font-semibold">
            FLAGSHIP CATALOGUE
          </span>
          <h2 className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
            Explore Now
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Discover authentic 925 sterling silver pieces crafted for every day.
          </p>
        </div>

        {/* Category Tabs Filter */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-2 mb-6">
          {exploreTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all uppercase tracking-wider ${
                activeTab === tab.id
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dense 4-5 Column Responsive Product Grid (Matches GIVA) */}
        {catalogLoading && products.length === 0 ? (
          <ProductGridSkeleton count={10} />
        ) : catalogError && products.length === 0 ? (
          <CatalogErrorBanner
            message={catalogError}
            onRetry={() => void refreshCatalog()}
          />
        ) : filteredProducts.length === 0 ? (
          <div className="bg-surface-container border border-outline rounded-xl p-10 text-center flex flex-col items-center gap-3">
            <p className="font-headline text-lg font-bold text-primary">
              No pieces found in this category yet
            </p>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-md">
              Explore our full 925 sterling silver collection or switch category tabs above.
            </p>
            {activeTab !== "all" && (
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className="px-4 py-2 bg-primary text-on-primary rounded text-xs font-semibold uppercase tracking-wider"
              >
                Show All Jewellery
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} showWishlist={false} />
            ))}
          </div>
        )}

        {/* View All Products CTA */}
        <div className="text-center mt-8">
          <Link
            href="/collections"
            prefetch={true}
            className="inline-flex items-center gap-2 bg-surface hover:bg-surface-container text-primary border-2 border-primary px-8 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <span>
              {products.length > 0
                ? `View All ${products.length} Designs`
                : "Explore All Collections"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* =========================================================================
          SECTION 10: THE SHRIVI SIGNATURE EXPERIENCE (EDITORIAL PROMISE)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="bg-surface-container-low rounded-2xl p-6 sm:p-10 border border-outline">
          <div className="text-center mb-8">
            <span className="font-label text-xs uppercase tracking-widest text-primary font-semibold">
              THE SHRIVI STANDARD
            </span>
            <h2 className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
              Crafted with Certified Purity
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-xl mx-auto">
              Every SHRIVI by Riddhi Jewellers creation is built around authentic 925 sterling silver, transparent craft specifications, and gift-ready presentation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="bg-surface rounded-xl p-5 border border-outline shadow-sm flex flex-col gap-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="font-body text-sm font-bold text-on-surface">
                Certified 925 Sterling Silver
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Each creation is crafted in genuine 925 sterling silver and accompanied by a physical Hallmark Certificate inside the box.
              </p>
            </div>

            <div className="bg-surface rounded-xl p-5 border border-outline shadow-sm flex flex-col gap-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Gift className="w-4 h-4" />
              </div>
              <h3 className="font-body text-sm font-bold text-on-surface">
                Signature Keepsake Presentation
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Packaged in our deep burgundy jewellery keepsake box with a protective soft pouch and anti-tarnish care guide.
              </p>
            </div>

            <div className="bg-surface rounded-xl p-5 border border-outline shadow-sm flex flex-col gap-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h3 className="font-body text-sm font-bold text-on-surface">
                Dedicated Concierge Care
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Personal sizing, gifting, and order tracking assistance via WhatsApp (+91 93153 69925) and email (care@shrivi.com).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 11: PURITY & TRUST PILLARS BAR
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-6 sm:p-8 bg-surface rounded-2xl border border-outline shadow-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                100% Certified 925 Silver
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Every piece stamped with official BIS Hallmark purity assurance.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Easy Returns &amp; Exchanges
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Unworn pieces in original packaging covered under our return policy.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Plating &amp; Care Support
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Anti-tarnish care guidance and protective storage included.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Insured Shipping &amp; COD
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Complimentary insured delivery with Cash on Delivery across serviceable pin codes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 12: CONCIERGE & SOCIAL COMMUNITY STRIP
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="bg-[#430F22] text-on-primary rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center gap-3 border border-[#C6A66B]/30 shadow-lg">
          <span className="font-label text-xs uppercase tracking-widest text-secondary font-semibold">
            STAY CONNECTED
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            Join the SHRIVI Circle
          </h2>
          <p className="text-xs sm:text-sm text-on-primary/85 max-w-lg">
            Save ₹200 on orders above ₹1,499 with code{" "}
            <strong className="text-secondary font-mono">SHRIVI200</strong>, or connect with our jewellery concierge for styling and launch updates.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <a
              href="https://wa.me/919315369925"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-secondary text-[#430F22] hover:bg-secondary/90 px-6 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>WhatsApp Concierge</span>
            </a>
            <Link
              href="/contact"
              className="border border-secondary/60 text-secondary hover:bg-secondary/10 px-6 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all"
            >
              Contact SHRIVI
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
