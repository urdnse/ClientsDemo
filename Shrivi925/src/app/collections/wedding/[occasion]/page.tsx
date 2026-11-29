import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WEDDING_CATEGORIES } from "@/data/categories";
import { CollectionClient } from "@/components/products/CollectionClient";

interface WeddingOccasionPageProps {
  params: Promise<{ occasion: string }>;
}

const VALID_OCCASIONS = [
  "haldi",
  "sangeet",
  "mehndi",
  "gifts-for-bride",
  "gifts-for-groom",
  "couple-gifts",
];

export async function generateStaticParams() {
  return VALID_OCCASIONS.map((occasion) => ({ occasion }));
}

export async function generateMetadata({
  params,
}: WeddingOccasionPageProps): Promise<Metadata> {
  const { occasion } = await params;
  const item = WEDDING_CATEGORIES.find((c) => c.id === occasion);
  const title = item ? item.title : "Wedding Jewellery";
  const desc = item ? item.description : "Shop pure 925 sterling silver wedding jewellery.";

  return {
    title: `${title} | SHRIVI The Wedding Season Edit`,
    description: `${desc} Authenticated 925 Sterling Silver with BIS hallmark certification, anti-tarnish rhodium plating, and luxury packaging.`,
  };
}

export default async function DynamicWeddingOccasionPage({
  params,
}: WeddingOccasionPageProps) {
  const { occasion } = await params;

  if (!VALID_OCCASIONS.includes(occasion)) {
    notFound();
  }

  const categoryItem = WEDDING_CATEGORIES.find((c) => c.id === occasion);

  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 py-16 font-body text-sm text-neutral-500">
          Loading {categoryItem?.title || occasion} collection...
        </div>
      }
    >
      <CollectionClient
        weddingOccasion={occasion}
        customTitle={categoryItem ? `${categoryItem.title} Collection` : undefined}
        customDescription={categoryItem?.description}
      />
    </Suspense>
  );
}
