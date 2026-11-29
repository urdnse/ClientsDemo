import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Gift, Award } from "lucide-react";
import { STITCH_IMAGES } from "@/data/images";
import { PRODUCTS } from "@/data/products";
import { ProductCard } from "@/components/products/ProductCard";

export const metadata: Metadata = {
  title: "Jewellery Gifting",
  description:
    "Thoughtful 925 sterling silver gifts in SHRIVI's signature burgundy gift box.",
};

const GIFT_OCCASIONS = [
  {
    id: "birthday",
    title: "Birthday Gifts",
    subtitle: "Delicate daily silver pieces to celebrate another luminous year.",
    image: STITCH_IMAGES.heartPendant,
    href: "/collections",
  },
  {
    id: "anniversary",
    title: "Anniversary Gifts",
    subtitle: "Enduring solitaires and timeless keepsakes crafted in 925 silver.",
    image: STITCH_IMAGES.anniversaryGifts,
    href: "/collections?collection=timeless-classics",
  },
  {
    id: "for-her",
    title: "Gifts for Her",
    subtitle: "Floral studs, refined chains, and sculpted hoops she will reach for daily.",
    image: STITCH_IMAGES.floralStudEarrings,
    href: "/collections?category=earrings",
  },
  {
    id: "for-him",
    title: "Gifts for Him",
    subtitle: "Clean architectural 925 silver bands and bracelets tailored for him.",
    image: STITCH_IMAGES.mensJewellery,
    href: "/collections?category=men",
  },
];

export default function GiftingPage() {
  const recommended = [PRODUCTS[2], PRODUCTS[4], PRODUCTS[5], PRODUCTS[0]];

  return (
    <>
      {/* Hero */}
      <section className="bg-surface-container-low border-b border-outline">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-center">
          <div style={{ paddingInline: "clamp(16px, 3.5vw, 64px)" }} className="lg:col-span-6 py-xl md:py-3xl flex flex-col gap-md">
            <span className="font-label text-label-md uppercase text-primary tracking-widest">
              The Art of Gifting
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Make Every Moment Memorable.
            </h1>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose">
              Every SHRIVI gift arrives in our signature burgundy keepsake box with a
              925 Hallmark Certificate and complimentary gift-ready presentation.
            </p>
            <div className="pt-sm">
              <a
                href="#recommendations"
                className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-lg uppercase tracking-widest transition-colors"
              >
                Explore Gift Picks
              </a>
            </div>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] lg:h-[480px]">
            <img
              src={STITCH_IMAGES.giftingBox}
              alt="SHRIVI signature burgundy gift box with 925 silver pendant"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Occasion Cards */}
      <section className="shrivi-container py-2xl md:py-section">
        <div className="mb-xl">
          <span className="font-label text-label-md uppercase text-primary block mb-xs">
            Curated by Occasion
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Thoughtful Silver Gifts
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          {GIFT_OCCASIONS.map((occ) => (
            <Link
              key={occ.id}
              id={occ.id}
              href={occ.href}
              className="group bg-surface-container border border-outline hover:border-primary rounded-sm overflow-hidden flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="aspect-[4/3] bg-surface-container-low overflow-hidden">
                  <img
                    src={occ.image}
                    alt={occ.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-image-zoom"
                  />
                </div>
                <div className="p-lg flex flex-col gap-xs">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {occ.title}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {occ.subtitle}
                  </p>
                </div>
              </div>
              <div className="px-lg pb-lg">
                <span className="font-label text-label-md uppercase text-primary inline-flex items-center gap-xs">
                  Explore <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Signature Gift Recommendations */}
      <section
        id="recommendations"
        className="bg-surface-container-low border-t border-outline py-2xl md:py-section"
      >
        <div className="shrivi-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-xl gap-md">
            <div>
              <span className="font-label text-label-md uppercase text-primary block mb-xs">
                Ready to Gift
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Signature Gift Recommendations
              </h2>
            </div>
            <div className="flex items-center gap-md font-body text-body-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-xs">
                <Gift className="w-4 h-4 text-primary" /> Signature Box Included
              </span>
              <span className="inline-flex items-center gap-xs">
                <Award className="w-4 h-4 text-primary" /> 925 Hallmark Certificate
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-md md:gap-lg">
            {recommended.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
