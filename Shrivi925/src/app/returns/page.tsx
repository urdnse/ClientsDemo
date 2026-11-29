import React from "react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns & Refunds",
  description: "SHRIVI return, exchange, and refund policy overview.",
};

export default function ReturnsPage() {
  return (
    <div className="max-w-4xl mx-auto px-md md:px-2xl py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Customer Care
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Returns &amp; Refunds
        </h1>
      </div>

      <div className="flex flex-col gap-lg">
        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Return Policy
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Unworn 925 sterling silver jewellery in its original SHRIVI gift box with
            the Hallmark Certificate intact is eligible for return or exchange
            within the approved policy window.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Refund Process &amp; Exchanges
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Once the returned piece passes our quality check, refunds are processed
            to the original payment method or as store credit as requested.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            Need Assistance?
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mb-md">
            Contact our customer care team on WhatsApp (+91 9315369925) or visit our
            Contact Us page.
          </p>
          <Link
            href="/contact"
            className="inline-flex bg-primary text-on-primary hover:bg-primary-hover px-lg py-sm rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Contact Us
          </Link>
        </section>
      </div>
    </div>
  );
}
