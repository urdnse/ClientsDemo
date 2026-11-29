import React from "react";
import type { Metadata } from "next";
import { CartCheckoutClient } from "@/components/cart/CartCheckoutClient";

export const metadata: Metadata = {
  title: "Shopping Bag | SHRIVI Luxury Jewellery",
  description: "Review your SHRIVI 925 sterling silver shopping bag.",
};

export default function CartPage() {
  return <CartCheckoutClient mode="cart" />;
}
