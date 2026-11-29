import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Award, Gem, Globe } from "lucide-react";
import { STITCH_IMAGES } from "@/data/images";

export const metadata: Metadata = {
  title: "About SHRIVI",
  description: "SHRIVI by Riddhi Jewellers — Genuine 925 Sterling Silver Jewellery.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-surface-container-low border-b border-outline">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-center">
          <div style={{ paddingInline: "clamp(16px, 3.5vw, 64px)" }} className="lg:col-span-6 py-xl md:py-3xl flex flex-col gap-md">
            <span className="font-label text-label-md uppercase text-primary tracking-widest">
              SHRIVI by Riddhi Jewellers
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Shine Your Way.
            </h1>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant max-w-prose">
              SHRIVI crafts accessible luxury in genuine 925 sterling silver—designed
              for women, men, kids, and thoughtful gifting with hallmarked
              authenticity.
            </p>
            <div className="pt-sm">
              <Link
                href="/collections"
                className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-lg uppercase tracking-widest"
              >
                Explore Collection
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] lg:h-[480px]">
            <img
              src={STITCH_IMAGES.editorialCraft}
              alt="SHRIVI 925 sterling silver craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section
        id="craftsmanship"
        className="shrivi-container py-2xl md:py-section"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-center">
          <div className="lg:col-span-5">
            <img
              src={STITCH_IMAGES.statementSilver}
              alt="Statement 925 sterling silver earrings"
              className="w-full aspect-[4/5] object-cover rounded-sm border border-outline"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col gap-md">
            <span className="font-label text-label-md uppercase text-primary tracking-widest">
              Craftsmanship
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Genuine 925 Sterling Silver
            </h2>
            <p className="font-body text-body-md md:text-body-lg text-on-surface-variant">
              Each piece is finished with attention to proportion, comfort, and
              lasting lustre. Every SHRIVI order includes a Hallmark Certificate
              and arrives in our signature burgundy keepsake box.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md pt-md">
              <div className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-xs">
                <Award className="w-6 h-6 text-primary mb-xs" />
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Hallmarked Purity
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Hallmark Certificate included with every order.
                </p>
              </div>
              <div className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-xs">
                <Gem className="w-6 h-6 text-primary mb-xs" />
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Accessible Luxury
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Editorial design crafted for everyday wear and gifting.
                </p>
              </div>
              <div className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-xs">
                <Globe className="w-6 h-6 text-primary mb-xs" />
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Worldwide Care
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Cash on Delivery &amp; tracked global shipping.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
