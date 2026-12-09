import React from "react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping & Delivery",
  description: "SHRIVI shipping, packaging, and order tracking information.",
};

export default function ShippingPage() {
  return (
    <div className="max-w-4xl mx-auto px-md md:px-2xl py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Customer Care
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Shipping &amp; Delivery
        </h1>
      </div>

      <div className="flex flex-col gap-lg">
        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Shipping Policy
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            SHRIVI provides complimentary insured delivery across India on checkout orders, including Cash on Delivery (COD) for serviceable pin codes.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Order Processing &amp; Packaging
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Every order undergoes a quality inspection and is packed in SHRIVI&apos;s
            signature burgundy gift box along with your 925 Hallmark Certificate.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Order Tracking
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mb-md">
            Once dispatched, courier name, tracking number, and live tracking links are published directly on your order details page.
          </p>
          <Link
            href="/track-order"
            className="inline-flex bg-primary text-on-primary hover:bg-primary-hover px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Track Your Order
          </Link>
        </section>
      </div>
    </div>
  );
}
