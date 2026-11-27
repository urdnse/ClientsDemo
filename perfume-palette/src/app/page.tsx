"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Award,
  CheckCircle2,
  Diamond,
  Flower2,
  Headset,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
  Sprout,
  Truck,
  Wallet,
} from "lucide-react";
import { BRAND_ASSETS, PRODUCTS, formatINR } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/context/StoreContext";

const HOME_TABS = [
  { id: "all", label: "All" },
  { id: "private-blend", label: "Private Blend" },
  { id: "oud-series", label: "Oud Series" },
  { id: "extrait", label: "Floral Absolutes" },
] as const;

export default function HomePage() {
  const { openWhatsappModal, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<(typeof HOME_TABS)[number]["id"]>("all");
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [enquiryName, setEnquiryName] = useState("");
  const [enquiryEmail, setEnquiryEmail] = useState("");
  const [enquiryType, setEnquiryType] = useState("Fragrance Recommendation");
  const [enquiryMessage, setEnquiryMessage] = useState("");

  const filteredHomeProducts =
    activeTab === "all"
      ? PRODUCTS.slice(0, 8)
      : PRODUCTS.filter((p) => p.category === activeTab).slice(0, 8);

  const featuredProduct = PRODUCTS[0]; // Santal Noir Absolu

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnquirySubmitted(true);
    showToast("Demo enquiry recorded (no backend submission).");
  };

  return (
    <div className="flex flex-col w-full bg-surface text-on-surface">
      {/* 1A. Mobile Cinematic Hero Card (matches mobile_home_perfume_palette) */}
      <section className="md:hidden px-4 pt-4 pb-2">
        <div className="relative w-full rounded-xl overflow-hidden bg-surface-container-low flex flex-col justify-end p-6 min-h-[420px] shadow-xl border border-outline-variant/15">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${BRAND_ASSETS.heroMobile}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/65 to-transparent" />
          <div className="relative z-10 flex flex-col items-start gap-2.5 max-w-sm">
            <span className="text-[10px] tracking-[0.18em] text-primary uppercase font-medium">
              Bespoke Collection
            </span>
            <h1 className="font-editorial text-[28px] leading-[36px] text-on-surface tracking-tight">
              SCENT IS YOUR SIGNATURE.
            </h1>
            <p className="text-sm text-on-surface-variant">
              Discover rare botanical elixirs crafted for elegance.
            </p>
            <div className="flex items-center gap-2 mt-2 w-full">
              <Link
                href="/shop"
                className="flex-1 bg-primary text-on-primary text-xs font-bold uppercase tracking-wider h-12 flex items-center justify-center hover:bg-primary-fixed transition-colors"
              >
                EXPLORE COLLECTION
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 1B. Desktop & Tablet Cinematic Hero (matches home_perfume_palette) */}
      <section className="hidden md:flex relative min-h-[82vh] items-center justify-center overflow-hidden px-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(230,193,132,0.12),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10 py-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7 flex flex-col items-start text-left space-y-5"
          >
            <span className="text-xs text-primary tracking-[0.2em] uppercase font-medium">
              BESPOKE OLFACTORY CREATIONS
            </span>
            <h1 className="font-editorial text-5xl lg:text-[56px] lg:leading-[64px] text-on-surface tracking-tight">
              SCENT IS YOUR SIGNATURE.
            </h1>
            <p className="text-base text-on-surface-variant max-w-xl leading-relaxed">
              Immerse yourself in rare, sustainably sourced botanicals crafted into unforgettable elixirs. Each drop tells a story of elegance, power, and timeless allure.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href="/shop"
                className="bg-primary text-on-primary px-10 py-4 text-xs uppercase font-bold tracking-[0.14em] hover:bg-primary-fixed transition-colors"
              >
                EXPLORE COLLECTION
              </Link>
              <Link
                href="/#about"
                className="border border-primary text-primary px-10 py-4 text-xs uppercase font-bold tracking-[0.14em] hover:bg-primary/10 transition-colors"
              >
                DISCOVER MORE
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-5 relative flex justify-center"
          >
            <Link
              href={`/product/${featuredProduct.slug}`}
              className="relative w-full max-w-md aspect-[3/4] rounded-xl overflow-hidden shadow-2xl bg-surface-container border border-outline-variant/20 group block"
            >
              <img
                src={BRAND_ASSETS.heroDesktop}
                alt="Santal Noir Absolu Featured Elixir"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 p-4 bg-surface/85 backdrop-blur-md rounded-lg border border-outline-variant/25 flex items-center justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.15em] text-primary uppercase">
                    FEATURED DEMO ELIXIR
                  </p>
                  <h4 className="font-editorial text-base text-on-surface mt-0.5">
                    {featuredProduct.name}
                  </h4>
                </div>
                <span className="text-base font-medium text-primary">
                  {formatINR(featuredProduct.sizes[1].price)}
                </span>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 2A. Mobile Olfactive Categories Horizontal Scroll */}
      <section className="md:hidden flex flex-col gap-3 px-4 py-6">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl text-on-surface">Olfactive Categories</h2>
          <Link href="/shop" className="text-[11px] text-primary uppercase tracking-wider hover:underline">
            View All
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {[
            { label: "Women's", count: "Sample Edit", href: "/shop?audience=women", icon: Sparkles },
            { label: "Men's", count: "Sample Edit", href: "/shop?audience=men", icon: Diamond },
            { label: "Unisex", count: "Sample Edit", href: "/shop?audience=unisex", icon: Sprout },
            { label: "Extrait", count: "Pure Oils", href: "/shop?category=extrait", icon: Flower2 },
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.label}
                href={cat.href}
                className="flex flex-col items-center justify-center min-w-[112px] h-32 bg-surface-container rounded-xl p-4 flex-shrink-0 hover:bg-surface-container-high transition-colors border border-outline-variant/15"
              >
                <Icon className="w-7 h-7 text-primary mb-2" />
                <span className="font-editorial text-sm text-on-surface">{cat.label}</span>
                <span className="text-[11px] text-on-surface-variant">{cat.count}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2B. Desktop Shop by Category 'THE PALETTE' */}
      <section className="hidden md:block py-16 max-w-7xl mx-auto px-6 w-full">
        <div className="text-center mb-12">
          <span className="text-xs text-primary tracking-[0.2em] uppercase">CATEGORIES</span>
          <h2 className="font-editorial text-4xl text-on-surface mt-2">THE PALETTE</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              num: "01 / COLLECTION",
              title: "MEN'S FRAGRANCES",
              desc: "Bold woody, leather, and aromatic spice compositions.",
              image: BRAND_ASSETS.categoryMen,
              href: "/shop?audience=men",
            },
            {
              num: "02 / COLLECTION",
              title: "WOMEN'S FRAGRANCES",
              desc: "Luminous floral absolutes and sensual amber blends.",
              image: BRAND_ASSETS.categoryWomen,
              href: "/shop?audience=women",
            },
            {
              num: "03 / COLLECTION",
              title: "UNISEX COLLECTION",
              desc: "Avant-garde botanical harmonies transcending convention.",
              image: BRAND_ASSETS.categoryUnisex,
              href: "/shop?audience=unisex",
            },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group relative h-[420px] rounded-xl overflow-hidden block border border-outline-variant/15"
            >
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                style={{ backgroundImage: `url('${card.image}')` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-7 flex flex-col items-start">
                <span className="text-[10px] tracking-[0.15em] text-primary uppercase mb-1">
                  {card.num}
                </span>
                <h3 className="font-editorial text-xl text-on-surface group-hover:text-primary transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1.5">{card.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Bestseller / Curated Grid 'THE ART OF FRAGRANCE' */}
      <section className="py-10 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 w-full" id="collection">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-4">
          <div>
            <span className="text-xs text-primary tracking-[0.2em] uppercase">
              CURATED SELECTION
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl lg:text-4xl text-on-surface mt-1.5">
              THE ART OF FRAGRANCE
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {HOME_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs uppercase tracking-wider transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary text-on-primary font-bold"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {filteredHomeProducts.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/shop"
            className="inline-block border border-primary text-primary px-8 py-3.5 text-xs uppercase font-bold tracking-[0.15em] hover:bg-primary hover:text-on-primary transition-colors"
          >
            View Full Catalogue
          </Link>
        </div>
      </section>

      {/* 4. Featured Editorial Banner 'FIND THE FRAGRANCE THAT DEFINES YOU' */}
      <section
        id="about"
        className="relative py-20 md:py-28 my-8 md:my-12 overflow-hidden bg-surface-container-highest"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{ backgroundImage: `url('${BRAND_ASSETS.atelierBanner}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="text-xs text-primary tracking-[0.2em] uppercase block">
              ATELIER MASTERY
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl text-on-surface leading-tight">
              FIND THE FRAGRANCE THAT DEFINES YOU
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant max-w-xl leading-relaxed">
              Every formulation is an uncompromised artistic expression. Our master perfumers combine rare distillations from Grasse and the Orient to create scents that linger in memory long after you leave the room.
            </p>
            <div className="pt-4 flex flex-wrap items-center gap-6 sm:gap-8">
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-primary block">
                  100%
                </span>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">
                  Pure Extracts
                </span>
              </div>
              <div className="w-[1px] h-10 bg-outline-variant/40" />
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-primary block">
                  24+
                </span>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">
                  Hours Longevity
                </span>
              </div>
              <div className="w-[1px] h-10 bg-outline-variant/40" />
              <div>
                <span className="font-editorial text-3xl sm:text-4xl text-primary block">
                  50+
                </span>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">
                  Rare Botanicals
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Why Shop With Us / The Palette Guarantee */}
      <section className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 w-full">
        <div className="text-center mb-10 md:mb-12">
          <span className="text-xs text-primary tracking-[0.2em] uppercase">
            THE ATELIER PROMISE
          </span>
          <h2 className="font-editorial text-2xl sm:text-4xl text-on-surface mt-2">
            WHY SHOP WITH US
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Award,
              title: "Curated Fragrance Collection",
              desc: "Handpicked olfactory masterpieces crafted by world-renowned master perfumers using rare ingredients.",
            },
            {
              icon: Wallet,
              title: "Discovery-First Experience",
              desc: "Experience uncompromising luxury with complimentary 2ml discovery sample vials included.",
            },
            {
              icon: Headset,
              title: "Easy Customer Enquiries",
              desc: "Dedicated fragrance advisors ready to help you discover your bespoke signature note.",
            },
            {
              icon: Truck,
              title: "Wholesale Enquiries Welcome",
              desc: "Partner with us for boutiques, luxury hospitality suites, and bespoke corporate gifting.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/15 flex flex-col items-start space-y-3"
              >
                <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-editorial text-lg text-on-surface">{item.title}</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Customer Enquiry & WhatsApp Concierge Section */}
      <section id="contact" className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 w-full mb-8">
        <div className="bg-surface-container-low rounded-xl border border-outline-variant/15 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div>
              <span className="text-xs text-primary tracking-[0.2em] uppercase">
                DIRECT ATELIER ACCESS
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl text-on-surface mt-2">
                LET US GUIDE YOUR SCENT JOURNEY
              </h2>
              <p className="text-sm text-on-surface-variant mt-3 leading-relaxed">
                Have questions about notes, custom blending, or wholesale partnership? Preview our concierge enquiry experience below.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                    Sample Concierge Email
                  </p>
                  <p className="text-sm text-on-surface">concierge@perfumepalette.demo</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                    Business WhatsApp (Owner Confirmation Pending)
                  </p>
                  <p className="text-sm text-on-surface">Configured upon owner approval</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openWhatsappModal(null)}
                className="inline-flex items-center gap-2.5 bg-[#25D366] text-black px-6 py-3.5 rounded-lg text-xs uppercase font-bold tracking-wider hover:opacity-90 transition-opacity"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Enquiry Demo
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-10 bg-surface-container flex flex-col justify-center">
            {enquirySubmitted ? (
              <div className="text-center py-8 space-y-4">
                <CheckCircle2 className="w-10 h-10 text-primary mx-auto" />
                <h3 className="font-editorial text-2xl text-on-surface">
                  Demo Enquiry Logged
                </h3>
                <p className="text-sm text-on-surface-variant max-w-md mx-auto">
                  Thank you, {enquiryName || "Guest"}. In a live deployment, this enquiry would route directly to Perfume Palette&apos;s concierge team.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEnquirySubmitted(false);
                    setEnquiryName("");
                    setEnquiryEmail("");
                    setEnquiryMessage("");
                  }}
                  className="border border-primary text-primary px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
                >
                  Send Another Demo Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={enquiryName}
                      onChange={(e) => setEnquiryName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full bg-surface px-3.5 py-3 text-sm text-on-surface outline-none border border-outline-variant/30 focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={enquiryEmail}
                      onChange={(e) => setEnquiryEmail(e.target.value)}
                      placeholder="aarav@example.com"
                      className="w-full bg-surface px-3.5 py-3 text-sm text-on-surface outline-none border border-outline-variant/30 focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block">
                    Enquiry Type
                  </label>
                  <select
                    value={enquiryType}
                    onChange={(e) => setEnquiryType(e.target.value)}
                    className="w-full bg-surface px-3.5 py-3 text-sm text-on-surface outline-none border border-outline-variant/30 focus:border-primary transition-colors"
                  >
                    <option>Fragrance Recommendation</option>
                    <option>Wholesale &amp; Corporate Partnership</option>
                    <option>Sample Discovery Box</option>
                    <option>General Enquiry</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={enquiryMessage}
                    onChange={(e) => setEnquiryMessage(e.target.value)}
                    placeholder="Tell us about your preferred scent notes (e.g. woody, floral, oud)..."
                    className="w-full bg-surface px-3.5 py-3 text-sm text-on-surface outline-none border border-outline-variant/30 focus:border-primary transition-colors resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-primary text-on-primary py-3.5 text-xs uppercase font-bold tracking-[0.14em] hover:bg-primary-fixed transition-colors"
                >
                  SUBMIT ENQUIRY (DEMO)
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
