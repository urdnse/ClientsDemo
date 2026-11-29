"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { THE_WORLD_OF_SHRIVI } from "@/data/categories";
import { ShriviImage } from "@/components/ui/ShriviImage";

interface CollectionCardProps {
  title: string;
  subtitle: string;
  image: string;
  href: string;
}

function CollectionCarouselRow({
  collections,
  rowLabel,
}: {
  collections: CollectionCardProps[];
  rowLabel: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const cardWidth = scrollRef.current.clientWidth > 768 ? 360 : 280;
      const scrollAmount = direction === "left" ? -cardWidth : cardWidth;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
      setTimeout(checkScroll, 400);
    }
  };

  return (
    <div className="relative group/carousel w-full">
      {/* Left Navigation Arrow (Desktop) */}
      <button
        onClick={() => scroll("left")}
        aria-label={`Scroll ${rowLabel} left`}
        className={`hidden md:flex absolute left-3 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#350819]/90 hover:bg-[#430F22] text-[#F8F5EF] backdrop-blur-md border border-[#C6A66B]/60 shadow-2xl items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${
          canScrollLeft
            ? "opacity-90 group-hover/carousel:opacity-100 cursor-pointer pointer-events-auto"
            : "opacity-0 cursor-default pointer-events-none"
        }`}
      >
        <ChevronLeft className="w-6 h-6 text-[#F8F5EF]" />
      </button>

      {/* Right Navigation Arrow (Desktop) */}
      <button
        onClick={() => scroll("right")}
        aria-label={`Scroll ${rowLabel} right`}
        className={`hidden md:flex absolute right-3 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-[#350819]/90 hover:bg-[#430F22] text-[#F8F5EF] backdrop-blur-md border border-[#C6A66B]/60 shadow-2xl items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${
          canScrollRight
            ? "opacity-90 group-hover/carousel:opacity-100 cursor-pointer pointer-events-auto"
            : "opacity-0 cursor-default pointer-events-none"
        }`}
      >
        <ChevronRight className="w-6 h-6 text-[#F8F5EF]" />
      </button>

      {/* Scrollable Track */}
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex gap-4 sm:gap-5 md:gap-6 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory px-4 sm:px-6 lg:px-10 xl:px-12 py-3"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {collections.map((tile) => (
          <Link
            key={tile.title}
            href={tile.href}
            prefetch={true}
            className="group/card relative flex-none w-[260px] sm:w-[290px] md:w-[320px] lg:w-[340px] xl:w-[355px] 2xl:w-[365px] h-[350px] sm:h-[390px] md:h-[420px] lg:h-[430px] rounded-[28px] sm:rounded-[32px] overflow-hidden shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 snap-start bg-[#2B0815] border border-white/10 hover:border-[#C6A66B]/60 block"
          >
            {/* Full-bleed Portrait Photograph */}
            <ShriviImage
              src={tile.image}
              alt={tile.title}
              className="w-full h-full object-cover object-center group-hover/card:scale-105 transition-transform duration-500 ease-out"
            />

            {/* Editorial Bottom Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent flex flex-col justify-end p-5 sm:p-6 lg:p-7 pointer-events-none">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide leading-tight drop-shadow-md">
                {tile.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#F8F5EF]/90 italic font-light mt-1.5 leading-snug drop-shadow-sm">
                {tile.subtitle}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function WorldOfShriviSection() {
  // Split collections into two balanced rows of 5 cards each (10 curated collection cards total)
  const half = Math.ceil(THE_WORLD_OF_SHRIVI.length / 2);
  const row1 = THE_WORLD_OF_SHRIVI.slice(0, half);
  const row2 = THE_WORLD_OF_SHRIVI.slice(half);

  return (
    <section className="w-full bg-gradient-to-b from-[#350819] via-[#3E0A1E] to-[#250410] py-12 sm:py-16 md:py-20 lg:py-24 overflow-hidden border-y border-[#C6A66B]/20">
      {/* Section Heading & Subtitle */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-8 sm:mb-10 md:mb-12">
        <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-[#F8F5EF] tracking-tight">
          The World of SHRIVI
        </h2>
        <p className="text-white/80 text-xs sm:text-sm md:text-base mt-2 sm:mt-3 max-w-xl mx-auto leading-relaxed font-light">
          Distinct design narratives crafted for every dimension of modern life.
        </p>
      </div>

      {/* Two Horizontal Carousel Rows */}
      <div className="w-full space-y-6 sm:space-y-8 md:space-y-10">
        <CollectionCarouselRow collections={row1} rowLabel="First Collection Row" />
        {row2.length > 0 && (
          <CollectionCarouselRow collections={row2} rowLabel="Second Collection Row" />
        )}
      </div>
    </section>
  );
}
