"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gift,
  Layers,
  MessageCircle,
  Sparkles,
  Tag,
} from "lucide-react";
import { BRAND_ASSETS, PRODUCTS, formatINR } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

const HERO_SLIDES = [
  {
    id: "men",
    eyebrow: "MEN'S FRAGRANCE COLLECTION",
    headline: "Bold Woods, Amber & Refined Spice",
    subtitle:
      "Explore sample compositions crafted for lasting presence from morning meetings to evening occasions.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop?audience=men",
    image: BRAND_ASSETS.heroDesktop,
  },
  {
    id: "women",
    eyebrow: "WOMEN'S FRAGRANCE COLLECTION",
    headline: "Luminous Florals & Sensual Musk",
    subtitle:
      "Delicate Damascus rose, night-blooming jasmine, and velvety iris balanced in modern silhouettes.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop?audience=women",
    image: BRAND_ASSETS.categoryWomen,
  },
  {
    id: "signature",
    eyebrow: "SIGNATURE FRAGRANCE COLLECTION",
    headline: "Scent That Defines Your Palette",
    subtitle:
      "Discover Santal Noir Absolu and our curated sample discovery sets in this interactive presentation.",
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    image: BRAND_ASSETS.heroDesktop,
  },
];

const CATEGORIES = [
  {
    title: "Perfumes for Men",
    subtitle: "Woody, Leather & Spice",
    href: "/shop?audience=men",
    image: BRAND_ASSETS.categoryMen,
  },
  {
    title: "Perfumes for Women",
    subtitle: "Floral & Amber Absolutes",
    href: "/shop?audience=women",
    image: BRAND_ASSETS.categoryWomen,
  },
  {
    title: "Unisex Fragrances",
    subtitle: "Versatile Modern Blends",
    href: "/shop?audience=unisex",
    image: BRAND_ASSETS.categoryUnisex,
  },
  {
    title: "Perfume Combos",
    subtitle: "Curated Duo & Discovery Sets",
    href: "/shop?category=combos",
    image: PRODUCTS.find((p) => p.id === "atelier-discovery-set")?.image ?? BRAND_ASSETS.heroMobile,
  },
];

const BRAND_COLLECTIONS = [
  {
    title: "Private Blend",
    desc: "Layered sandalwood, coffee, and tobacco compositions.",
    href: "/shop?category=private-blend",
    image: PRODUCTS[0].image,
  },
  {
    title: "Oud Series",
    desc: "Rich resinous oud paired with saffron and golden amber.",
    href: "/shop?category=oud-series",
    image: PRODUCTS[1].image,
  },
  {
    title: "Floral Absolutes",
    desc: "Damask rose, Indian jasmine, and Florentine iris.",
    href: "/shop?category=extrait",
    image: PRODUCTS.find((p) => p.id === "rose-imperiale")?.image ?? PRODUCTS[3].image,
  },
  {
    title: "Fresh & Citrus",
    desc: "Calabrian bergamot, iced verbena, and crisp sea salt.",
    href: "/shop?category=eau",
    image: PRODUCTS.find((p) => p.id === "cedrat-eclat")?.image ?? PRODUCTS[4].image,
  },
];

const PLACEHOLDER_REVIEWS = [
  {
    id: "placeholder-1",
    reviewer: "Placeholder Reviewer A",
    product: "Santal Noir Absolu (Sample)",
    quote:
      "Placeholder review layout text — demonstrates how verified customer feedback will appear once Perfume Palette launches its live store.",
  },
  {
    id: "placeholder-2",
    reviewer: "Placeholder Reviewer B",
    product: "Signature Duo Combo (Sample)",
    quote:
      "Sample review card content — actual customer testimonials and ratings will be populated from real post-launch orders.",
  },
  {
    id: "placeholder-3",
    reviewer: "Placeholder Reviewer C",
    product: "Rose Impériale (Sample)",
    quote:
      "Presentation placeholder — showcases clean editorial typography, product attribution, and balanced spacing on ivory cards.",
  },
];

export default function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const { addToCart, openWhatsappModal, setQuizOpen } = useStore();

  const currentSlide = HERO_SLIDES[slideIdx];
  const bestsellers = PRODUCTS.filter((p) => p.bestseller).slice(0, 4);
  const newArrivals = PRODUCTS.filter((p) => p.isNew).slice(0, 4);
  const discoverySet =
    PRODUCTS.find((p) => p.id === "atelier-discovery-set") ?? PRODUCTS[0];

  const prevSlide = () =>
    setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () =>
    setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <div className="flex flex-col w-full bg-[#FAF8F3] text-[#202020]">
      {/* B. HERO CAROUSEL */}
      <section className="relative w-full bg-[#EDE7DC] overflow-hidden border-b border-[#E2DCD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
          <div className="relative bg-white border border-[#E2DCD0] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[460px] lg:min-h-[520px]">
            {/* Left Copy */}
            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-14 flex flex-col justify-center space-y-5 z-10 bg-white">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <span className="inline-block text-[11px] uppercase tracking-[0.22em] text-[#B99A65] font-semibold">
                    {currentSlide.eyebrow}
                  </span>
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl text-[#202020] leading-[1.15]">
                    {currentSlide.headline}
                  </h1>
                  <p className="text-sm sm:text-base text-[#77736D] max-w-lg leading-relaxed">
                    {currentSlide.subtitle}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Link
                      href={currentSlide.ctaHref}
                      className="bg-[#202020] text-white px-7 py-3.5 text-xs uppercase font-semibold tracking-[0.16em] hover:bg-[#B99A65] transition-colors inline-flex items-center gap-2"
                    >
                      <span>{currentSlide.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setQuizOpen(true)}
                      className="border border-[#E2DCD0] text-[#202020] px-6 py-3.5 text-xs uppercase font-semibold tracking-[0.14em] hover:border-[#B99A65] transition-colors"
                    >
                      Scent Finder
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Carousel Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-[#EDE7DC]">
                <div className="flex items-center gap-2">
                  {HERO_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setSlideIdx(idx)}
                      className={`h-2 transition-all ${
                        slideIdx === idx ? "w-8 bg-[#202020]" : "w-2 bg-[#D6CFC2]"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous campaign"
                    onClick={prevSlide}
                    className="w-9 h-9 border border-[#E2DCD0] flex items-center justify-center text-[#202020] hover:border-[#B99A65] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next campaign"
                    onClick={nextSlide}
                    className="w-9 h-9 border border-[#E2DCD0] flex items-center justify-center text-[#202020] hover:border-[#B99A65] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Editorial Image */}
            <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-full bg-[#EDE7DC]">
              <img
                src={currentSlide.image}
                alt={currentSlide.headline}
                className="w-full h-full object-cover absolute inset-0"
              />
            </div>
          </div>
        </div>
      </section>

      {/* C. SHOP BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16 w-full">
        <div className="flex items-end justify-between mb-7">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Curated Edits
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-[#202020] hover:text-[#B99A65] font-medium"
          >
            View All →
          </Link>
        </div>

        {/* Horizontally scrollable on mobile, 4-col grid on md+ */}
        <div className="flex md:grid md:grid-cols-4 gap-3.5 sm:gap-6 overflow-x-auto pb-2 md:pb-0 no-scrollbar snap-x snap-mandatory">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.title}
              href={cat.href}
              className="group relative w-[176px] sm:w-[215px] md:w-auto aspect-[3/4] bg-white border border-[#E2DCD0] overflow-hidden flex-shrink-0 snap-start"
            >
              <img
                src={cat.image}
                alt={cat.title}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-5 text-white">
                <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#EDE7DC]">
                  {cat.subtitle}
                </p>
                <h3 className="font-editorial text-sm sm:text-lg mt-0.5 sm:mt-1 group-hover:text-[#EDE7DC] transition-colors">
                  {cat.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* D. BESTSELLERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Sample Showcase
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
              Bestsellers
            </h2>
          </div>
          <p className="text-xs text-[#77736D]">
            Sample prices &amp; demo reference MRPs for presentation only
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      </section>

      {/* E. BRAND COLLECTIONS */}
      <section className="w-full bg-white border-y border-[#E2DCD0] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Olfactory Families
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
              Explore Brand Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {BRAND_COLLECTIONS.map((col) => (
              <Link
                key={col.title}
                href={col.href}
                className="group bg-[#FAF8F3] border border-[#E2DCD0] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EDE7DC]">
                  <img
                    src={col.image}
                    alt={col.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-lg text-[#202020] group-hover:text-[#B99A65] transition-colors">
                      {col.title}
                    </h3>
                    <p className="text-xs text-[#77736D] mt-1.5 leading-relaxed">
                      {col.desc}
                    </p>
                  </div>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-[#202020] mt-4 inline-flex items-center gap-1 group-hover:text-[#B99A65]">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* F. NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Latest Sample Editions
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-[#202020] hover:text-[#B99A65] font-medium"
          >
            Shop All →
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      </section>

      {/* G. PROMOTIONAL EDITORIAL BANNER */}
      <section className="w-full bg-[#202020] text-white relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${BRAND_ASSETS.atelierBanner}')` }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24 relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs uppercase tracking-[0.22em] text-[#B99A65] font-semibold block">
              SIGNATURE CAMPAIGN
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl leading-tight">
              Crafted for Every Mood &amp; Season
            </h2>
            <p className="text-sm sm:text-base text-[#EDE7DC]/85 max-w-xl leading-relaxed">
              From crisp daytime citrus to deep evening sandalwood, discover how Perfume Palette frames each fragrance as an everyday personal signature.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/product/santal-noir-absolu"
                className="bg-[#B99A65] text-white px-7 py-3.5 text-xs uppercase font-semibold tracking-[0.16em] hover:bg-white hover:text-[#202020] transition-colors"
              >
                Explore Santal Noir Absolu
              </Link>
              <Link
                href="/shop"
                className="border border-white/50 text-white px-7 py-3.5 text-xs uppercase font-semibold tracking-[0.16em] hover:bg-white/10 transition-colors"
              >
                Browse Catalogue
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* H. WHY PERFUME PALETTE? */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 w-full">
        <div className="text-center mb-10">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
            Customer Experience
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
            Why Perfume Palette?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Layers,
              title: "Fragrances for Different Preferences",
              desc: "Woody, floral, fresh, and oriental profiles organized clearly for effortless browsing.",
            },
            {
              icon: Tag,
              title: "Affordable Fragrance Choices",
              desc: "Multiple bottle volumes and sample discovery sets designed for accessible gifting and daily wear.",
            },
            {
              icon: Compass,
              title: "Easy Online Discovery",
              desc: "Filter by scent family, price range, or use the interactive Scent Finder to narrow your options.",
            },
            {
              icon: MessageCircle,
              title: "Convenient Customer Enquiries",
              desc: "Direct enquiry pathways for personal recommendations, gifting, and retail assistance.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white border border-[#E2DCD0] p-6 flex flex-col items-start space-y-3"
              >
                <div className="w-10 h-10 bg-[#FAF8F3] border border-[#EDE7DC] flex items-center justify-center text-[#B99A65]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-editorial text-lg text-[#202020]">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#77736D] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* I. DISCOVERY SET */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 w-full">
        <div className="bg-[#EDE7DC] border border-[#E2DCD0] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-white">
            <img
              src={discoverySet.image}
              alt={discoverySet.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#B99A65] font-semibold">
              <Gift className="w-4 h-4" />
              <span>Discovery Set &amp; Combos (Sample)</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020]">
              {discoverySet.name}
            </h2>
            <p className="text-sm text-[#77736D] max-w-xl leading-relaxed">
              {discoverySet.description}
            </p>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="font-editorial text-2xl text-[#202020]">
                {formatINR(discoverySet.sizes[0].price)}
              </span>
              {discoverySet.sizes[0].compareAtPrice && (
                <span className="text-sm text-[#77736D] line-through">
                  {formatINR(discoverySet.sizes[0].compareAtPrice)}
                </span>
              )}
              <span className="text-[11px] text-[#77736D]">(Sample Combo Price)</span>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => addToCart(discoverySet.id, "50ml", 1)}
                className="bg-[#202020] text-white px-7 py-3.5 text-xs uppercase font-semibold tracking-[0.15em] hover:bg-[#B99A65] transition-colors"
              >
                Add Discovery Set to Cart
              </button>
              <Link
                href="/shop?category=combos"
                className="bg-white border border-[#E2DCD0] text-[#202020] px-7 py-3.5 text-xs uppercase font-semibold tracking-[0.15em] hover:border-[#B99A65] transition-colors"
              >
                View All Combos
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* J. BRAND STORY */}
      <section
        id="about"
        className="w-full bg-white border-y border-[#E2DCD0] py-14 md:py-16"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
            About Perfume Palette
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020]">
            A Modern Approach to Personal Fragrance
          </h2>
          <p className="text-sm sm:text-base text-[#77736D] leading-relaxed">
            Perfume Palette brings together expressive fragrance compositions in an approachable, thoughtfully curated online storefront. Whether exploring a signature bottle or sampling a discovery combo, the experience is designed to make choosing a scent clear, personal, and effortless.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => openWhatsappModal(null)}
              className="inline-flex items-center gap-2 border border-[#202020] text-[#202020] px-6 py-3 text-xs uppercase font-semibold tracking-wider hover:bg-[#202020] hover:text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Connect via WhatsApp (Demo)
            </button>
          </div>
        </div>
      </section>

      {/* K. REVIEWS (Clearly Marked Placeholder Content) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
              Layout Preview
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#202020] mt-1">
              Customer Reviews (Placeholder Layout)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EDE7DC] text-[11px] text-[#77736D] uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#B99A65]" />
            Sample Placeholder Text Only
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLACEHOLDER_REVIEWS.map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-[#E2DCD0] p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <span className="inline-block text-[10px] uppercase tracking-wider px-2.5 py-1 bg-[#FAF8F3] border border-[#EDE7DC] text-[#77736D]">
                  Placeholder Content
                </span>
                <p className="text-sm text-[#202020] leading-relaxed italic">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-[#EDE7DC]">
                <p className="font-editorial text-sm text-[#202020]">{rev.reviewer}</p>
                <p className="text-xs text-[#77736D] mt-0.5">{rev.product}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
