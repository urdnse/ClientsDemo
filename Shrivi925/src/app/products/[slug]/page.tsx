import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductService } from "@/server/services/productService";
import { toPublicProductDto } from "@/server/services/silverPricingService";
import {
  isPubliclyAvailableProduct,
  isValidApiProduct,
  mapApiProductToStorefront,
} from "@/lib/catalog-mapper";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

async function fetchActiveProduct(slug: string) {
  const apiProduct = await ProductService.getProduct(slug);
  if (!apiProduct || !isValidApiProduct(apiProduct)) {
    return null;
  }
  const mapped = mapApiProductToStorefront(toPublicProductDto(apiProduct));
  if (!isPubliclyAvailableProduct(mapped)) {
    return null;
  }
  return mapped;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchActiveProduct(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.name,
    description: product.description,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await fetchActiveProduct(slug);
  if (!product) {
    notFound();
  }
  return <ProductDetailClient product={product} />;
}
