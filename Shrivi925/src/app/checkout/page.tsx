import React from "react";
import type { Metadata } from "next";
import { CartCheckoutClient } from "@/components/cart/CartCheckoutClient";

export const metadata: Metadata = {
  title: "Checkout | SHRIVI Luxury Jewellery",
  description: "Secure checkout for SHRIVI 925 sterling silver jewellery.",
};

export default function CheckoutPage() {
  return <CartCheckoutClient mode="checkout" />;
}
