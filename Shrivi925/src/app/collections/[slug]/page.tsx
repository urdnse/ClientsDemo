import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES } from "@/data/categories";
import { CollectionClient } from "@/components/products/CollectionClient";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return [
    { slug: "rings" },
    { slug: "earrings" },
    { slug: "necklaces" },
    { slug: "bracelets" },
    { slug: "anklets" },
    { slug: "men" },
    { slug: "kids" },
    { slug: "gifts-for-her" },
    { slug: "gifts-for-him" },
    { slug: "all" },
  ];
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  const title = cat ? `${cat.name} Collection` : "925 Sterling Silver Jewellery";
  return {
    title: `${title} | SHRIVI 925 Sterling Silver`,
    description: `Shop authentic 925 sterling silver ${cat?.name.toLowerCase() ?? "jewellery"} with BIS hallmark certification, anti-tarnish rhodium finish, and luxury gift box packaging.`,
  };
}

export default async function DynamicCollectionPage({
  params,
}: CollectionPageProps) {
  const { slug } = await params;
  const validSlugs = [
    "rings",
    "earrings",
    "necklaces",
    "bracelets",
    "anklets",
    "men",
    "kids",
    "gifts-for-her",
    "gifts-for-him",
    "all",
  ];

  if (!validSlugs.includes(slug)) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 py-16 font-body text-sm text-neutral-500">
          Loading {slug} collection...
        </div>
      }
    >
      <CollectionClient categorySlug={slug} />
    </Suspense>
  );
}
