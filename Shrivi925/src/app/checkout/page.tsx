import React from "react";
import type { Metadata } from "next";
import { CartCheckoutClient } from "@/components/cart/CartCheckoutClient";

export const metadata: Metadata = {
  title: "Checkout Preview",
  description: "SHRIVI Checkout UI Preview — no live payments or orders are processed.",
};

export default function CheckoutPage() {
  return <CartCheckoutClient mode="checkout" />;
}
