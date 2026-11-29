import React from "react";
import type { Metadata } from "next";
import { HomepageClient } from "@/components/homepage/HomepageClient";

export const metadata: Metadata = {
  title: "SHRIVI — 925 Sterling Silver Jewellery | Grand Festive Sale",
  description:
    "Shop authentic 925 sterling silver jewellery at SHRIVI by Riddhi Jewellers. Discover rings, earrings, necklaces, bracelets, and luxury gifts with certified BIS Hallmark.",
};

export default function HomePage() {
  return <HomepageClient />;
}
