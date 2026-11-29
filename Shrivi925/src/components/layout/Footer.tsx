import React from "react";
import Link from "next/link";
import { FOOTER_COLUMNS } from "@/data/navigation";

export function Footer() {
  return (
    <footer className="bg-deep-burgundy text-on-primary pt-xl md:pt-3xl pb-xl">
      <div className="shrivi-container">
        {/* Desktop Footer */}
        <div className="hidden md:grid grid-cols-12 gap-xl pb-2xl border-b border-on-primary/15">
          <div className="col-span-4 flex flex-col gap-md">
            <div>
              <span className="font-display text-headline-md tracking-widest text-on-primary block">
                SHRIVI
              </span>
              <span className="font-label text-label-sm uppercase tracking-widest text-secondary block mt-xs">
                SHRIVI by Riddhi Jewellers
              </span>
            </div>
            <p className="font-body text-body-md text-on-primary/80">
              Shine Your Way. Fine 925 sterling silver jewellery with hallmarked
              authenticity.
            </p>
            <div className="flex flex-col gap-xs pt-xs">
              <p className="font-body text-body-sm text-on-primary/85">
                WhatsApp: +91 9315369925
              </p>
              <p className="font-body text-body-sm text-on-primary/85">
                Instagram: @shrivi.jeweller
              </p>
            </div>
          </div>

          <div className="col-span-2 flex flex-col gap-sm">
            <h3 className="font-label text-label-md uppercase text-secondary tracking-widest mb-xs">
              Shop
            </h3>
            <ul className="flex flex-col gap-xs font-body text-body-sm text-on-primary/80">
              {FOOTER_COLUMNS.shop.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-on-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 flex flex-col gap-sm">
            <h3 className="font-label text-label-md uppercase text-secondary tracking-widest mb-xs">
              Customer Care
            </h3>
            <ul className="flex flex-col gap-xs font-body text-body-sm text-on-primary/80">
              {FOOTER_COLUMNS.customerCare.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-on-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 flex flex-col gap-sm">
            <h3 className="font-label text-label-md uppercase text-secondary tracking-widest mb-xs">
              About SHRIVI
            </h3>
            <ul className="flex flex-col gap-xs font-body text-body-sm text-on-primary/80">
              {FOOTER_COLUMNS.about.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-on-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 flex flex-col gap-sm">
            <h3 className="font-label text-label-md uppercase text-secondary tracking-widest mb-xs">
              Policies
            </h3>
            <ul className="flex flex-col gap-xs font-body text-body-sm text-on-primary/80">
              {FOOTER_COLUMNS.policies.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-on-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Mobile Compact Footer */}
        <div className="md:hidden flex flex-col gap-lg pb-lg border-b border-on-primary/15">
          <div>
            <span className="font-display text-headline-sm tracking-widest block">
              SHRIVI
            </span>
            <span className="font-label text-label-sm text-secondary uppercase block mt-xs">
              SHRIVI by Riddhi Jewellers · Shine Your Way.
            </span>
          </div>
          <div className="grid grid-cols-2 gap-lg text-body-sm text-on-primary/80">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm uppercase text-secondary mb-xs">
                Shop
              </span>
              {FOOTER_COLUMNS.shop.slice(0, 4).map((link) => (
                <Link key={link.label} href={link.href} className="hover:text-on-primary">
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm uppercase text-secondary mb-xs">
                Care &amp; Policies
              </span>
              <Link href="/contact" className="hover:text-on-primary">
                Contact Us
              </Link>
              <Link href="/shipping" className="hover:text-on-primary">
                Shipping &amp; Returns
              </Link>
              <Link href="/privacy" className="hover:text-on-primary">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-on-primary">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Payment Badges */}
        <div className="pt-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <p className="font-body text-body-sm text-on-primary/70">
              © SHRIVI by Riddhi Jewellers. All rights reserved.
            </p>
            <p className="font-label text-label-sm text-secondary/80 uppercase tracking-wider">
              SHRIVI WEBSITE DESIGN PREVIEW · Illustrative Demo Storefront
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-sm font-label text-label-sm uppercase text-on-primary/80">
            <span className="border border-on-primary/25 px-sm py-xs rounded-sm">
              Razorpay
            </span>
            <span className="border border-on-primary/25 px-sm py-xs rounded-sm">
              UPI
            </span>
            <span className="border border-on-primary/25 px-sm py-xs rounded-sm">
              Cards
            </span>
            <span className="border border-on-primary/25 px-sm py-xs rounded-sm">
              Cash on Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
