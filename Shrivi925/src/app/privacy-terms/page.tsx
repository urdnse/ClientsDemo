import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy & Terms",
  description: "SHRIVI by Riddhi Jewellers Privacy Policy and Terms & Conditions.",
};

export default function PrivacyTermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-md md:px-2xl py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Legal &amp; Governance
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Privacy Policy &amp; Terms
        </h1>
      </div>

      <div className="flex flex-col gap-lg">
        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            1. Privacy Policy
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            SHRIVI by Riddhi Jewellers respects your privacy. In this design
            confirmation preview, no personal customer data is transmitted to a
            backend server or stored permanently. Final production privacy policies
            will be published before launch.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            2. Terms &amp; Conditions
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            All product imagery, prices (`₹X,XXX (Illustrative)`), and order flows
            shown on this preview website are for client design confirmation only and
            do not constitute an offer for sale.
          </p>
        </section>

        <section className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl">
          <h2 className="font-headline text-headline-sm text-on-surface mb-sm">
            3. Contact for Legal Inquiries
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            SHRIVI by Riddhi Jewellers · WhatsApp: +91 9315369925 · Instagram:
            @shrivi.jeweller
          </p>
        </section>
      </div>
    </div>
  );
}
