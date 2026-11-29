import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SearchClient } from "@/components/products/SearchClient";

export const metadata: Metadata = {
  title: "Search Jewellery",
  description: "Search SHRIVI 925 sterling silver jewellery.",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-md md:px-2xl py-2xl font-body text-body-md text-on-surface-variant">
          Searching catalogue...
        </div>
      }
    >
      <SearchClient />
    </Suspense>
  );
}
