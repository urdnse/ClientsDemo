import React from "react";
import Link from "next/link";
import { FOOTER_COLUMNS } from "@/data/navigation";
import { Mail, MapPin, Phone, ShieldCheck, Smartphone } from "lucide-react";

const POPULAR_SEARCHES = [
  "Silver Anklet",
  "Solitaire Rings",
  "Silver Earrings",
  "925 Mangalsutra",
  "Silver Bangles",
  "Tennis Bracelets",
  "Zircon Pendants",
  "Layered Necklaces",
  "Cuban Chains",
  "Silver Nose Pin",
  "Toe Rings",
  "Everyday Jewellery",
  "Jewellery Set",
  "Spiritual Evil Eye",
  "Men's Silver Chain",
  "Kids Silver Keepsake",
  "Personalised Jewellery",
  "Silver Jewellery Under 1499",
  "Silver Jewellery Under 1999",
  "Rose Gold Plated Ring",
  "Anti-Tarnish Silver",
  "Anniversary Gifts For Her",
];

export function Footer() {
  return (
    <footer className="bg-[#430F22] text-on-primary pt-12 md:pt-16 pb-12 border-t border-[#C6A66B]/20">
      <div className="shrivi-container flex flex-col gap-10">
        {/* App Download Promo Banner (GIVA inspired) */}
        <div className="bg-gradient-to-r from-[#5C142E] to-[#430F22] rounded-xl p-6 border border-[#C6A66B]/30 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center md:text-left">
            <div className="w-12 h-12 rounded-xl bg-secondary/20 border border-secondary flex items-center justify-center flex-shrink-0 text-secondary">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <p className="font-display text-base sm:text-lg font-bold text-secondary">
                Experience SHRIVI on Mobile
              </p>
              <p className="text-xs text-on-primary/80">
                Enjoy 5% extra instant cashback on every order placed via our app.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs bg-white/10 border border-white/20 px-3 py-1.5 rounded-lg font-medium text-white">
              App Store (iOS)
            </span>
            <span className="text-xs bg-white/10 border border-white/20 px-3 py-1.5 rounded-lg font-medium text-white">
              Google Play (Android)
            </span>
          </div>
        </div>

        {/* 4 Multi-Column Desktop Footer */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-on-primary/15">
          {/* Brand Info & Contact */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <div>
              <span className="font-display text-2xl lg:text-3xl tracking-[0.2em] font-bold block leading-none">
                SHRIVI
              </span>
              <span className="font-label text-xs uppercase tracking-[0.25em] text-secondary block mt-1">
                by Riddhi Jewellers
              </span>
            </div>
            <p className="text-xs sm:text-sm text-on-primary/80 leading-relaxed max-w-sm">
              Shine Your Way. Discover certified 925 sterling silver jewellery, thoughtful bespoke gifting, and enduring heirloom craftsmanship.
            </p>

            <div className="flex flex-col gap-2 pt-2 text-xs text-on-primary/90">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>+91 92288 37724 (10:00 AM - 7:00 PM)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>care@shrivi.com</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>Flagship Atelier: MG Road, Bangalore 560001</span>
              </div>
              <div className="flex items-center gap-2 text-secondary font-medium mt-1">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                <span>BIS Hallmark Licence: HM/C - 6290031216</span>
              </div>
            </div>
          </div>

          {/* Shop Column */}
          <div className="md:col-span-2 flex flex-col gap-2">
            <h3 className="font-label text-xs uppercase text-secondary font-bold tracking-wider mb-2">
              Shop Categories
            </h3>
            <ul className="flex flex-col gap-2 text-xs text-on-primary/80">
              {FOOTER_COLUMNS.shop.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-secondary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care */}
          <div className="md:col-span-2 flex flex-col gap-2">
            <h3 className="font-label text-xs uppercase text-secondary font-bold tracking-wider mb-2">
              Customer Care
            </h3>
            <ul className="flex flex-col gap-2 text-xs text-on-primary/80">
              {FOOTER_COLUMNS.customerCare.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-secondary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* About SHRIVI */}
          <div className="md:col-span-2 flex flex-col gap-2">
            <h3 className="font-label text-xs uppercase text-secondary font-bold tracking-wider mb-2">
              About SHRIVI
            </h3>
            <ul className="flex flex-col gap-2 text-xs text-on-primary/80">
              {FOOTER_COLUMNS.about.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-secondary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div className="md:col-span-2 flex flex-col gap-2">
            <h3 className="font-label text-xs uppercase text-secondary font-bold tracking-wider mb-2">
              Policies
            </h3>
            <ul className="flex flex-col gap-2 text-xs text-on-primary/80">
              {FOOTER_COLUMNS.policies.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-secondary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Popular Searches SEO Cloud (Exactly like GIVA footer) */}
        <div className="flex flex-col gap-2 pb-8 border-b border-on-primary/15">
          <p className="font-label text-xs uppercase tracking-wider text-secondary font-bold">
            Popular Searches
          </p>
          <div className="flex flex-wrap gap-x-2 gap-y-1.5 text-[11px] text-on-primary/70 leading-relaxed">
            {POPULAR_SEARCHES.map((term, i) => (
              <span key={term} className="inline-flex items-center">
                <Link
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="hover:text-secondary transition-colors"
                >
                  {term}
                </Link>
                {i < POPULAR_SEARCHES.length - 1 && <span className="ml-2 opacity-40">|</span>}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Legal, BIS Hallmark & Payment Badges */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-on-primary/70">
          <div>
            <p>© 2026 SHRIVI by Riddhi Jewellers. All rights reserved.</p>
            <p className="text-[10px] text-secondary/80 uppercase tracking-widest mt-0.5">
              100% Certified 925 Sterling Silver · Handcrafted in India
            </p>
          </div>

          {/* Payment Methods Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-white/10 border border-white/20 px-2.5 py-1 rounded text-[10px] font-medium text-white">
              UPI (GPay / PhonePe / Paytm)
            </span>
            <span className="bg-white/10 border border-white/20 px-2.5 py-1 rounded text-[10px] font-medium text-white">
              Visa &amp; Mastercard
            </span>
            <span className="bg-white/10 border border-white/20 px-2.5 py-1 rounded text-[10px] font-medium text-white">
              RuPay
            </span>
            <span className="bg-white/10 border border-white/20 px-2.5 py-1 rounded text-[10px] font-medium text-white">
              NetBanking
            </span>
            <span className="bg-white/10 border border-white/20 px-2.5 py-1 rounded text-[10px] font-medium text-white">
              Cash on Delivery (COD)
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
