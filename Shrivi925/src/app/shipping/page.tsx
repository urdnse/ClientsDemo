import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping & Delivery",
  description: "SHRIVI shipping, packaging, and worldwide delivery information.",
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
            SHRIVI offers tracked domestic delivery across India—including Cash on
            Delivery (COD) for eligible pin codes—as well as worldwide delivery.
            Exact transit timelines and shipping rates will be finalized prior to
            production launch.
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
            Order Tracking Instructions
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Once dispatched, tracking updates are available inside My Orders in your
            SHRIVI account and via WhatsApp/email notifications.
          </p>
        </section>
      </div>
    </div>
  );
}
