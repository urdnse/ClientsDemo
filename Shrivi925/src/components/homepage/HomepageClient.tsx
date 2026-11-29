"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Award, Gem, Globe, Lock } from "lucide-react";
import { CATEGORIES, FEATURED_COLLECTIONS } from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { STITCH_IMAGES } from "@/data/images";
import { ProductCard } from "@/components/products/ProductCard";
import { ShriviImage } from "@/components/ui/ShriviImage";
import { useStore } from "@/context/StoreContext";

const INSTAGRAM_POSTS = [
  {
    src: STITCH_IMAGES.everydayElegance,
    alt: "SHRIVI layered silver necklaces",
  },
  {
    src: STITCH_IMAGES.silverBracelet,
    alt: "SHRIVI sterling silver bracelet",
  },
  {
    src: STITCH_IMAGES.statementSilver,
    alt: "SHRIVI silver hoop earrings",
  },
  {
    src: STITCH_IMAGES.giftingBox,
    alt: "SHRIVI signature burgundy gift box",
  },
];

export function HomepageClient() {
  const { showToast } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const row1Categories = CATEGORIES.filter((c) => c.row === 1);
  const row2Categories = CATEGORIES.filter((c) => c.row === 2);
  const bestsellers = PRODUCTS.filter((p) => p.isBestseller).slice(0, 4);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail("");
    showToast("Subscribed to SHRIVI updates (Preview)");
  };

  return (
    <>
      {/* Section 1: Hero Experience (Full-Width Desktop) */}
      <section className="relative bg-surface-container-low overflow-hidden border-b border-outline">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-center lg:min-h-[620px] xl:min-h-[680px]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ paddingInline: "clamp(16px, 3.5vw, 64px)" }}
            className="order-2 lg:order-1 lg:col-span-5 py-lg md:py-2xl lg:py-3xl z-10 flex flex-col gap-sm md:gap-lg"
          >
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest">
              925 Sterling Silver Jewellery
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
              Elegance That Speaks Without Words.
            </h1>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Discover timeless 925 sterling silver jewellery, thoughtfully designed
              for every moment.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-sm md:gap-md pt-xs md:pt-sm">
              <Link
                href="/collections"
                className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover px-lg md:px-xl py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">Explore Collection</span>
              </Link>
              <Link
                href="/collections?sort=bestsellers"
                className="inline-flex items-center justify-center bg-transparent text-primary border border-primary hover:bg-primary hover:text-on-primary px-lg md:px-xl py-sm md:py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
              >
                <span className="font-label text-label-md md:text-label-lg">
                  Shop Bestsellers
                </span>
              </Link>
            </div>
          </motion.div>

          <div className="order-1 lg:order-2 lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[620px] xl:min-h-[680px] relative overflow-hidden">
            <ShriviImage
              src={STITCH_IMAGES.heroPortrait}
              alt="Woman wearing SHRIVI 925 sterling silver pendant necklace and floral stud earrings"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Shop by Category */}
      <section
        id="categories"
        className="shrivi-container py-2xl md:py-section"
      >
        <div className="flex items-end justify-between mb-lg md:mb-xl gap-md">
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
            className="font-label text-label-sm md:text-label-md uppercase text-primary hover:text-primary-hover border-b border-primary pb-xs transition-colors duration-state-change whitespace-nowrap"
          >
            View All Categories
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-md md:gap-lg mb-md md:mb-lg">
          {row1Categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/collections?category=${cat.slug}`}
              className="group block bg-surface-container border border-outline rounded-sm overflow-hidden"
            >
              <div className="aspect-square bg-surface-container-low overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.alt}
                  className="w-full h-full object-cover transition-transform duration-image-zoom ease-image-zoom group-hover:scale-105"
                />
              </div>
              <div className="p-sm md:p-md text-center">
                <h3 className="font-headline text-title-lg md:text-headline-sm text-on-surface group-hover:text-primary transition-colors duration-state-change">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md md:gap-lg">
          {row2Categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/collections?category=${cat.slug}`}
              className="group block bg-surface-container border border-outline rounded-sm overflow-hidden"
            >
              <div className="aspect-[4/3] bg-surface-container-low overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.alt}
                  className="w-full h-full object-cover transition-transform duration-image-zoom ease-image-zoom group-hover:scale-105"
                />
              </div>
              <div className="p-sm md:p-md text-center">
                <h3 className="font-headline text-title-lg md:text-headline-sm text-on-surface group-hover:text-primary transition-colors duration-state-change">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Collections */}
      <section
        id="collections"
        className="bg-surface-container-low border-y border-outline py-2xl md:py-section"
      >
        <div className="shrivi-container">
          <div className="text-center max-w-xl mx-auto mb-xl md:mb-2xl">
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
              Signature Edits
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Featured Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg items-stretch">
            {FEATURED_COLLECTIONS.map((col) => (
              <article
                key={col.slug}
                className="group bg-surface-container border border-outline hover:border-outline-strong transition-colors duration-state-change rounded-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[3/4] bg-surface-container-low overflow-hidden">
                    <img
                      src={col.image}
                      alt={col.alt}
                      className="w-full h-full object-cover transition-transform duration-image-zoom ease-image-zoom group-hover:scale-105"
                    />
                  </div>
                  <div className="p-lg flex flex-col gap-xs">
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {col.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {col.description}
                    </p>
                  </div>
                </div>
                <div className="px-lg pb-lg">
                  <Link
                    href={`/collections?collection=${col.slug}`}
                    className="font-label text-label-md uppercase text-primary hover:text-primary-hover inline-flex items-center gap-xs"
                  >
                    Explore <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Bestsellers */}
      <section
        id="bestsellers"
        className="shrivi-container py-2xl md:py-section"
      >
        <div className="flex items-end justify-between mb-lg md:mb-xl gap-md">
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
            className="font-label text-label-sm md:text-label-md uppercase text-primary hover:text-primary-hover border-b border-primary pb-xs transition-colors duration-state-change whitespace-nowrap"
          >
            Shop All Bestsellers
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg items-stretch">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Section 5: Brand Editorial Banner */}
      <section className="relative bg-deep-burgundy text-on-primary overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-lg md:p-3xl flex flex-col gap-md md:gap-lg">
            <span className="font-label text-label-sm md:text-label-md uppercase text-secondary tracking-widest">
              SHRIVI by Riddhi Jewellers
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-primary text-balance">
              Made to Shine. Designed to Last.
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-primary/85 max-w-prose text-pretty">
              Celebrate your individuality with jewellery that becomes part of your story.
            </p>
            <div className="pt-sm">
              <Link
                href="/about"
                className="inline-flex items-center justify-center bg-surface text-primary hover:bg-surface-container-low px-xl py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">Discover SHRIVI</span>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 h-[320px] md:h-[480px]">
            <img
              src={STITCH_IMAGES.editorialCraft}
              alt="SHRIVI 925 sterling silver bracelet and solitaire ring"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 6: Why Choose SHRIVI */}
      <section className="bg-surface-container-low border-b border-outline py-xl md:py-2xl">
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
            <Award className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              Hallmark Certificate
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Hallmarked certificate included with every order
            </p>
          </div>
          <div className="flex flex-col items-center text-center gap-sm">
            <Lock className="w-7 h-7 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="font-title text-title-md text-on-surface">
              COD &amp; Secure Shopping
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant">
              Cash on Delivery &amp; secure online shopping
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

      {/* Section 7: Jewellery Gifting */}
      <section
        id="gifting"
        className="shrivi-container py-2xl md:py-section"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg md:gap-2xl items-center">
          <div className="lg:col-span-6">
            <img
              src={STITCH_IMAGES.giftingBox}
              alt="SHRIVI burgundy jewellery gift box with 925 silver pendant"
              className="w-full aspect-[4/3] object-cover rounded-sm border border-outline"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col gap-md md:gap-lg">
            <span className="font-label text-label-sm md:text-label-md uppercase text-primary tracking-widest">
              The Art of Gifting
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              Make Every Moment Memorable.
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md pt-xs">
              {[
                { label: "Birthday Gifting", href: "/gifting#birthday" },
                { label: "Anniversary Gifting", href: "/gifting#anniversary" },
                { label: "Gifts for Her", href: "/gifting#for-her" },
                { label: "Gifts for Him", href: "/gifting#for-him" },
              ].map((gift) => (
                <Link
                  key={gift.label}
                  href={gift.href}
                  className="border border-outline bg-surface-container hover:border-primary p-md rounded-sm flex items-center justify-between transition-colors duration-state-change"
                >
                  <span className="font-title text-title-md text-on-surface">
                    {gift.label}
                  </span>
                  <ArrowRight className="w-[18px] h-[18px] text-primary" />
                </Link>
              ))}
            </div>
            <div className="pt-sm">
              <Link
                href="/gifting"
                className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover px-lg lg:px-xl py-md rounded-sm uppercase tracking-widest transition-colors duration-state-change whitespace-nowrap"
              >
                <span className="font-label text-label-lg">
                  Explore Gift Collection
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Instagram Showcase */}
      <section className="bg-surface-container-low border-t border-outline py-2xl md:py-section">
        <div className="shrivi-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-lg md:mb-xl gap-md">
            <div>
              <span className="font-label text-label-sm md:text-label-md uppercase text-primary block mb-xs">
                @shrivi.jeweller
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                FOLLOW THE SHINE
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-xs">
                Discover the latest from SHRIVI.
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
                <img
                  src={post.src}
                  alt={post.alt}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-image-zoom ease-image-zoom"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 9: Newsletter */}
      <section className="bg-surface border-t border-outline py-xl md:py-2xl">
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
