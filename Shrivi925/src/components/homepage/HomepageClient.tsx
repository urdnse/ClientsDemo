"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gem,
  Gift,
  Globe,
  Lock,
} from "lucide-react";
import {
  CATEGORIES,
  CURATED_COLLECTIONS,
  PRICE_TIERS,
  SHOP_BY_COLOUR,
  SHOP_BY_OCCASION,
} from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { STITCH_IMAGES } from "@/data/images";
import { ProductCard } from "@/components/products/ProductCard";
import { ShriviImage } from "@/components/ui/ShriviImage";
import { useStore } from "@/context/StoreContext";

const HERO_SLIDES = [
  {
    eyebrow: "925 Sterling Silver Jewellery",
    title: "Elegance That Speaks Without Words.",
    description:
      "Discover timeless 925 sterling silver jewellery, thoughtfully designed for every moment.",
    primaryCta: { label: "Explore Collection", href: "/collections" },
    secondaryCta: { label: "Shop Bestsellers", href: "/collections?sort=bestsellers" },
    image: STITCH_IMAGES.heroPortrait,
    alt: "Woman wearing SHRIVI 925 sterling silver jewellery",
  },
  {
    eyebrow: "The Art of Gifting",
    title: "Make Every Moment Memorable.",
    description:
      "Thoughtful 925 silver keepsakes presented in SHRIVI's signature burgundy gift box.",
    primaryCta: { label: "Explore Gifting", href: "/gifting" },
    secondaryCta: { label: "Under ₹1,999", href: "/collections?price=under-1999" },
    image: STITCH_IMAGES.giftingBox,
    alt: "SHRIVI signature jewellery gift box",
  },
  {
    eyebrow: "Signature Statement Edit",
    title: "Sculpted Silver for Every Occasion.",
    description:
      "From featherlight office staples to luminous evening drops, crafted to shine your way.",
    primaryCta: { label: "Shop Statement", href: "/collections?collection=statement-silver" },
    secondaryCta: { label: "New Arrivals", href: "/collections?sort=newest" },
    image: STITCH_IMAGES.statementSilver,
    alt: "SHRIVI statement 925 sterling silver set",
  },
];

const INSTAGRAM_POSTS = [
  { src: STITCH_IMAGES.everydayElegance, alt: "SHRIVI layered silver necklaces" },
  { src: STITCH_IMAGES.silverBracelet, alt: "SHRIVI sterling silver bracelet" },
  { src: STITCH_IMAGES.statementSilver, alt: "SHRIVI silver drop earrings" },
  { src: STITCH_IMAGES.giftingBox, alt: "SHRIVI signature gift box" },
];

export function HomepageClient() {
  const { showToast } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  const activeSlide = HERO_SLIDES[heroIndex];
  const featuredProducts = PRODUCTS.slice(0, 5);
  const newArrivals = PRODUCTS.slice(5, 10);

  const scrollCollections = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    const offset = dir === "left" ? -380 : 380;
    carouselRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail("");
    showToast("Subscribed to SHRIVI updates (Preview)");
  };

  return (
    <>
      {/* 1. Main Campaign Hero (Full-Width Edge-to-Edge Carousel) */}
      <section className="relative bg-surface-container-low overflow-hidden border-b border-outline">
        <AnimatePresence mode="wait">
          <motion.div
            key={heroIndex}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 0.35 }}
            className="w-full grid grid-cols-1 lg:grid-cols-12 items-center lg:min-h-[600px] xl:min-h-[660px]"
          >
            <div
              style={{ paddingInline: "clamp(16px, 3.5vw, 64px)" }}
              className="order-2 lg:order-1 lg:col-span-5 py-lg md:py-2xl lg:py-3xl z-10 flex flex-col gap-sm md:gap-lg"
            >
              <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest">
                {activeSlide.eyebrow}
              </span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
                {activeSlide.title}
              </h1>
              <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose text-pretty">
                {activeSlide.description}
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-sm md:gap-md pt-xs md:pt-sm">
                <Link
                  href={activeSlide.primaryCta.href}
                  className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover px-lg md:px-xl py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
                >
                  <span className="font-label text-label-lg">
                    {activeSlide.primaryCta.label}
                  </span>
                </Link>
                <Link
                  href={activeSlide.secondaryCta.href}
                  className="inline-flex items-center justify-center bg-transparent text-primary border border-primary hover:bg-primary hover:text-on-primary px-lg md:px-xl py-sm md:py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
                >
                  <span className="font-label text-label-md md:text-label-lg">
                    {activeSlide.secondaryCta.label}
                  </span>
                </Link>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[600px] xl:min-h-[660px] relative overflow-hidden">
              <ShriviImage
                src={activeSlide.image}
                alt={activeSlide.alt}
                className="w-full h-full object-cover object-center"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Hero Controls */}
        <div className="shrivi-container py-sm bg-surface/90 border-t border-outline flex items-center justify-between">
          <div className="flex items-center gap-xs">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setHeroIndex(idx)}
                aria-label={`View campaign slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === heroIndex ? "w-8 bg-primary" : "w-2 bg-outline-strong/40"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-xs">
            <button
              type="button"
              onClick={() =>
                setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              aria-label="Previous slide"
              className="p-xs border border-outline rounded-sm hover:border-primary text-on-surface"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
              aria-label="Next slide"
              className="p-xs border border-outline rounded-sm hover:border-primary text-on-surface"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category (Image-Led Full-Width Grid + Mobile Swipe) */}
      <section id="categories" className="shrivi-container py-xl md:py-2xl">
        <div className="flex items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Curated Essentials
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/collections"
            className="font-label text-label-sm md:text-label-md uppercase text-primary hover:text-primary-hover border-b border-primary pb-xs whitespace-nowrap"
          >
            View All Categories
          </Link>
        </div>

        <div className="flex md:grid md:grid-cols-4 lg:grid-cols-7 gap-md overflow-x-auto pb-sm md:pb-0">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/collections?category=${cat.slug}`}
              className="group min-w-[140px] md:min-w-0 bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden transition-colors shrink-0"
            >
              <div className="aspect-square bg-surface-container-low overflow-hidden">
                <ShriviImage
                  src={cat.image}
                  alt={cat.alt}
                  className="w-full h-full object-cover transition-transform duration-image-zoom group-hover:scale-105"
                />
              </div>
              <div className="p-sm text-center">
                <h3 className="font-headline text-title-md md:text-title-lg text-on-surface group-hover:text-primary transition-colors">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Promotional Campaign Banner (Wide Editorial) */}
      <section className="bg-surface-container-low border-y border-outline">
        <div className="shrivi-container py-xl md:py-2xl grid grid-cols-1 lg:grid-cols-12 gap-lg items-center">
          <div className="lg:col-span-7 aspect-[16/9] lg:aspect-[21/9] overflow-hidden rounded-sm border border-outline">
            <ShriviImage
              src={STITCH_IMAGES.editorialCraft}
              alt="SHRIVI 925 sterling silver collection showcase"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 flex flex-col gap-md">
            <span className="font-label text-label-md uppercase text-primary tracking-widest">
              SHRIVI Signature Craft
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              Fine 925 Sterling Silver, Styled for Modern India.
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Thoughtfully proportioned rings, earrings, chains, and bracelets
              designed to move effortlessly from morning meetings to evening
              celebrations.
            </p>
            <div>
              <Link
                href="/collections"
                className="inline-flex items-center gap-xs bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest transition-colors"
              >
                Explore All Silver <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Shop by Price / Gifting */}
      <section className="shrivi-container py-xl md:py-2xl">
        <div className="flex items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Gifting Made Effortless
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Shop by Price &amp; Gifting
            </h2>
          </div>
          <Link
            href="/gifting"
            className="font-label text-label-sm md:text-label-md uppercase text-primary border-b border-primary pb-xs whitespace-nowrap"
          >
            Gifting Guide
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg">
          {PRICE_TIERS.map((tier) => (
            <Link
              key={tier.id}
              href={tier.href}
              className={`group border rounded-sm p-lg md:p-xl flex flex-col justify-between gap-md transition-colors hover:border-primary ${tier.accent}`}
            >
              <div>
                <span className="font-label text-label-sm uppercase tracking-widest opacity-80 block mb-xs">
                  925 Silver Edit
                </span>
                <h3 className="font-headline text-headline-sm md:text-headline-md">
                  {tier.label}
                </h3>
                <p className="font-body text-body-sm opacity-80 mt-xs">
                  {tier.sublabel}
                </p>
              </div>
              <span className="font-label text-label-sm uppercase tracking-wider inline-flex items-center gap-xs">
                Shop Now <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Curated Collections Carousel */}
      <section className="bg-surface-container-low border-y border-outline py-xl md:py-2xl">
        <div className="shrivi-container">
          <div className="flex items-end justify-between mb-lg gap-md">
            <div>
              <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
                Curated Edits
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Collections for Every Style
              </h2>
            </div>
            <div className="hidden md:flex items-center gap-xs">
              <button
                type="button"
                onClick={() => scrollCollections("left")}
                aria-label="Scroll collections left"
                className="p-sm bg-surface-container border border-outline hover:border-primary rounded-sm"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCollections("right")}
                aria-label="Scroll collections right"
                className="p-sm bg-surface-container border border-outline hover:border-primary rounded-sm"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="flex gap-md md:gap-lg overflow-x-auto pb-sm scroll-smooth"
          >
            {CURATED_COLLECTIONS.map((col) => (
              <Link
                key={col.title}
                href={col.href}
                className="group min-w-[230px] md:min-w-[280px] lg:min-w-[300px] bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden flex flex-col justify-between shrink-0 transition-colors"
              >
                <div>
                  <div className="aspect-[3/4] bg-surface-container-low overflow-hidden">
                    <ShriviImage
                      src={col.image}
                      alt={col.title}
                      className="w-full h-full object-cover transition-transform duration-image-zoom group-hover:scale-105"
                    />
                  </div>
                  <div className="p-md">
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {col.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant mt-xs">
                      {col.subtitle}
                    </p>
                  </div>
                </div>
                <div className="px-md pb-md">
                  <span className="font-label text-label-sm uppercase text-primary inline-flex items-center gap-xs">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Featured Products — Bestsellers (4-5 cols desktop, 2 cols mobile) */}
      <section id="bestsellers" className="shrivi-container py-xl md:py-2xl">
        <div className="flex items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Most Loved
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Bestsellers
            </h2>
          </div>
          <Link
            href="/collections?sort=bestsellers"
            className="font-label text-label-sm md:text-label-md uppercase text-primary border-b border-primary pb-xs whitespace-nowrap"
          >
            Shop All Bestsellers
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-md md:gap-lg items-stretch">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Shop by Colour & Finish */}
      <section className="bg-surface-container-low border-y border-outline py-xl md:py-2xl">
        <div className="shrivi-container">
          <div className="text-center max-w-xl mx-auto mb-lg md:mb-xl">
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Finishes &amp; Tones
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Shop by Colour
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-md">
            {SHOP_BY_COLOUR.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="group bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden text-center transition-colors"
              >
                <div className="aspect-square overflow-hidden bg-surface-container-low">
                  <ShriviImage
                    src={item.image}
                    alt={`${item.label} jewellery`}
                    className="w-full h-full object-cover transition-transform duration-image-zoom group-hover:scale-105"
                  />
                </div>
                <div className="p-sm">
                  <span className="font-title text-body-md text-on-surface group-hover:text-primary">
                    {item.label}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Brand Editorial Story Banner (Deep Burgundy Accent) */}
      <section className="relative bg-deep-burgundy text-on-primary overflow-hidden">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-center">
          <div
            style={{ paddingInline: "clamp(16px, 3.5vw, 64px)" }}
            className="lg:col-span-6 py-2xl md:py-3xl flex flex-col gap-md md:gap-lg"
          >
            <span className="font-label text-label-sm md:text-label-md uppercase text-secondary tracking-widest">
              SHRIVI by Riddhi Jewellers
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-primary text-balance">
              Made to Shine. Designed to Last.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-primary/85 max-w-prose text-pretty">
              Celebrate your individuality with 925 sterling silver jewellery that
              becomes part of your story—crafted with care and delivered in our
              signature keepsake packaging.
            </p>
            <div className="pt-sm">
              <Link
                href="/about"
                className="inline-flex items-center justify-center bg-surface text-primary hover:bg-surface-container-low px-xl py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">Discover Our Story</span>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 h-[320px] md:h-[480px]">
            <ShriviImage
              src={STITCH_IMAGES.heroPortrait}
              alt="SHRIVI 925 sterling silver craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 9. Shop by Occasion */}
      <section className="shrivi-container py-xl md:py-2xl">
        <div className="flex items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Every Milestone
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Shop by Occasion
            </h2>
          </div>
          <Link
            href="/collections"
            className="font-label text-label-sm md:text-label-md uppercase text-primary border-b border-primary pb-xs whitespace-nowrap"
          >
            Explore All
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-md">
          {SHOP_BY_OCCASION.map((occ) => (
            <Link
              key={occ.label}
              href={occ.href}
              className="group relative aspect-[3/4] rounded-sm overflow-hidden border border-outline bg-surface-container-low"
            >
              <ShriviImage
                src={occ.image}
                alt={occ.label}
                className="w-full h-full object-cover transition-transform duration-image-zoom group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent flex flex-col justify-end p-md">
                <h3 className="font-headline text-headline-sm text-on-primary">
                  {occ.label}
                </h3>
                <p className="font-body text-label-sm text-on-primary/80">
                  {occ.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. More Editorial Campaigns — Dual Gifting Banners */}
      <section className="bg-surface-container-low border-y border-outline py-xl md:py-2xl">
        <div className="shrivi-container grid grid-cols-1 md:grid-cols-2 gap-lg">
          <Link
            href="/collections?occasion=Gifts+for+Her"
            className="group grid grid-cols-12 bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden transition-colors"
          >
            <div className="col-span-6 p-lg md:p-xl flex flex-col justify-center gap-sm">
              <span className="font-label text-label-sm uppercase text-primary tracking-widest">
                Curated for Her
              </span>
              <h3 className="font-headline text-headline-sm md:text-headline-md text-on-surface">
                Gifts for Her
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Floral studs, heart pendants &amp; refined bracelets.
              </p>
              <span className="font-label text-label-sm uppercase text-primary inline-flex items-center gap-xs pt-xs">
                Shop Her Edit <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="col-span-6 aspect-square overflow-hidden">
              <ShriviImage
                src={STITCH_IMAGES.heartPendant}
                alt="Gifts for Her"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-zoom"
              />
            </div>
          </Link>

          <Link
            href="/collections?category=men"
            className="group grid grid-cols-12 bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden transition-colors"
          >
            <div className="col-span-6 p-lg md:p-xl flex flex-col justify-center gap-sm">
              <span className="font-label text-label-sm uppercase text-primary tracking-widest">
                Curated for Him
              </span>
              <h3 className="font-headline text-headline-sm md:text-headline-md text-on-surface">
                Gifts for Him
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Architectural 925 silver bands &amp; wristwear.
              </p>
              <span className="font-label text-label-sm uppercase text-primary inline-flex items-center gap-xs pt-xs">
                Shop His Edit <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="col-span-6 aspect-square overflow-hidden">
              <ShriviImage
                src={STITCH_IMAGES.mensJewellery}
                alt="Gifts for Him"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-zoom"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* 11. New Arrivals Discovery Grid */}
      <section className="shrivi-container py-xl md:py-2xl">
        <div className="flex items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Fresh in 925 Silver
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/collections?sort=newest"
            className="font-label text-label-sm md:text-label-md uppercase text-primary border-b border-primary pb-xs whitespace-nowrap"
          >
            View All New
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-md md:gap-lg items-stretch">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 12. Brand Promise Strip */}
      <section className="bg-surface-container-low border-y border-outline py-xl md:py-2xl">
        <div className="shrivi-container grid grid-cols-2 lg:grid-cols-4 gap-lg md:gap-xl">
          <div className="flex flex-col items-center text-center gap-sm">
            <Gem className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              925 Sterling Silver
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Crafted in genuine 925 sterling silver
            </p>
          </div>
          <div className="flex flex-col items-center text-center gap-sm">
            <Gift className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              Signature Gift Box
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Complimentary burgundy keepsake box
            </p>
          </div>
          <div className="flex flex-col items-center text-center gap-sm">
            <Lock className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              COD &amp; Secure Shopping
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Cash on Delivery &amp; secure online checkout
            </p>
          </div>
          <div className="flex flex-col items-center text-center gap-sm">
            <Globe className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              Worldwide Delivery
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Thoughtfully packaged and shipped globally
            </p>
          </div>
        </div>
      </section>

      {/* 13. Instagram Showcase */}
      <section className="shrivi-container py-xl md:py-2xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-lg gap-md">
          <div>
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              @shrivi.jeweller
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              FOLLOW THE SHINE
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-xs">
              Discover how our community styles SHRIVI 925 silver every day.
            </p>
          </div>
          <Link
            href="/collections"
            className="font-label text-label-sm md:text-label-md uppercase text-primary hover:text-primary-hover border-b border-primary pb-xs self-start sm:self-auto"
          >
            Follow on Instagram
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
          {INSTAGRAM_POSTS.map((post) => (
            <div
              key={post.alt}
              className="aspect-square overflow-hidden rounded-sm border border-outline bg-surface-container"
            >
              <ShriviImage
                src={post.src}
                alt={post.alt}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-image-zoom"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 14. Newsletter */}
      <section className="bg-surface-container-low border-t border-outline py-xl md:py-2xl">
        <div className="max-w-2xl mx-auto px-md md:px-2xl text-center flex flex-col gap-md">
          <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest">
            Stay Connected
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            A Little More Shine in Your Inbox.
          </h2>
          <form
            onSubmit={handleNewsletter}
            className="flex flex-col sm:flex-row items-stretch gap-sm mt-sm max-w-xl mx-auto w-full"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address"
              className="flex-1 bg-surface-container border border-outline rounded-sm px-md py-md text-body-md text-on-surface placeholder:text-muted-grey focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
            <button
              type="submit"
              className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors duration-state-change"
            >
              {subscribed ? "Subscribed" : "Subscribe"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
