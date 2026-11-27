"use client";

import { useState } from "react";
import Link from "next/link";
import { Instagram, MapPin, MessageCircle, Truck } from "lucide-react";
import { BRAND_INFO } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "@/components/BrandLogo";
import { buildGeneralEnquiryUrl } from "@/lib/whatsapp";

export function Footer() {
  const [email, setEmail] = useState("");
  const { showToast } = useStore();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Demo newsletter signup recorded (no data transmitted).");
    setEmail("");
  };

  return (
    <footer className="w-full bg-[#0E0E0F] text-[#F5F1E9] pt-14 pb-24 lg:pb-12 border-t border-[#33302B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
        {/* Brand & Location */}
        <div className="space-y-4">
          <Link href="/" className="inline-block">
            <BrandLogo />
          </Link>
          <p className="text-xs text-[#B8B0A2] leading-relaxed">
            Individual retail perfume decants in 3ml, 5ml, 10ml, and 20ml glass atomizers.
          </p>
          <div className="space-y-1.5 text-xs text-[#B8B0A2]">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C9A66B]" />
              <span>{BRAND_INFO.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-[#C9A66B]" />
              <span>{BRAND_INFO.shipping}</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <a
              href={BRAND_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1C1B1C] border border-[#33302B] text-xs text-[#F5F1E9] hover:border-[#C9A66B] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#C9A66B]" />
              <span>{BRAND_INFO.instagramHandle}</span>
            </a>
            <a
              href={buildGeneralEnquiryUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1C1B1C] border border-[#33302B] text-xs text-[#F5F1E9] hover:border-[#25D366] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Enquire</span>
            </a>
          </div>
        </div>

        {/* Decant Categories */}
        <div>
          <h5 className="text-xs font-semibold text-[#E6C184] uppercase mb-4 tracking-[0.15em]">
            Shop Decants
          </h5>
          <ul className="space-y-2.5 text-xs text-[#B8B0A2]">
            <li>
              <Link href="/shop?audience=men" className="hover:text-[#F5F1E9] transition-colors">
                Men&apos;s Decants
              </Link>
            </li>
            <li>
              <Link href="/shop?audience=women" className="hover:text-[#F5F1E9] transition-colors">
                Women&apos;s Decants
              </Link>
            </li>
            <li>
              <Link href="/shop?audience=unisex" className="hover:text-[#F5F1E9] transition-colors">
                Unisex Decants
              </Link>
            </li>
            <li>
              <Link href="/shop?category=discovery-sets" className="hover:text-[#F5F1E9] transition-colors">
                Discovery Flights
              </Link>
            </li>
            <li>
              <Link href="/product/santal-noir-decant" className="hover:text-[#F5F1E9] transition-colors">
                Santal Noir Absolu (Decant)
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Care & Placeholders */}
        <div>
          <h5 className="text-xs font-semibold text-[#E6C184] uppercase mb-4 tracking-[0.15em]">
            Client Support
          </h5>
          <ul className="space-y-2.5 text-xs text-[#B8B0A2]">
            <li>
              <a
                href={buildGeneralEnquiryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F5F1E9] transition-colors inline-block"
              >
                WhatsApp Enquiry
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() =>
                  showToast("Pan-India shipping info placeholder for presentation.")
                }
                className="hover:text-[#F5F1E9] transition-colors text-left"
              >
                Pan-India Shipping (Placeholder)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => showToast("Privacy Policy placeholder for presentation.")}
                className="hover:text-[#F5F1E9] transition-colors text-left"
              >
                Privacy Policy (Placeholder)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => showToast("Terms & Conditions placeholder for presentation.")}
                className="hover:text-[#F5F1E9] transition-colors text-left"
              >
                Terms &amp; Conditions (Placeholder)
              </button>
            </li>
          </ul>
        </div>

        {/* Contact Placeholder & Updates */}
        <div>
          <h5 className="text-xs font-semibold text-[#E6C184] uppercase mb-4 tracking-[0.15em]">
            Contact &amp; Updates
          </h5>
          <p className="text-xs text-[#B8B0A2] mb-3">
            Contact details to be confirmed with owner. Placeholder: @decantshop.in
          </p>
          <form onSubmit={handleSubscribe} className="flex">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="bg-[#1C1B1C] px-3 py-2.5 text-xs text-[#F5F1E9] outline-none w-full border border-[#33302B] focus:border-[#C9A66B] transition-colors"
            />
            <button
              type="submit"
              className="bg-[#C9A66B] text-[#131314] px-4 text-xs uppercase font-bold tracking-wider hover:bg-[#E6C184] transition-colors"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      {/* Discreet Demo Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-5">
        <div className="bg-[#1C1B1C] border border-[#33302B] px-4 py-3 text-center">
          <p className="text-xs text-[#B8B0A2]">
            <span className="text-[#E6C184] font-semibold uppercase tracking-wider mr-1.5">
              Presentation Notice:
            </span>
            Design Demonstration by BringX for Decant Shop. Product information, sample pricing, stock, and checkout are demonstration content only.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 border-t border-[#33302B] text-center text-xs text-[#B8B0A2]/80">
        © 2026 Decant Shop ({BRAND_INFO.instagramHandle}) • Hyderabad, India • Frontend Prototype by BringX
      </div>
    </footer>
  );
}
