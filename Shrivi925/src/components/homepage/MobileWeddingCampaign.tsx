"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  WEDDING_CATEGORIES,
  WEDDING_GIFTS_COLLECTION,
} from "@/data/categories";
import { STITCH_IMAGES } from "@/data/images";
import { ShriviImage } from "@/components/ui/ShriviImage";

/**
 * Mobile-Exclusive Wedding Season Campaign
 * Visible strictly on mobile viewports (< 768px, md:hidden)
 * Completely hidden on tablet & desktop (>= 768px) with zero layout impact.
 */
export function MobileWeddingCampaign() {
  return (
    <section className="block md:hidden w-full overflow-hidden">
      <div className="shrivi-container flex flex-col gap-5 py-2">
        {/* =========================================================================
            1. SECTION HEADING (PHASE 2)
        ========================================================================= */}
        <div className="text-center px-2">
          <div className="inline-flex items-center gap-1.5 bg-[#430F22]/10 border border-[#C6A66B]/40 px-3 py-0.5 rounded-full mb-1">
            <Sparkles className="w-3 h-3 text-[#C6A66B]" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#430F22]">
              WEDDING SEASON 2026
            </span>
          </div>
          <h2 className="font-headline text-2xl font-bold text-[#430F22] tracking-tight leading-tight">
            THE SHRIVI WEDDING SEASON EDIT
          </h2>
          <p className="text-[11px] text-neutral-600 mt-1 max-w-xs mx-auto leading-relaxed">
            Celebrate every special moment with jewellery and gifts for unforgettable memories.
          </p>
        </div>

        {/* =========================================================================
            2. ORIGINAL SHRIVI WEDDING POSTER WITH INTERACTIVE HOTSPOTS (PHASE 3 & 4)
        ========================================================================= */}
        <div className="relative w-full rounded-2xl overflow-hidden shadow-md border-2 border-[#C6A66B]/50 bg-[#FAF7F2]">
          {/* Original Artwork Poster */}
          <ShriviImage
            src={STITCH_IMAGES.weddingPoster}
            alt="SHRIVI The Wedding Season Campaign"
            className="w-full h-auto object-contain block select-none pointer-events-auto"
            loading="eager"
          />

          {/* Transparent Interactive Hotspots over the 6 category areas on the poster */}
          {/* Row 1 Hotspots */}
          <Link
            href="/collections/wedding/haldi"
            prefetch={true}
            aria-label="Shop Haldi Wedding Jewellery"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "4.35%",
              top: "22.46%",
              width: "30.43%",
              height: "24.9%",
            }}
          />
          <Link
            href="/collections/wedding/sangeet"
            prefetch={true}
            aria-label="Shop Sangeet Wedding Jewellery"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "34.78%",
              top: "22.46%",
              width: "30.43%",
              height: "24.9%",
            }}
          />
          <Link
            href="/collections/wedding/mehndi"
            prefetch={true}
            aria-label="Shop Mehndi Wedding Jewellery"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "65.22%",
              top: "22.46%",
              width: "30.43%",
              height: "24.9%",
            }}
          />

          {/* Row 2 Hotspots */}
          <Link
            href="/collections/wedding/gifts-for-bride"
            prefetch={true}
            aria-label="Shop Gifts for Bride"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "4.35%",
              top: "49.80%",
              width: "30.43%",
              height: "24.9%",
            }}
          />
          <Link
            href="/collections/wedding/gifts-for-groom"
            prefetch={true}
            aria-label="Shop Gifts for Groom"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "34.78%",
              top: "49.80%",
              width: "30.43%",
              height: "24.9%",
            }}
          />
          <Link
            href="/collections/wedding/couple-gifts"
            prefetch={true}
            aria-label="Shop Couple Gifts"
            className="absolute rounded-lg transition-colors active:bg-[#C6A66B]/25 focus:outline-none"
            style={{
              left: "65.22%",
              top: "49.80%",
              width: "30.43%",
              height: "24.9%",
            }}
          />
        </div>

        {/* =========================================================================
            3. SIX INTERACTIVE CATEGORY CARDS (PHASE 4 & 5: 3-COL, 2-ROW GRID)
        ========================================================================= */}
        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#430F22]">
              SHOP BY CEREMONY &amp; GIFTS
            </span>
            <span className="text-[10px] text-neutral-500 font-medium">
              Tap to view edit
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {WEDDING_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                prefetch={true}
                className="group flex flex-col items-center bg-white rounded-xl p-1.5 border border-[#C6A66B]/40 shadow-xs active:scale-95 transition-all duration-200"
              >
                {/* Arched Portrait Image */}
                <div className="relative w-full aspect-[4/5] rounded-t-full rounded-b-md overflow-hidden bg-[#FAF6F0] border border-[#C6A66B]/30">
                  <ShriviImage
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Title & Tagline */}
                <div className="w-full text-center pt-1.5 pb-0.5">
                  <h3 className="font-headline text-[11px] font-bold text-[#430F22] leading-tight truncate">
                    {cat.title}
                  </h3>
                  <p className="text-[9px] text-[#C6A66B] font-semibold tracking-wide truncate">
                    {cat.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* =========================================================================
            4. WEDDING GIFTS COLLECTION PROMOTIONAL SECTION (PHASE 6)
        ========================================================================= */}
        <div className="flex flex-col gap-2.5 pt-2">
          <div className="text-center px-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6A66B]">
              THOUGHTFUL KEEPSAKES
            </span>
            <h3 className="font-headline text-lg font-bold text-[#430F22] leading-tight">
              Wedding Gifts Collection
            </h3>
            <p className="text-[10px] text-neutral-600 mt-0.5">
              Curated 925 sterling silver gifts in luxury burgundy keepsake boxes.
            </p>
          </div>

          {/* 3 Shopping Cards (Phase 6) */}
          <div className="grid grid-cols-3 gap-2">
            {WEDDING_GIFTS_COLLECTION.map((gift) => (
              <Link
                key={gift.id}
                href={gift.href}
                prefetch={true}
                className="group flex flex-col justify-between bg-gradient-to-br from-[#430F22] to-[#2B0815] text-white rounded-xl p-2.5 border border-[#C6A66B]/40 shadow-xs active:scale-95 transition-all duration-200 min-h-[90px]"
              >
                <div>
                  <span className="text-[8px] font-semibold uppercase tracking-wider text-[#C6A66B] block truncate">
                    {gift.tagline}
                  </span>
                  <h4 className="font-headline text-xs font-bold text-white mt-0.5 leading-tight">
                    {gift.title}
                  </h4>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10 mt-1">
                  <span className="text-[9px] font-bold uppercase text-[#C6A66B] tracking-wider">
                    {gift.cta}
                  </span>
                  <ArrowRight className="w-2.5 h-2.5 text-[#C6A66B] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
