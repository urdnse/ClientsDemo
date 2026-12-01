/**
 * SHRIVI API Request Validation Helpers
 *
 * Validates request payloads, numeric bounds, enums, and query parameters
 * before reaching database persistence services.
 */

import { Product, OrderStatus } from "../types/api";

export type ValidationResult<T> =
  | { valid: true; data: T }
  | { valid: false; status: 400; error: string };

const PRODUCT_STATUSES = ["active", "draft", "archived"] as const;
const ORDER_STATUSES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];
const DISCOUNT_TYPES = ["flat", "percentage"] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function normalizeStringArray(value: unknown, fieldName: string): ValidationResult<string[]> {
  if (!Array.isArray(value)) {
    return { valid: false, status: 400, error: `${fieldName} must be an array of strings.` };
  }
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !item.trim()) {
      return { valid: false, status: 400, error: `${fieldName} entries must be non-empty strings.` };
    }
    cleaned.push(item.trim());
  }
  return { valid: true, data: cleaned };
}

export function validateProductQueryParams(
  searchParams: URLSearchParams,
  isPrivileged: boolean
): ValidationResult<{
  category?: string;
  status?: "active" | "draft" | "archived";
  search?: string;
  page: number;
  limit: number;
}> & { authStatus?: 401 | 403 } {
  const categoryRaw = searchParams.get("category");
  const category = categoryRaw && categoryRaw.trim() ? categoryRaw.trim().slice(0, 120) : undefined;

  const searchRaw = searchParams.get("search");
  const search = searchRaw && searchRaw.trim() ? searchRaw.trim().slice(0, 120) : undefined;

  let page = 1;
  if (searchParams.has("page")) {
    const pageRaw = searchParams.get("page")?.trim() || "";
    const parsedPage = Number(pageRaw);
    if (!pageRaw || !Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > 10000) {
      return {
        valid: false,
        status: 400,
        error: "Invalid page parameter: must be a positive integer.",
      };
    }
    page = parsedPage;
  }

  let limit = 50;
  if (searchParams.has("limit")) {
    const limitRaw = searchParams.get("limit")?.trim() || "";
    const parsedLimit = Number(limitRaw);
    if (!limitRaw || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      return {
        valid: false,
        status: 400,
        error: "Invalid limit parameter: must be an integer between 1 and 100.",
      };
    }
    limit = parsedLimit;
  }

  const statusRaw = searchParams.get("status")?.trim().toLowerCase();
  if (statusRaw) {
    if (!PRODUCT_STATUSES.includes(statusRaw as (typeof PRODUCT_STATUSES)[number])) {
      return {
        valid: false,
        status: 400,
        error: `Invalid product status '${statusRaw}'. Allowed values: active, draft, archived.`,
      };
    }
  }

  if (!isPrivileged) {
    if (statusRaw && statusRaw !== "active") {
      return {
        valid: false,
        status: 400,
        error: "Non-active products require admin or staff privileges.",
      };
    }
    return {
      valid: true,
      data: {
        category,
        status: "active",
        search,
        page,
        limit,
      },
    };
  }

  return {
    valid: true,
    data: {
      category,
      status: statusRaw as "active" | "draft" | "archived" | undefined,
      search,
      page,
      limit,
    },
  };
}

export function validateProductCreateInput(body: unknown): ValidationResult<Partial<Product>> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for product creation." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 200) {
    return { valid: false, status: 400, error: "Product name must be between 2 and 200 characters." };
  }

  if (!isPositiveInt(body.price)) {
    return {
      valid: false,
      status: 400,
      error: "Product price must be a positive integer in INR.",
    };
  }

  let originalPrice = body.price;
  if (body.originalPrice !== undefined) {
    if (!isPositiveInt(body.originalPrice)) {
      return {
        valid: false,
        status: 400,
        error: "Product originalPrice must be a positive integer in INR.",
      };
    }
    if (body.originalPrice < body.price) {
      return {
        valid: false,
        status: 400,
        error: "Product originalPrice cannot be less than selling price.",
      };
    }
    originalPrice = body.originalPrice;
  }

  let stock = 0;
  if (body.stock !== undefined) {
    if (!isNonNegativeInt(body.stock)) {
      return {
        valid: false,
        status: 400,
        error: "Product stock must be a non-negative integer.",
      };
    }
    stock = body.stock;
  }

  let status: Product["status"] = "active";
  if (body.status !== undefined) {
    if (typeof body.status !== "string") {
      return { valid: false, status: 400, error: "Product status must be a string." };
    }
    const normalized = body.status.trim().toLowerCase();
    if (!PRODUCT_STATUSES.includes(normalized as (typeof PRODUCT_STATUSES)[number])) {
      return {
        valid: false,
        status: 400,
        error: "Invalid product status. Allowed values: active, draft, archived.",
      };
    }
    status = normalized as Product["status"];
  }

  let gallery: string[] | undefined;
  if (body.gallery !== undefined) {
    const res = normalizeStringArray(body.gallery, "gallery");
    if (!res.valid) return res;
    gallery = res.data;
  }

  let finishOptions: string[] | undefined;
  if (body.finishOptions !== undefined) {
    const res = normalizeStringArray(body.finishOptions, "finishOptions");
    if (!res.valid) return res;
    finishOptions = res.data;
  }

  let sizeOptions: string[] | undefined;
  if (body.sizeOptions !== undefined) {
    const res = normalizeStringArray(body.sizeOptions, "sizeOptions");
    if (!res.valid) return res;
    sizeOptions = res.data;
  }

  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().toLowerCase()
      : "rings";

  const sku =
    typeof body.sku === "string" && body.sku.trim() ? body.sku.trim().toUpperCase() : undefined;
  const slug =
    typeof body.slug === "string" && body.slug.trim() ? body.slug.trim().toLowerCase() : undefined;

  return {
    valid: true,
    data: {
      name,
      slug,
      sku,
      category,
      collection: typeof body.collection === "string" ? body.collection.trim() : undefined,
      badge: typeof body.badge === "string" ? body.badge.trim() : undefined,
      price: body.price,
      originalPrice,
      stock,
      image: typeof body.image === "string" && body.image.trim() ? body.image.trim() : undefined,
      secondaryImage:
        typeof body.secondaryImage === "string" && body.secondaryImage.trim()
          ? body.secondaryImage.trim()
          : undefined,
      gallery,
      description: typeof body.description === "string" ? body.description.trim() : undefined,
      specifications: isPlainObject(body.specifications)
        ? (body.specifications as unknown as Product["specifications"])
        : undefined,
      finishOptions,
      sizeOptions,
      status,
      isNewArrival: typeof body.isNewArrival === "boolean" ? body.isNewArrival : undefined,
      isBestseller: typeof body.isBestseller === "boolean" ? body.isBestseller : undefined,
    },
  };
}

export function validateProductUpdateInput(body: unknown): ValidationResult<Partial<Product>> {
  if (!isPlainObject(body) || Object.keys(body).length === 0) {
    return { valid: false, status: 400, error: "A non-empty JSON object is required to update a product." };
  }

  const updates: Partial<Product> = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 200) {
      return { valid: false, status: 400, error: "Product name must be between 2 and 200 characters." };
    }
    updates.name = body.name.trim();
  }

  if (body.price !== undefined) {
    if (!isPositiveInt(body.price)) {
      return { valid: false, status: 400, error: "Product price must be a positive integer in INR." };
    }
    updates.price = body.price;
  }

  if (body.originalPrice !== undefined) {
    if (!isPositiveInt(body.originalPrice)) {
      return {
        valid: false,
        status: 400,
        error: "Product originalPrice must be a positive integer in INR.",
      };
    }
    updates.originalPrice = body.originalPrice;
  }

  if (
    updates.price !== undefined &&
    updates.originalPrice !== undefined &&
    updates.originalPrice < updates.price
  ) {
    return {
      valid: false,
      status: 400,
      error: "Product originalPrice cannot be less than selling price.",
    };
  }

  if (body.stock !== undefined) {
    if (!isNonNegativeInt(body.stock)) {
      return { valid: false, status: 400, error: "Product stock must be a non-negative integer." };
    }
    updates.stock = body.stock;
  }

  if (body.status !== undefined) {
    if (typeof body.status !== "string") {
      return { valid: false, status: 400, error: "Product status must be a string." };
    }
    const normalized = body.status.trim().toLowerCase();
    if (!PRODUCT_STATUSES.includes(normalized as (typeof PRODUCT_STATUSES)[number])) {
      return {
        valid: false,
        status: 400,
        error: "Invalid product status. Allowed values: active, draft, archived.",
      };
    }
    updates.status = normalized as Product["status"];
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      return { valid: false, status: 400, error: "Product category must be a non-empty string." };
    }
    updates.category = body.category.trim().toLowerCase();
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string" || !body.description.trim()) {
      return { valid: false, status: 400, error: "Product description must be a non-empty string." };
    }
    updates.description = body.description.trim();
  }

  if (body.image !== undefined) {
    if (typeof body.image !== "string" || !body.image.trim()) {
      return { valid: false, status: 400, error: "Product image must be a non-empty string." };
    }
    updates.image = body.image.trim();
  }

  if (body.secondaryImage !== undefined) {
    updates.secondaryImage =
      typeof body.secondaryImage === "string" && body.secondaryImage.trim()
        ? body.secondaryImage.trim()
        : undefined;
  }

  if (body.badge !== undefined) {
    updates.badge = typeof body.badge === "string" && body.badge.trim() ? body.badge.trim() : undefined;
  }

  if (body.collection !== undefined) {
    updates.collection =
      typeof body.collection === "string" && body.collection.trim() ? body.collection.trim() : undefined;
  }

  if (body.gallery !== undefined) {
    const res = normalizeStringArray(body.gallery, "gallery");
    if (!res.valid) return res;
    updates.gallery = res.data;
  }

  if (body.finishOptions !== undefined) {
    const res = normalizeStringArray(body.finishOptions, "finishOptions");
    if (!res.valid) return res;
    updates.finishOptions = res.data;
  }

  if (body.sizeOptions !== undefined) {
    const res = normalizeStringArray(body.sizeOptions, "sizeOptions");
    if (!res.valid) return res;
    updates.sizeOptions = res.data;
  }

  if (body.specifications !== undefined) {
    if (!isPlainObject(body.specifications)) {
      return { valid: false, status: 400, error: "specifications must be an object." };
    }
    updates.specifications = body.specifications as unknown as Product["specifications"];
  }

  if (body.isNewArrival !== undefined) {
    if (typeof body.isNewArrival !== "boolean") {
      return { valid: false, status: 400, error: "isNewArrival must be a boolean." };
    }
    updates.isNewArrival = body.isNewArrival;
  }

  if (body.isBestseller !== undefined) {
    if (typeof body.isBestseller !== "boolean") {
      return { valid: false, status: 400, error: "isBestseller must be a boolean." };
    }
    updates.isBestseller = body.isBestseller;
  }

  return { valid: true, data: updates };
}

export function validateInventoryAdjustmentInput(body: unknown): ValidationResult<{
  productId: string;
  newStock: number;
  reason?: string;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for inventory adjustment." };
  }

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  if (!productId || productId.length > 120) {
    return { valid: false, status: 400, error: "Valid productId is required." };
  }

  if (!isNonNegativeInt(body.newStock)) {
    return {
      valid: false,
      status: 400,
      error: "newStock must be a non-negative integer.",
    };
  }

  const reason =
    typeof body.reason === "string" && body.reason.trim()
      ? body.reason.trim().slice(0, 200)
      : undefined;

  return {
    valid: true,
    data: {
      productId,
      newStock: body.newStock,
      reason,
    },
  };
}

export function validateOrderStatusUpdateInput(body: unknown): ValidationResult<{
  status: OrderStatus;
  courier?: { name: string; trackingNumber: string; trackingUrl?: string };
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for order update." };
  }

  const statusRaw = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
  if (!ORDER_STATUSES.includes(statusRaw as OrderStatus)) {
    return {
      valid: false,
      status: 400,
      error:
        "Invalid order status. Allowed values: pending, confirmed, processing, shipped, delivered, cancelled.",
    };
  }

  let courier: { name: string; trackingNumber: string; trackingUrl?: string } | undefined;
  if (body.courier !== undefined && body.courier !== null) {
    if (!isPlainObject(body.courier)) {
      return { valid: false, status: 400, error: "courier must be an object." };
    }
    const name = typeof body.courier.name === "string" ? body.courier.name.trim() : "";
    const trackingNumber =
      typeof body.courier.trackingNumber === "string" ? body.courier.trackingNumber.trim() : "";
    const trackingUrl =
      typeof body.courier.trackingUrl === "string" ? body.courier.trackingUrl.trim() : undefined;

    if (!name || !trackingNumber) {
      return {
        valid: false,
        status: 400,
        error: "courier.name and courier.trackingNumber are required when updating courier details.",
      };
    }

    if (trackingUrl) {
      try {
        const parsed = new URL(trackingUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          return { valid: false, status: 400, error: "courier.trackingUrl must use http or https." };
        }
      } catch {
        return { valid: false, status: 400, error: "courier.trackingUrl must be a valid URL." };
      }
    }

    courier = { name, trackingNumber, trackingUrl };
  }

  return {
    valid: true,
    data: {
      status: statusRaw as OrderStatus,
      courier,
    },
  };
}

export function validateCouponValidationInput(body: unknown): ValidationResult<{
  code: string;
  subtotal: number;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for coupon validation." };
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code || code.length > 64) {
    return { valid: false, status: 400, error: "Valid coupon code is required." };
  }

  if (
    typeof body.subtotal !== "number" ||
    !Number.isFinite(body.subtotal) ||
    body.subtotal < 0
  ) {
    return {
      valid: false,
      status: 400,
      error: "subtotal must be a finite non-negative number.",
    };
  }

  return {
    valid: true,
    data: {
      code,
      subtotal: body.subtotal,
    },
  };
}

export function validateCouponDefinitionInput(body: unknown): ValidationResult<{
  code: string;
  discountType: "flat" | "percentage";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  isActive: boolean;
  validUntil: string;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for coupon." };
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return {
      valid: false,
      status: 400,
      error: "Coupon code must be 3-32 alphanumeric characters (dashes/underscores allowed).",
    };
  }

  const discountType =
    typeof body.discountType === "string" ? body.discountType.trim().toLowerCase() : "";
  if (!DISCOUNT_TYPES.includes(discountType as (typeof DISCOUNT_TYPES)[number])) {
    return {
      valid: false,
      status: 400,
      error: "discountType must be 'flat' or 'percentage'.",
    };
  }

  if (!isPositiveInt(body.discountValue)) {
    return {
      valid: false,
      status: 400,
      error: "discountValue must be a positive integer.",
    };
  }

  if (discountType === "percentage" && body.discountValue > 100) {
    return {
      valid: false,
      status: 400,
      error: "Percentage discountValue cannot exceed 100.",
    };
  }

  const minOrderValue = body.minOrderValue ?? 0;
  if (!isNonNegativeInt(minOrderValue)) {
    return {
      valid: false,
      status: 400,
      error: "minOrderValue must be a non-negative integer.",
    };
  }

  let maxDiscount: number | undefined;
  if (body.maxDiscount !== undefined && body.maxDiscount !== null) {
    if (!isPositiveInt(body.maxDiscount)) {
      return { valid: false, status: 400, error: "maxDiscount must be a positive integer." };
    }
    maxDiscount = body.maxDiscount;
  }

  const validUntilRaw = typeof body.validUntil === "string" ? body.validUntil.trim() : "";
  const validUntilDate = new Date(validUntilRaw);
  if (!validUntilRaw || Number.isNaN(validUntilDate.getTime())) {
    return { valid: false, status: 400, error: "validUntil must be a valid ISO date string." };
  }

  return {
    valid: true,
    data: {
      code,
      discountType: discountType as "flat" | "percentage",
      discountValue: body.discountValue,
      minOrderValue,
      maxDiscount,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
      validUntil: validUntilDate.toISOString(),
    },
  };
}
