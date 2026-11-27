"use client";

import { useState } from "react";
import Link from "next/link";
import { Instagram, MessageCircle } from "lucide-react";
import { BRAND_ASSETS } from "@/data/products";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const [email, setEmail] = useState("");
  const { showToast, openWhatsappModal } = useStore();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Demo newsletter signup recorded (no data transmitted).");
    setEmail("");
  };

  return (
    <footer className="w-full bg-[#EDE7DC] text-[#202020] pt-14 pb-24 lg:pb-12 border-t border-[#E2DCD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
        {/* Brand & Social */}
        <div>
          <Link href="/" className="inline-block mb-3">
            <img
              src={BRAND_ASSETS.logo}
              alt="Perfume Palette Logo"
              className="h-14 w-auto object-contain"
            />
          </Link>
          <p className="text-xs text-[#77736D] leading-relaxed mb-4">
            A modern fragrance storefront concept crafted for Perfume Palette by BringX.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                showToast("Instagram placeholder (@perfumepalette.demo) — link configured on launch.")
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E2DCD0] text-xs text-[#202020] hover:border-[#B99A65] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-[#B99A65]" />
              <span>Instagram</span>
            </button>
            <button
              type="button"
              onClick={() => openWhatsappModal(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E2DCD0] text-xs text-[#202020] hover:border-[#B99A65] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Shop Categories */}
        <div>
          <h5 className="text-xs font-semibold text-[#202020] uppercase mb-4 tracking-[0.15em]">
            Shop Categories
          </h5>
          <ul className="space-y-2.5 text-xs text-[#77736D]">
            <li>
              <Link href="/shop?audience=men" className="hover:text-[#202020] transition-colors">
                Perfumes for Men
              </Link>
            </li>
            <li>
              <Link href="/shop?audience=women" className="hover:text-[#202020] transition-colors">
                Perfumes for Women
              </Link>
            </li>
            <li>
              <Link href="/shop?audience=unisex" className="hover:text-[#202020] transition-colors">
                Unisex Fragrances
              </Link>
            </li>
            <li>
              <Link href="/shop?category=combos" className="hover:text-[#202020] transition-colors">
                Perfume Combos &amp; Discovery
              </Link>
            </li>
            <li>
              <Link href="/product/santal-noir-absolu" className="hover:text-[#202020] transition-colors">
                Santal Noir Absolu (Featured)
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Support & Policy Placeholders */}
        <div>
          <h5 className="text-xs font-semibold text-[#202020] uppercase mb-4 tracking-[0.15em]">
            Customer Support
          </h5>
          <ul className="space-y-2.5 text-xs text-[#77736D]">
            <li>
              <button
                type="button"
                onClick={() => openWhatsappModal(null)}
                className="hover:text-[#202020] transition-colors text-left"
              >
                Customer Enquiries (Demo)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() =>
                  showToast("Shipping & Returns policy placeholder for presentation.")
                }
                className="hover:text-[#202020] transition-colors text-left"
              >
                Shipping &amp; Returns (Placeholder)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => showToast("Privacy Policy placeholder for presentation.")}
                className="hover:text-[#202020] transition-colors text-left"
              >
                Privacy Policy (Placeholder)
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => showToast("Terms of Service placeholder for presentation.")}
                className="hover:text-[#202020] transition-colors text-left"
              >
                Terms &amp; Conditions (Placeholder)
              </button>
            </li>
          </ul>
        </div>

        {/* Contact & Newsletter */}
        <div>
          <h5 className="text-xs font-semibold text-[#202020] uppercase mb-4 tracking-[0.15em]">
            Contact &amp; Updates
          </h5>
          <p className="text-xs text-[#77736D] mb-3">
            Sample email: concierge@perfumepalette.demo
          </p>
          <form onSubmit={handleSubscribe} className="flex">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="bg-white px-3 py-2.5 text-xs text-[#202020] outline-none w-full border border-[#E2DCD0] focus:border-[#B99A65] transition-colors"
            />
            <button
              type="submit"
              className="bg-[#202020] text-white px-4 text-xs uppercase font-semibold tracking-wider hover:bg-[#B99A65] transition-colors"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      {/* Mandatory Discreet BringX Demo Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-5">
        <div className="bg-white border border-[#E2DCD0] px-4 py-3 text-center">
          <p className="text-xs text-[#77736D]">
            <span className="text-[#202020] font-semibold uppercase tracking-wider mr-1.5">
              Presentation Notice:
            </span>
            Design Demonstration by BringX. Product information, pricing and checkout are sample content only.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 border-t border-[#E2DCD0] text-center text-xs text-[#77736D]">
        © 2026 Perfume Palette • Frontend Concept Prototype by BringX
      </div>
    </footer>
  );
}
