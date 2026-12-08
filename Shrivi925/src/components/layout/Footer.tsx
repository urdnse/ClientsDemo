import React from "react";
import Link from "next/link";
import { FOOTER_COLUMNS } from "@/data/navigation";
import { Instagram, Mail, Phone, ShieldCheck } from "lucide-react";

const POPULAR_SEARCHES = [
  { label: "Silver Anklet", href: "/collections/anklets" },
  { label: "Solitaire Rings", href: "/search?q=Solitaire" },
  { label: "Silver Earrings", href: "/collections/earrings" },
  { label: "Tennis Bracelets", href: "/collections/bracelets" },
  { label: "Pendant Necklaces", href: "/collections/necklaces" },
  { label: "Couple Silver Bands", href: "/search?q=Couple" },
  { label: "Men's Silver Chain", href: "/collections/men" },
  { label: "Kids Silver Keepsake", href: "/collections/kids" },
  { label: "Rose Gold Plated Ring", href: "/collections?colour=Rose+Gold" },
  { label: "18K Gold Plated", href: "/collections?colour=Gold+Plated" },
  { label: "Oxidised Silver", href: "/collections?colour=Oxidised" },
  { label: "Silver Jewellery Under 1499", href: "/collections?price=under-1499" },
  { label: "Silver Jewellery Under 1999", href: "/collections?price=under-1999" },
  { label: "Gifts for Her", href: "/collections/gifts-for-her" },
  { label: "Gifts for Him", href: "/collections/gifts-for-him" },
];

export function Footer() {
  return (
    <footer className="bg-[#430F22] text-on-primary pt-12 md:pt-16 pb-24 md:pb-12 border-t border-[#C6A66B]/20">
      <div className="shrivi-container flex flex-col gap-10">
        {/* Multi-Column Desktop Footer */}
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
              Shine Your Way. Discover certified 925 sterling silver jewellery, thoughtful gifting, and enduring heirloom craftsmanship.
            </p>

            <div className="flex flex-col gap-2 pt-2 text-xs text-on-primary/90">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>WhatsApp / Concierge: +91 93153 69925</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>care@shrivi.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Instagram className="w-3.5 h-3.5 text-secondary flex-shrink-0" />
                <span>@shrivi.jeweller</span>
              </div>
              <div className="flex items-center gap-2 text-secondary font-medium mt-1">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                <span>100% Certified 925 Sterling Silver · BIS Hallmarked</span>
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

        {/* Popular Searches */}
        <div className="flex flex-col gap-2 pb-8 border-b border-on-primary/15">
          <p className="font-label text-xs uppercase tracking-wider text-secondary font-bold">
            Popular Searches
          </p>
          <div className="flex flex-wrap gap-x-2 gap-y-1.5 text-[11px] text-on-primary/70 leading-relaxed">
            {POPULAR_SEARCHES.map((term, i) => (
              <span key={term.label} className="inline-flex items-center">
                <Link
                  href={term.href}
                  className="hover:text-secondary transition-colors"
                >
                  {term.label}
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
