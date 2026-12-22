import { Product } from "@/types";

export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export interface ProductAccordionItem {
  id: string;
  title: string;
  content: string;
}

export function isValidIndianPincode(raw: string): boolean {
  return INDIAN_PINCODE_REGEX.test(raw.trim());
}

/**
 * Normalizes a specification value so placeholder/blank entries are treated as unverified.
 */
function cleanSpecValue(raw?: string | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower === "n/a" ||
    lower === "na" ||
    lower === "tbd" ||
    lower === "unverified" ||
    lower === "pending" ||
    lower === "unknown" ||
    lower === "-"
  ) {
    return null;
  }
  return trimmed;
}

export function getVerifiedPurityBadge(product: Pick<Product, "specifications">): {
  title: string;
  subtitle: string;
} {
  const purity = cleanSpecValue(product.specifications?.purity);
  const metal = cleanSpecValue(product.specifications?.metal);
  if (purity && metal) {
    return { title: purity, subtitle: metal };
  }
  if (purity) {
    return { title: purity, subtitle: "Verified Purity" };
  }
  if (metal) {
    return { title: metal, subtitle: "Listed Material" };
  }
  return {
    title: "Quality Checked",
    subtitle: "SHRIVI Studio",
  };
}

/**
 * Builds Product Detail Page accordions strictly from verified product specifications.
 * Never makes blanket claims about 925 purity, rhodium plating, AAA+ stones,
 * or BIS hallmark certification unless explicitly present in product.specifications.
 */
export function buildProductAccordions(
  product: Pick<Product, "sku" | "description" | "specifications">
): ProductAccordionItem[] {
  const metal = cleanSpecValue(product.specifications?.metal);
  const purity = cleanSpecValue(product.specifications?.purity);
  const plating = cleanSpecValue(product.specifications?.plating);
  const stone = cleanSpecValue(product.specifications?.stone);
  const weight = cleanSpecValue(product.specifications?.weight);
  const hallmark = cleanSpecValue(product.specifications?.hallmark);
  const sku = cleanSpecValue(product.sku);

  const detailLines: string[] = [];
  if (metal) detailLines.push(`Material: ${metal}.`);
  if (purity) detailLines.push(`Purity: ${purity}.`);
  if (plating) detailLines.push(`Finish / Plating: ${plating}.`);
  if (stone) detailLines.push(`Stone / Accent: ${stone}.`);

  const detailsContent =
    detailLines.length > 0
      ? detailLines.join(" ")
      : "Material and finish specifications for this piece are currently being verified by SHRIVI Studio. Please reach out to our team if you need exact composition details before ordering.";

  const specBullets = [
    metal ? `• Metal: ${metal}` : null,
    purity ? `• Purity: ${purity}` : null,
    plating ? `• Plating / Finish: ${plating}` : null,
    stone ? `• Stone: ${stone}` : null,
    weight ? `• Weight: ${weight}` : null,
    hallmark ? `• Hallmark: ${hallmark}` : null,
    sku ? `• SKU: ${sku}` : null,
  ].filter((line): line is string => Boolean(line));

  const specContent =
    specBullets.length > 0
      ? specBullets.join("\n")
      : "• Detailed specifications are currently being updated by SHRIVI Studio.";

  const hasCertificationDetail = Boolean(hallmark || (purity && /bis|hallmark/i.test(purity)));
  const packagingContent = hasCertificationDetail
    ? `Shipped in protective SHRIVI presentation packaging.${
        hallmark ? ` Hallmark / certification listed: ${hallmark}.` : " Applicable purity documentation is included as listed in the product specifications."
      }`
    : "Shipped in protective SHRIVI presentation packaging. Specific hallmarking or certification details are only included where verified and listed in the product specifications.";

  const careContent =
    "To preserve the appearance of your jewellery, avoid direct exposure to perfumes, sanitizers, chlorine, and harsh chemicals. Gently wipe with a soft dry cloth after each wear and store in an airtight pouch.";

  return [
    {
      id: "details",
      title: "Product Details & Materials",
      content: detailsContent,
    },
    {
      id: "specifications",
      title: "Specifications & Craft Details",
      content: specContent,
    },
    {
      id: "packaging",
      title: "Packaging & Documentation",
      content: packagingContent,
    },
    {
      id: "care",
      title: "Care & Maintenance",
      content: careContent,
    },
  ];
}
