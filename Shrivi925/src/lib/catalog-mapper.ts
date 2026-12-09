/**
 * SHRIVI Storefront Catalog Mapper & Runtime Validation
 *
 * Bridges /api/v1 backend DTOs (Product, Category) with storefront UI models,
 * enforcing active status visibility and live stock/price accuracy.
 */

import type { Category as ApiCategory, Product as ApiProduct } from "@/server/types/api";
import type { Product, StoreCategory } from "@/types";

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function isValidApiProduct(raw: unknown): raw is ApiProduct {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<ApiProduct>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    typeof candidate.slug === "string" &&
    candidate.slug.trim().length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length > 0 &&
    typeof candidate.category === "string" &&
    candidate.category.trim().length > 0 &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    candidate.price >= 0 &&
    typeof candidate.image === "string" &&
    candidate.image.trim().length > 0
  );
}

export function isValidApiCategory(raw: unknown): raw is ApiCategory {
  if (!raw || typeof raw !== "object") return false;
  const candidate = raw as Partial<ApiCategory>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.slug === "string" &&
    candidate.slug.trim().length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length > 0
  );
}

export function isPubliclyAvailableProduct(
  product: Pick<Product, "status">
): boolean {
  return product.status === "active";
}

export function isProductInStock(
  product: Pick<Product, "status" | "stock">
): boolean {
  return isPubliclyAvailableProduct(product) && (product.stock ?? 0) > 0;
}

function deriveColourTags(finishOptions: string[]): string[] {
  const tags = new Set<string>();
  for (const finish of finishOptions) {
    const lower = finish.toLowerCase();
    if (lower.includes("rose gold") || lower.includes("rose tone")) {
      tags.add("Rose Gold");
    } else if (lower.includes("gold")) {
      tags.add("Gold Plated");
    }
    if (lower.includes("oxidised")) {
      tags.add("Oxidised");
      tags.add("Silver");
    } else if (lower.includes("silver") || lower.includes("rhodium")) {
      tags.add("Silver");
    }
  }
  if (tags.size === 0) tags.add("Silver");
  return Array.from(tags);
}

function deriveOccasions(apiProduct: ApiProduct): string[] {
  const occasions = new Set<string>(["Everyday", "Gifting"]);
  const text = `${apiProduct.name} ${apiProduct.description} ${apiProduct.badge || ""}`.toLowerCase();

  if (apiProduct.category === "men" || text.includes("men's") || text.includes("mens")) {
    occasions.add("Gifts for Him");
  } else if (apiProduct.category !== "kids") {
    occasions.add("Gifts for Her");
  }

  if (apiProduct.collection === "everyday-elegance" || apiProduct.collection === "modern-essentials") {
    occasions.add("Office");
  }
  if (
    apiProduct.collection === "timeless-classics" ||
    apiProduct.collection === "statement-silver" ||
    text.includes("wedding") ||
    text.includes("couple") ||
    text.includes("vanki") ||
    text.includes("solitaire")
  ) {
    occasions.add("Wedding");
    occasions.add("Festive");
  }
  if (
    apiProduct.collection === "statement-silver" ||
    text.includes("halo") ||
    text.includes("hoops") ||
    text.includes("drop") ||
    text.includes("crescent")
  ) {
    occasions.add("Party");
  }

  return Array.from(occasions);
}

export function mapApiProductToStorefront(apiProduct: ApiProduct): Product {
  const price = Math.round(apiProduct.price);
  const originalPrice = Math.round(apiProduct.originalPrice || price);
  const hasDiscount = originalPrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : undefined;

  // Reflect active SHRIVI200 coupon threshold (minOrderValue >= 1499) consistently with server pricing
  const couponPrice = price >= 1499 ? Math.max(0, price - 200) : undefined;

  const finishOptions =
    Array.isArray(apiProduct.finishOptions) && apiProduct.finishOptions.length > 0
      ? apiProduct.finishOptions
      : ["925 Sterling Silver"];

  const gallery =
    Array.isArray(apiProduct.gallery) && apiProduct.gallery.length > 0
      ? apiProduct.gallery
      : [apiProduct.image];

  return {
    id: apiProduct.id,
    slug: apiProduct.slug,
    name: apiProduct.name,
    category: apiProduct.category,
    collection: apiProduct.collection || "timeless-classics",
    badge: apiProduct.badge,
    priceDisplay: formatInr(price),
    originalPriceDisplay: hasDiscount ? formatInr(originalPrice) : undefined,
    illustrativeAmount: price,
    originalAmount: originalPrice,
    discountPercent,
    couponPrice,
    rating: apiProduct.rating ?? 4.8,
    reviewCount: apiProduct.reviewCount ?? 0,
    image: apiProduct.image,
    secondaryImage: apiProduct.secondaryImage,
    gallery,
    description: apiProduct.description,
    finishOptions,
    sizeOptions: Array.isArray(apiProduct.sizeOptions) ? apiProduct.sizeOptions : [],
    isBestseller: Boolean(apiProduct.isBestseller),
    isNewArrival: Boolean(apiProduct.isNewArrival),
    occasions: deriveOccasions(apiProduct),
    colourTags: deriveColourTags(finishOptions),
    sku: apiProduct.sku,
    stock: typeof apiProduct.stock === "number" ? apiProduct.stock : 0,
    status: apiProduct.status,
    specifications: apiProduct.specifications,
  };
}

export function mapApiCategoryToStorefront(apiCategory: ApiCategory): StoreCategory {
  return {
    id: apiCategory.id,
    slug: apiCategory.slug,
    name: apiCategory.name,
    description: apiCategory.description,
    image: apiCategory.image,
    productCount: apiCategory.productCount ?? 0,
    isActive: Boolean(apiCategory.isActive),
  };
}

export function isPlaceholderTrackingUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const host = new URL(raw.trim()).hostname.toLowerCase();
    return (
      host === "example.com" ||
      host.endsWith(".example.com") ||
      host === "example.org" ||
      host.endsWith(".example.org") ||
      host === "example.net" ||
      host.endsWith(".example.net") ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host.endsWith(".example") ||
      host.endsWith(".invalid") ||
      host.endsWith(".test")
    );
  } catch {
    return false;
  }
}
