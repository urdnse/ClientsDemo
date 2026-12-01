import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductService } from "@/server/services/productService";
import { CollectionClient } from "@/components/products/CollectionClient";

export const dynamic = "force-dynamic";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

const SPECIAL_COLLECTION_META: Record<
  string,
  { title: string; description: string }
> = {
  all: {
    title: "All 925 Silver Jewellery",
    description:
      "Shop authentic 925 sterling silver jewellery with BIS hallmark certification, anti-tarnish rhodium finish, and luxury gift box packaging.",
  },
  "gifts-for-her": {
    title: "Wedding Gifts for Her",
    description:
      "Handcrafted solitaires, pendants, and drops presented in luxury gift packaging.",
  },
  "gifts-for-him": {
    title: "Wedding Gifts for Him",
    description:
      "Masculine 925 silver chains, signet crest rings, and textured cuffs for the groom.",
  },
};

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const special = SPECIAL_COLLECTION_META[slug];
  if (special) {
    return {
      title: `${special.title} | SHRIVI 925 Sterling Silver`,
      description: special.description,
    };
  }

  const categories = await ProductService.listCategories();
  const cat = categories.find((c) => c.slug === slug && c.isActive);
  const title = cat ? `${cat.name} Collection` : "925 Sterling Silver Jewellery";
  return {
    title: `${title} | SHRIVI 925 Sterling Silver`,
    description:
      cat?.description ||
      `Shop authentic 925 sterling silver ${cat?.name.toLowerCase() ?? "jewellery"} with BIS hallmark certification, anti-tarnish rhodium finish, and luxury gift box packaging.`,
  };
}

export default async function DynamicCollectionPage({
  params,
}: CollectionPageProps) {
  const { slug } = await params;
  const special = SPECIAL_COLLECTION_META[slug];

  let matchedCategory: { name: string; description: string } | undefined;
  if (!special) {
    const categories = await ProductService.listCategories();
    const found = categories.find((c) => c.slug === slug && c.isActive);
    if (!found) {
      notFound();
    }
    matchedCategory = { name: found.name, description: found.description };
  }

  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 py-16 font-body text-sm text-neutral-500">
          Loading {matchedCategory?.name || slug} collection...
        </div>
      }
    >
      <CollectionClient
        categorySlug={slug}
        customTitle={special?.title || matchedCategory?.name}
        customDescription={special?.description || matchedCategory?.description}
      />
    </Suspense>
  );
}
