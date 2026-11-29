import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CollectionClient } from "@/components/products/CollectionClient";

export const metadata: Metadata = {
  title: "925 Sterling Silver Collection",
  description: "Explore SHRIVI's curated 925 sterling silver jewellery collections.",
};

export default function CollectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-md md:px-2xl py-2xl font-body text-body-md text-on-surface-variant">
          Loading collection...
        </div>
      }
    >
      <CollectionClient />
    </Suspense>
  );
}
