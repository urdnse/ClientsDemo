import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Order Confirmation Preview",
  description: "Illustrative order confirmation screen for SHRIVI design preview.",
};

export default function OrderConfirmationPage() {
  return (
    <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl">
      <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl text-center flex flex-col items-center gap-md">
        <CheckCircle2 className="w-12 h-12 text-success" strokeWidth={1.5} />
        <span className="font-label text-label-md uppercase tracking-widest text-primary">
          Design Preview · Sample Confirmation
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Your SHRIVI Order Is Confirmed
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-lg">
          This is an illustrative order confirmation preview for design approval. No
          payment was charged and no real order was created.
        </p>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-md text-left border-y border-outline py-lg my-sm">
          <div>
            <h2 className="font-label text-label-md uppercase text-primary mb-xs">
              Delivery &amp; Payment
            </h2>
            <p className="font-body text-body-sm text-on-surface">
              Ananya Sharma · Jaipur, Rajasthan 302001
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              Payment: Cash on Delivery (Preview)
            </p>
          </div>
          <div>
            <h2 className="font-label text-label-md uppercase text-primary mb-xs">
              Order Summary
            </h2>
            <p className="font-body text-body-sm text-on-surface tabular-nums">
              Reference: #SHR-2026-1042 (Sample)
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums mt-xs">
              Estimated Total: ₹X,XXX (Illustrative)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
          <Link
            href="/account/orders/SHR-2026-1042"
            className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            View Order Details
          </Link>
          <Link
            href="/collections"
            className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
