import { DecantSizeLabel, Product, formatINR } from "@/data/products";

export const WHATSAPP_BUSINESS_NUMBER = "918125945753";
export const FALLBACK_SITE_ORIGIN = "https://decantshop.bringx.bond";

export interface WhatsAppCartItem {
  productId: string;
  size: DecantSizeLabel;
  quantity: number;
}

export function getSiteOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return FALLBACK_SITE_ORIGIN;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildProductCardEnquiryUrl(product: Product): string {
  const defaultVariant = product.sizes[0];
  const productUrl = `${getSiteOrigin()}/product/${product.slug}`;

  const lines = [
    "Hello Decant Shop!",
    "",
    "I'm interested in:",
    `Perfume: ${product.name}`,
  ];

  if (defaultVariant) {
    lines.push(`Size: ${defaultVariant.label.toUpperCase()}`);
    lines.push(`Price: ${formatINR(defaultVariant.price)}`);
  }

  lines.push(
    "",
    "Please share more details about this perfume.",
    "",
    `Product Link: ${productUrl}`,
    "",
    "Thank you!"
  );

  return buildWhatsAppUrl(lines.join("\n"));
}

export function buildProductDetailEnquiryUrl(
  product: Product,
  selectedSize: DecantSizeLabel,
  price: number
): string {
  const productUrl = `${getSiteOrigin()}/product/${product.slug}`;

  const message = [
    "Hello Decant Shop!",
    "",
    "I would like to enquire about:",
    `Perfume: ${product.name}`,
    `Size: ${selectedSize.toUpperCase()}`,
    `Price: ${formatINR(price)}`,
    "",
    "Is this variant available?",
    "",
    `Product Link: ${productUrl}`,
    "",
    "Thank you!",
  ].join("\n");

  return buildWhatsAppUrl(message);
}

export function buildCartEnquiryUrl(
  cart: WhatsAppCartItem[],
  products: Product[],
  total: number
): string {
  const itemBlocks = cart
    .map((item, index) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant =
        product.sizes.find((s) => s.label === item.size) ?? product.sizes[0];
      const unitPrice = variant?.price ?? 0;

      return [
        `${index + 1}. ${product.name}`,
        `   Size: ${item.size.toUpperCase()}`,
        `   Quantity: ${item.quantity}`,
        `   Price: ${formatINR(unitPrice)}${item.quantity > 1 ? " each" : ""}`,
      ].join("\n");
    })
    .filter((block): block is string => Boolean(block));

  const message = [
    "Hello Decant Shop!",
    "",
    "I would like to enquire about these products:",
    "",
    itemBlocks.join("\n\n"),
    "",
    `Total: ${formatINR(total)}`,
    "",
    "Please confirm availability and ordering details.",
    "",
    "Thank you!",
  ].join("\n");

  return buildWhatsAppUrl(message);
}

export function buildGeneralEnquiryUrl(): string {
  const message = [
    "Hello Decant Shop!",
    "",
    "I would like to know more about your perfume collection and decant sizes.",
    "",
    "Please assist me.",
    "",
    "Thank you!",
  ].join("\n");

  return buildWhatsAppUrl(message);
}
