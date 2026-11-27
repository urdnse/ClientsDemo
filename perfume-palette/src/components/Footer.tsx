"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const [email, setEmail] = useState("");
  const { showToast, openWhatsappModal } = useStore();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Demo newsletter subscription noted (no data transmitted).");
    setEmail("");
  };

  return (
    <footer className="w-full bg-surface-container-low pt-14 pb-24 lg:pb-12 border-t border-outline-variant/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        <div>
          <h4 className="font-editorial text-lg text-primary mb-4 tracking-wider">
            PERFUME PALETTE
          </h4>
          <p className="text-xs text-on-surface-variant leading-relaxed mb-4">
            Crafting rare olfactory experiences with sustainably sourced botanicals and artisanal extraits.
          </p>
          <button
            type="button"
            onClick={() => openWhatsappModal(null)}
            className="text-xs uppercase tracking-widest text-primary hover:underline"
          >
            Concierge Enquiry →
          </button>
        </div>

        <div>
          <h5 className="font-editorial text-xs text-on-surface uppercase mb-4 tracking-[0.15em]">
            Collections
          </h5>
          <ul className="space-y-2.5">
            <li>
              <Link href="/shop?category=private-blend" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Private Blend
              </Link>
            </li>
            <li>
              <Link href="/shop?category=oud-series" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Oud Series
              </Link>
            </li>
            <li>
              <Link href="/shop?category=extrait" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Floral Absolutes
              </Link>
            </li>
            <li>
              <Link href="/product/santal-noir-absolu" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Santal Noir Absolu
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="font-editorial text-xs text-on-surface uppercase mb-4 tracking-[0.15em]">
            Client Care
          </h5>
          <ul className="space-y-2.5">
            <li>
              <Link href="/bag" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Complimentary Samples
              </Link>
            </li>
            <li>
              <Link href="/search" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Archive Search
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="text-xs text-on-surface-variant hover:text-primary transition-colors">
                Demo Checkout
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="font-editorial text-xs text-on-surface uppercase mb-4 tracking-[0.15em]">
            Newsletter
          </h5>
          <p className="text-xs text-on-surface-variant mb-3">
            Subscribe to receive private releases.
          </p>
          <form onSubmit={handleSubscribe} className="flex">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="bg-surface-container px-3 py-2.5 text-xs text-on-surface outline-none w-full border border-outline-variant/30 focus:border-primary transition-colors"
            />
            <button
              type="submit"
              className="bg-primary text-on-primary px-4 text-xs uppercase font-bold tracking-wider hover:bg-primary-fixed transition-colors"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      {/* Discreet & Visible BringX Demo Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">
        <div className="bg-surface-container/80 border border-primary/25 px-4 py-3 text-center">
          <p className="text-xs text-on-surface-variant leading-relaxed">
            <span className="text-primary font-semibold uppercase tracking-wider mr-1.5">
              Presentation Notice:
            </span>
            Design Demonstration by BringX. Product information, prices, cart and checkout are sample content for presentation purposes only. This is not a live shopping website.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 border-t border-outline-variant/20 text-center text-xs text-on-surface-variant/80">
        © 2026 Perfume Palette • Concept Prototype by BringX
      </div>
    </footer>
  );
}
