"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import {
  CATEGORY_STORIES,
  CUSTOMER_REVIEWS,
  PRICE_TIERS_GIVA,
  SHOP_BY_BOND_ARCHES,
  SHOP_BY_BOND_AVATARS,
  SHOP_BY_COLOUR,
  THE_WORLD_OF_SHRIVI,
} from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { STITCH_IMAGES } from "@/data/images";
import { ProductCard } from "@/components/products/ProductCard";
import { ShriviImage } from "@/components/ui/ShriviImage";
import { useStore } from "@/context/StoreContext";
import { MobileWeddingCampaign } from "./MobileWeddingCampaign";

const HERO_SLIDES = [
  {
    tag: "FESTIVE & WEDDING EDIT",
    headline: "Grand Festive Sale",
    offer: "FLAT 30% OFF",
    subtext: "On all 925 Sterling Silver Jewellery · Use code SHRIVI30",
    primaryCta: { label: "Shop Festive Edit", href: "/collections?occasion=Festive" },
    secondaryCta: { label: "Explore Bestsellers", href: "/collections?sort=bestsellers" },
    image: STITCH_IMAGES.bannerFestive,
    alt: "SHRIVI Festive Silver Jewellery Campaign",
  },
  {
    tag: "PURE 925 STERLING SILVER",
    headline: "Elegance That Speaks",
    offer: "STARTING AT ₹999",
    subtext: "Crafted with AAA+ brilliant-cut zircon and rhodium anti-tarnish polish.",
    primaryCta: { label: "Shop New Arrivals", href: "/collections?sort=newest" },
    secondaryCta: { label: "Under ₹1,999", href: "/collections?price=under-1999" },
    image: STITCH_IMAGES.bannerSilverShine,
    alt: "SHRIVI 925 Sterling Silver Masterpieces",
  },
  {
    tag: "CURATED KEEPSAKE BOXES",
    headline: "The Art of Gifting",
    offer: "FREE VELVET GIFT BOX",
    subtext: "Signature burgundy keepsake box with personal gift message on every order.",
    primaryCta: { label: "Explore Gifting", href: "/gifting" },
    secondaryCta: { label: "Gifts for Her", href: "/collections?occasion=Gifts+for+Her" },
    image: STITCH_IMAGES.bannerArtOfGifting,
    alt: "SHRIVI Luxury Gifting Keepsakes",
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
  const { showToast } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const activeSlide = HERO_SLIDES[heroIndex];

  // Filter products for "Explore Now" tabbed showcase
  const filteredProducts = PRODUCTS.filter((p) => {
    if (activeTab === "all") return true;
    if (activeTab === "bestsellers") return p.isBestseller;
    if (activeTab === "necklaces") return p.category === "necklaces";
    return p.category === activeTab;
  });

  const scrollCategories = (direction: "left" | "right") => {
    if (!categoryScrollRef.current) return;
    const offset = direction === "left" ? -280 : 280;
    categoryScrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const handleCopyCoupon = () => {
    navigator.clipboard.writeText("SHRIVI500");
    setCopiedCode(true);
    showToast("Coupon 'SHRIVI500' copied! Applied at checkout.");
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast("Subscribed! Enjoy 15% off your first order.");
    setNewsletterEmail("");
  };

  return (
    <div className="w-full flex flex-col gap-5 sm:gap-8 md:gap-14 pb-12 sm:pb-16">
      {/* =========================================================================
          SECTION 1: SQUIRCLE CATEGORY STORIES BAR (GIVA ICONIC HERO ENTRY)
      ========================================================================= */}
      <section className="bg-surface border-b border-outline/70 pt-2.5 pb-2.5 sm:pt-3 sm:pb-3 relative">
        <div className="shrivi-container relative">
          {/* Scroll Buttons for Desktop */}
          <button
            type="button"
            onClick={() => scrollCategories("left")}
            aria-label="Scroll categories left"
            className="hidden md:flex absolute -left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-surface shadow-md border border-outline items-center justify-center text-on-surface hover:text-primary transition-all hover:scale-110"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => scrollCategories("right")}
            aria-label="Scroll categories right"
            className="hidden md:flex absolute -right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-surface shadow-md border border-outline items-center justify-center text-on-surface hover:text-primary transition-all hover:scale-110"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Horizontal Scrolling Squircle Bar */}
          <div
            ref={categoryScrollRef}
            className="flex items-center gap-2.5 sm:gap-5 overflow-x-auto scrollbar-none py-1 scroll-smooth"
          >
            {CATEGORY_STORIES.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                prefetch={true}
                className="flex flex-col items-center gap-1 sm:gap-1.5 flex-shrink-0 group focus:outline-none"
              >
                {/* Squircle Card Container */}
                <div className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#430F22] to-[#240612] p-0.5 sm:p-1 shadow-xs border border-[#5C142E] group-hover:scale-105 group-hover:shadow-md transition-all duration-300 flex items-center justify-center overflow-hidden">
                  {cat.badge && (
                    <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 z-10 bg-amber-400 text-[#430F22] text-[8px] sm:text-[9px] font-extrabold px-1 py-0.2 rounded-full uppercase tracking-tighter shadow-xs">
                      {cat.badge}
                    </span>
                  )}
                  <ShriviImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-lg sm:rounded-xl group-hover:rotate-1 transition-transform duration-300"
                  />
                </div>
                <span className="text-[10px] sm:text-xs font-medium text-on-surface text-center whitespace-nowrap group-hover:text-primary transition-colors">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: CAMPAIGN HERO SLIDER (COMPACT ON MOBILE, LUXURY ON DESKTOP)
      ========================================================================= */}
      <section className="relative overflow-hidden bg-surface-container-low border-b border-outline">
        <AnimatePresence mode="wait">
          <motion.div
            key={heroIndex}
            initial={{ opacity: 0.8 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.8 }}
            transition={{ duration: 0.3 }}
            className="w-full"
          >
            {/* Mobile Hero: Integrated Compact Luxury Banner (Under 240px Height) */}
            <div className="lg:hidden relative w-full h-[220px] sm:h-[280px] overflow-hidden bg-[#240612]">
              <ShriviImage
                src={activeSlide.image}
                alt={activeSlide.alt}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent flex flex-col justify-center px-4 sm:px-6 py-3 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6A66B] mb-0.5">
                  {activeSlide.tag}
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight max-w-[220px] drop-shadow-xs">
                  {activeSlide.headline}
                </h1>
                <div className="my-1.5">
                  <span className="bg-[#C6A66B] text-[#430F22] text-[11px] sm:text-xs font-black px-2 py-0.5 rounded shadow-xs inline-block">
                    {activeSlide.offer}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-white/85 line-clamp-1 max-w-[240px] mb-2">
                  {activeSlide.subtext}
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href={activeSlide.primaryCta.href}
                    prefetch={true}
                    className="bg-[#C6A66B] hover:bg-[#C6A66B]/90 text-[#430F22] px-3.5 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider w-fit shadow-xs active:scale-95 transition-all"
                  >
                    Shop Now →
                  </Link>
                </div>
              </div>
            </div>

            {/* Desktop Hero: Expansive Split Layout */}
            <div className="hidden lg:grid grid-cols-12 min-h-[520px] lg:min-h-[560px] items-center">
              {/* Left Campaign Typography & Offer Block */}
              <div
                style={{ paddingInline: "clamp(24px, 4vw, 72px)" }}
                className="col-span-6 py-12 z-10 flex flex-col gap-4 justify-center"
              >
                <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full w-fit">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                    {activeSlide.tag}
                  </span>
                </div>

                <h1 className="font-display text-4xl lg:text-5xl xl:text-6xl text-primary font-bold tracking-tight leading-[1.1]">
                  {activeSlide.headline}
                </h1>

                <div className="flex items-center gap-3">
                  <span className="font-display text-3xl lg:text-4xl font-extrabold text-amber-700 bg-amber-50 px-3 py-1 rounded-md border border-amber-300/60 shadow-sm">
                    {activeSlide.offer}
                  </span>
                </div>

                <p className="text-sm md:text-base text-on-surface-variant max-w-lg leading-relaxed">
                  {activeSlide.subtext}
                </p>

                <div className="flex items-center gap-3 pt-2">
                  <Link
                    href={activeSlide.primaryCta.href}
                    prefetch={true}
                    className="bg-primary text-on-primary hover:bg-primary-hover px-7 py-3 rounded-md text-sm font-semibold uppercase tracking-wider transition-all duration-200 shadow-md active:scale-[0.98]"
                  >
                    {activeSlide.primaryCta.label}
                  </Link>
                  <Link
                    href={activeSlide.secondaryCta.href}
                    prefetch={true}
                    className="bg-surface hover:bg-surface-container text-primary border border-primary px-6 py-3 rounded-md text-sm font-semibold uppercase tracking-wider transition-all duration-200 shadow-sm"
                  >
                    {activeSlide.secondaryCta.label}
                  </Link>
                </div>
              </div>

              {/* Right Hero Image */}
              <div className="col-span-6 h-full min-h-[560px] relative overflow-hidden">
                <ShriviImage
                  src={activeSlide.image}
                  alt={activeSlide.alt}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Hero Slider Dots & Controls (Compact on Mobile) */}
        <div className="shrivi-container py-1.5 sm:py-2.5 bg-surface/90 border-t border-outline flex items-center justify-between">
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

          <div className="flex items-center gap-1 sm:gap-2">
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
          SECTION 3: INTERACTIVE INSTANT COUPON STRIP (COMPACT SLIM BAR)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="bg-gradient-to-r from-[#430F22] via-[#5C142E] to-[#430F22] text-on-primary rounded-xl p-2.5 sm:p-4 lg:p-5 shadow-xs sm:shadow-lg flex items-center justify-between gap-2.5 sm:gap-4 border border-[#C6A66B]/30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-secondary/20 border border-secondary flex items-center justify-center shrink-0">
              <Gift className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-secondary" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-xs sm:text-base lg:text-lg font-bold tracking-wide text-secondary truncate">
                GET FLAT ₹500 OFF ON FIRST ORDER
              </p>
              <p className="text-[10px] sm:text-xs text-on-primary/80 truncate">
                Orders above ₹2,999 · Code: <strong className="text-white font-mono">SHRIVI500</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block bg-surface text-[#430F22] px-3 py-1.5 rounded font-mono font-bold text-xs border border-dashed border-secondary">
              SHRIVI500
            </div>
            <button
              type="button"
              onClick={handleCopyCoupon}
              className="bg-secondary hover:bg-secondary/90 text-[#430F22] px-2.5 sm:px-4 py-1.5 sm:py-2 rounded text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all shadow-xs active:scale-95 whitespace-nowrap"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: GIFTING MADE EASY / SHOP BY PRICE TILES (3 SIDE-BY-SIDE)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="text-center mb-3 sm:mb-6">
          <span className="font-label text-[10px] sm:text-xs uppercase tracking-widest text-primary font-semibold">
            BUDGET &amp; OCCASIONS
          </span>
          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl text-on-surface font-bold mt-0.5">
            Gifting Made Easy
          </h2>
          <p className="text-[11px] sm:text-sm text-on-surface-variant mt-0.5 hidden sm:block">
            Handcrafted 925 sterling silver gifts curated for every celebration.
          </p>
        </div>

        {/* 3 Side-by-Side Cards on Both Mobile & Desktop (Exact GIVA Merchandising) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:gap-6">
          {PRICE_TIERS_GIVA.map((tier) => (
            <Link
              key={tier.id}
              href={tier.href}
              prefetch={true}
              className={`rounded-lg sm:rounded-xl p-2 sm:p-5 lg:p-7 bg-gradient-to-br ${tier.bgClass} border ${tier.borderClass} shadow-xs hover:shadow-md transition-all duration-300 group flex flex-col justify-between min-h-[72px] sm:min-h-[120px] lg:min-h-[150px] relative overflow-hidden`}
            >
              <div>
                <span className="text-[8px] sm:text-[11px] font-label uppercase tracking-wider opacity-80 block truncate">
                  {tier.tagline}
                </span>
                <h3 className="font-display text-[11px] sm:text-xl lg:text-3xl font-extrabold mt-0.5 tracking-tight leading-tight">
                  {tier.label}
                </h3>
              </div>

              <div className="hidden sm:flex items-center justify-between pt-2 mt-2 border-t border-current/15">
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
                  Explore Gifts
                </span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================================
          SECTION 5: SHOP BY BOND (DUAL ARCH CARDS + PERSONA AVATARS)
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

        {/* Dual Arched Cards: 2 Columns Side-by-Side on Mobile (Gifts for Him & Her) */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:gap-6 mb-4 sm:mb-8">
          {SHOP_BY_BOND_ARCHES.map((arch) => (
            <Link
              key={arch.id}
              href={arch.href}
              prefetch={true}
              className="group bg-surface border border-outline rounded-xl sm:rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col"
            >
              {/* Arched Top Image */}
              <div className="relative aspect-[4/5] sm:aspect-[16/10] overflow-hidden bg-surface-container-low">
                <ShriviImage
                  src={arch.image}
                  alt={arch.title}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-2 sm:p-4">
                  <div className="text-white">
                    <h3 className="font-display text-xs sm:text-xl lg:text-2xl font-bold leading-tight">
                      {arch.title}
                    </h3>
                    <p className="text-[9px] sm:text-xs text-white/90 line-clamp-1 mt-0.5">
                      {arch.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-1.5 sm:p-3.5 bg-surface flex items-center justify-between">
                <span className="text-[9px] sm:text-xs font-semibold text-primary uppercase tracking-wider truncate">
                  {arch.cta}
                </span>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-primary group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
            </Link>
          ))}
        </div>

        {/* Persona Circular Avatars (Compact & Clean on Mobile) */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-4">
          {SHOP_BY_BOND_AVATARS.map((avatar) => (
            <Link
              key={avatar.name}
              href={avatar.href}
              prefetch={true}
              className="flex flex-col items-center gap-1 sm:gap-2 group focus:outline-none"
            >
              <div className="w-13 h-13 sm:w-18 sm:h-18 lg:w-20 lg:h-20 rounded-full p-0.5 bg-surface border-2 border-outline group-hover:border-primary shadow-xs transition-all duration-300 overflow-hidden">
                <ShriviImage
                  src={avatar.image}
                  alt={avatar.name}
                  className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <span className="text-[10px] sm:text-xs font-medium text-on-surface text-center group-hover:text-primary transition-colors">
                {avatar.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* =========================================================================
          SECTION 6: PROMOTIONAL EDITORIAL CAMPAIGN BANNER
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="relative rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-r from-[#430F22] to-[#2B0815] text-white p-4 sm:p-8 lg:p-14 border border-[#C6A66B]/30 shadow-md grid grid-cols-1 lg:grid-cols-12 items-center gap-4 sm:gap-6">
          <div className="lg:col-span-7 flex flex-col gap-2 sm:gap-3">
            <span className="text-secondary font-label text-[10px] sm:text-xs uppercase tracking-widest font-semibold">
              SIGNATURE EDITORIAL COLLECTION
            </span>
            <h2 className="font-display text-xl sm:text-3xl lg:text-5xl font-bold leading-tight">
              Crafted to Shine Your Way
            </h2>
            <p className="text-[11px] sm:text-sm text-white/80 max-w-xl leading-relaxed">
              Every curve, stone setting, and link in a SHRIVI creation is fashioned from genuine, hallmarked 925 sterling silver, dipped in protective rhodium for enduring brilliance.
            </p>
            <div className="flex items-center gap-2.5 sm:gap-4 pt-1 sm:pt-2">
              <Link
                href="/collections"
                prefetch={true}
                className="bg-secondary text-[#430F22] hover:bg-secondary/90 px-4 sm:px-6 py-2 sm:py-2.5 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all shadow-xs"
              >
                Shop Collections
              </Link>
              <Link
                href="/about"
                prefetch={true}
                className="border border-white/40 text-white hover:bg-white/10 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-md text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-all"
              >
                Our Purity
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 aspect-[2/1] sm:aspect-[16/10] rounded-lg sm:rounded-xl overflow-hidden border border-white/20 shadow-sm">
            <ShriviImage
              src={STITCH_IMAGES.bannerArtOfGifting}
              alt="SHRIVI Jewellery Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 7: THE WORLD OF SHRIVI (2x4 LUXURY MOODBOARD GRID)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="text-center mb-6">
          <span className="font-label text-xs uppercase tracking-widest text-primary font-semibold">
            CURATED MOODBOARDS
          </span>
          <h2 className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
            The World of SHRIVI
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Distinct design narratives conceived for every dimension of modern life.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {THE_WORLD_OF_SHRIVI.map((tile) => (
            <Link
              key={tile.title}
              href={tile.href}
              prefetch={true}
              className="group bg-surface-container rounded-xl overflow-hidden border border-outline hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col"
            >
              <div className="relative aspect-square overflow-hidden bg-surface-container-low">
                <ShriviImage
                  src={tile.image}
                  alt={tile.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-3 sm:p-4">
                  <div className="text-white">
                    <h3 className="font-display text-sm sm:text-base font-bold leading-tight">
                      {tile.title}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-white/80 line-clamp-1 mt-0.5">
                      {tile.subtitle}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {SHOP_BY_COLOUR.map((tone) => (
            <Link
              key={tone.label}
              href={tone.href}
              prefetch={true}
              className="bg-surface rounded-xl p-4 border border-outline hover:border-primary shadow-sm hover:shadow-md transition-all group flex items-center gap-3"
            >
              <div
                className="w-10 h-10 rounded-full border border-black/10 shadow-inner flex-shrink-0"
                style={{ backgroundColor: tone.colorHex }}
              />
              <div>
                <h3 className="text-xs sm:text-sm font-semibold text-on-surface group-hover:text-primary transition-colors leading-tight">
                  {tone.label}
                </h3>
                <span className="text-[11px] text-on-surface-variant block mt-0.5">
                  {tone.subtitle}
                </span>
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
            Discover our complete 925 sterling silver lineup with real-time offers and coupon discounts.
          </p>
        </div>

        {/* Category Tabs Filter */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-2 mb-6">
          {EXPLORE_TABS.map((tab) => (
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* View All Products CTA */}
        <div className="text-center mt-8">
          <Link
            href="/collections"
            prefetch={true}
            className="inline-flex items-center gap-2 bg-surface hover:bg-surface-container text-primary border-2 border-primary px-8 py-3 rounded-md text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
          >
            <span>View All 150+ Designs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* =========================================================================
          SECTION 10: CUSTOMER TESTIMONIALS & REVIEWS (SOCIAL PROOF)
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="bg-surface-container-low rounded-2xl p-6 sm:p-10 border border-outline">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-1 text-amber-500 mb-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl text-on-surface font-bold">
              Loved by 1,00,000+ Patrons
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
              Read real verified experiences from jewellery lovers across India.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {CUSTOMER_REVIEWS.map((rev) => (
              <div
                key={rev.id}
                className="bg-surface rounded-xl p-5 border border-outline shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-2">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <h3 className="font-body text-sm font-bold text-on-surface mb-1">
                    &ldquo;{rev.title}&rdquo;
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {rev.text}
                  </p>
                </div>

                <div className="pt-4 mt-3 border-t border-outline flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-primary">{rev.name}</p>
                    <p className="text-[11px] text-on-surface-variant">{rev.city}</p>
                  </div>
                  <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    ✓ Verified Buyer
                  </span>
                </div>
              </div>
            ))}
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
                Easy 30-Day Returns
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Hassle-free doorstep pickup and instant refund or exchange.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                6 Months Plating Warranty
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Complimentary re-polishing and anti-tarnish protective care.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Free Express Delivery
              </h3>
              <p className="text-[11px] text-on-surface-variant mt-0.5">
                Insured courier shipping with Cash on Delivery across 25,000+ pincodes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 12: NEWSLETTER SUBSCRIPTION STRIP
      ========================================================================= */}
      <section className="shrivi-container">
        <div className="bg-[#430F22] text-on-primary rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center gap-3 border border-[#C6A66B]/30 shadow-lg">
          <span className="font-label text-xs uppercase tracking-widest text-secondary font-semibold">
            STAY CONNECTED
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            Join the SHRIVI Circle
          </h2>
          <p className="text-xs sm:text-sm text-on-primary/80 max-w-md">
            Be the first to preview festive releases, secret flash sales, and complimentary jewellery styling guides.
          </p>

          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2 w-full max-w-md mt-2">
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-2.5 rounded-md text-xs sm:text-sm bg-white text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary"
              required
            />
            <button
              type="submit"
              className="bg-secondary text-[#430F22] hover:bg-secondary/90 px-6 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
