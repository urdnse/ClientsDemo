"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Droplets,
  Instagram,
  MapPin,
  MessageCircle,
  Package,
  Sparkles,
  Truck,
} from "lucide-react";
import { BRAND_ASSETS, BRAND_INFO, PRODUCTS } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";
import { buildGeneralEnquiryUrl } from "@/lib/whatsapp";

const DECANT_FORMATS = [
  { size: "3ml", sprays: "~40 Sprays", ideal: "First-impression skin test" },
  { size: "5ml", sprays: "~70 Sprays", ideal: "Weekend getaway or rotation" },
  { size: "10ml", sprays: "~140 Sprays", ideal: "Travel atomizer staple" },
  { size: "20ml", sprays: "~280 Sprays", ideal: "Extended personal wear" },
];

const CATEGORIES = [
  {
    title: "Men's Decants",
    subtitle: "Woody, Oud & Aquatic",
    href: "/shop?audience=men",
    image: BRAND_ASSETS.categoryMen,
  },
  {
    title: "Women's Decants",
    subtitle: "Floral, Rose & Musk",
    href: "/shop?audience=women",
    image: BRAND_ASSETS.categoryWomen,
  },
  {
    title: "Unisex Decants",
    subtitle: "Botanical & Resinous",
    href: "/shop?audience=unisex",
    image: BRAND_ASSETS.categoryUnisex,
  },
  {
    title: "Discovery Flights",
    subtitle: "Multi-Vial Retail Sets",
    href: "/shop?category=discovery-sets",
    image: BRAND_ASSETS.categoryDiscovery,
  },
];

const FILTER_TABS = [
  { id: "all", label: "All Decants" },
  { id: "niche-decants", label: "Niche Decants" },
  { id: "designer-decants", label: "Designer Decants" },
  { id: "oud-resins", label: "Oud & Resins" },
  { id: "discovery-sets", label: "Discovery Sets" },
] as const;

export default function HomePage() {
  const { setQuizOpen } = useStore();
  const [activeTab, setActiveTab] = useState<(typeof FILTER_TABS)[number]["id"]>("all");

  const displayedProducts =
    activeTab === "all"
      ? PRODUCTS.slice(0, 8)
      : PRODUCTS.filter((p) => p.category === activeTab);

  return (
    <div className="flex flex-col w-full bg-[#131314] text-[#F5F1E9]">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-[#33302B]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(201,166,107,0.12),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#1C1B1C] border border-[#33302B] text-[10px] uppercase tracking-[0.2em] text-[#E6C184]">
              <MapPin className="w-3.5 h-3.5" />
              <span>Hyderabad, India • Pan-India Shipping</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] lg:leading-[62px] text-[#F5F1E9]">
              Signature Scents, Decanted to Your Size.
            </h1>

            <p className="text-sm sm:text-base text-[#B8B0A2] max-w-xl leading-relaxed">
              Explore individual retail perfume decants in <strong className="text-[#F5F1E9]">3ml, 5ml, 10ml, and 20ml</strong> glass atomizers — crafted for fragrance enthusiasts across India.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/shop"
                className="bg-[#C9A66B] text-[#131314] px-8 py-3.5 text-xs uppercase font-bold tracking-[0.15em] hover:bg-[#E6C184] transition-colors inline-flex items-center gap-2"
              >
                <span>Shop All Decants</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setQuizOpen(true)}
                className="border border-[#C9A66B] text-[#E6C184] px-7 py-3.5 text-xs uppercase font-bold tracking-[0.15em] hover:bg-[#C9A66B]/10 transition-colors inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Decant Finder</span>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative aspect-[4/3] sm:aspect-[16/11] bg-[#1C1B1C] border border-[#33302B] overflow-hidden">
              <img
                src={BRAND_ASSETS.heroMain}
                alt="3ml, 5ml, 10ml, and 20ml perfume decant vials"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#131314]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-[#131314]/85 backdrop-blur-md border border-[#33302B] p-4 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#C9A66B] block">
                    Retail Atomizer Sizes
                  </span>
                  <p className="font-editorial text-base text-[#F5F1E9] mt-0.5">
                    3ml • 5ml • 10ml • 20ml Glass Vials
                  </p>
                </div>
                <Link
                  href="/product/santal-noir-decant"
                  className="text-xs uppercase tracking-wider text-[#E6C184] hover:underline whitespace-nowrap"
                >
                  View Sample →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Decant Format Guide Strip */}
      <section className="w-full bg-[#1C1B1C] border-b border-[#33302B] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {DECANT_FORMATS.map((fmt) => (
            <Link
              key={fmt.size}
              href="/shop"
              className="bg-[#131314] border border-[#33302B] hover:border-[#C9A66B] p-4 transition-colors flex flex-col gap-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-editorial text-2xl text-[#E6C184]">{fmt.size}</span>
                <span className="text-[10px] uppercase tracking-wider text-[#B8B0A2]">
                  {fmt.sprays}
                </span>
              </div>
              <p className="text-xs text-[#B8B0A2]">{fmt.ideal}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16 w-full">
        <div className="flex items-end justify-between mb-7">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9A66B] block">
              Curated Edits
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#F5F1E9] mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-wider text-[#E6C184] hover:underline"
          >
            View All →
          </Link>
        </div>

        <div className="flex md:grid md:grid-cols-4 gap-3.5 sm:gap-6 overflow-x-auto pb-2 md:pb-0 no-scrollbar snap-x snap-mandatory">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.title}
              href={cat.href}
              className="group relative w-[176px] sm:w-[215px] md:w-auto aspect-[3/4] bg-[#1C1B1C] border border-[#33302B] overflow-hidden flex-shrink-0 snap-start"
            >
              <img
                src={cat.image}
                alt={cat.title}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#131314] via-[#131314]/35 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-3.5 sm:p-5">
                <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-[#C9A66B]">
                  {cat.subtitle}
                </p>
                <h3 className="font-editorial text-sm sm:text-lg text-[#F5F1E9] mt-0.5 group-hover:text-[#E6C184] transition-colors">
                  {cat.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Retail Decants Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9A66B] block">
              Sample Catalogue
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#F5F1E9] mt-1">
              Explore Perfume Decants
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs uppercase tracking-wider border transition-colors ${
                  activeTab === tab.id
                    ? "bg-[#C9A66B] text-[#131314] border-[#C9A66B] font-bold"
                    : "bg-[#1C1B1C] text-[#B8B0A2] border-[#33302B] hover:text-[#F5F1E9]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      </section>

      {/* 5. Why Decant Shop? */}
      <section className="w-full bg-[#1C1B1C] border-y border-[#33302B] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9A66B] block">
              Individual Retail Model
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#F5F1E9] mt-1">
              Why Choose Decant Shop?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Droplets,
                title: "Four Practical Sizes",
                desc: "Choose 3ml, 5ml, 10ml, or 20ml atomizers based on how often you plan to wear a scent.",
              },
              {
                icon: Package,
                title: "Individual Retail Focus",
                desc: "Designed for personal fragrance discovery and travel carry without committing to a full bottle.",
              },
              {
                icon: Truck,
                title: "Pan-India Shipping",
                desc: "Dispatched from Hyderabad, India to fragrance lovers across Indian cities and towns.",
              },
              {
                icon: MessageCircle,
                title: "Direct Retail Enquiries",
                desc: "Connect via Instagram (@decantshop.in) or our enquiry preview for scent recommendations.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#131314] border border-[#33302B] p-6 space-y-3"
                >
                  <div className="w-10 h-10 bg-[#1C1B1C] border border-[#33302B] flex items-center justify-center text-[#E6C184]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-editorial text-lg text-[#F5F1E9]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#B8B0A2] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. About & Instagram Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 w-full">
        <div className="bg-[#1C1B1C] border border-[#33302B] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-[#131314]">
            <img
              src={BRAND_ASSETS.bannerEditorial}
              alt="Decant atomizer bottle on dark stone"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C9A66B]">
              {BRAND_INFO.location} • {BRAND_INFO.instagramHandle}
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#F5F1E9]">
              A Modern Way to Experience Fine Fragrances
            </h2>
            <p className="text-sm text-[#B8B0A2] leading-relaxed max-w-xl">
              Decant Shop focuses on individual retail sales of perfume decants in 3ml, 5ml, 10ml, and 20ml sizes, with pan-India shipping from Hyderabad. This interactive storefront concept demonstrates how customers can browse scent families, compare sizes, and build their cart effortlessly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={BRAND_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#C9A66B] text-[#131314] px-6 py-3 text-xs uppercase font-bold tracking-wider hover:bg-[#E6C184] transition-colors inline-flex items-center gap-2"
              >
                <Instagram className="w-4 h-4" />
                <span>Follow {BRAND_INFO.instagramHandle}</span>
              </a>
              <a
                href={buildGeneralEnquiryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#33302B] text-[#F5F1E9] px-6 py-3 text-xs uppercase font-bold tracking-wider hover:border-[#25D366] transition-colors inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>Enquire on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
