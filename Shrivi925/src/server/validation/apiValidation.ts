/**
 * SHRIVI API Request Validation Helpers
 *
 * Validates request payloads, numeric bounds, enums, and query parameters
 * before reaching database persistence services.
 */

import {
  ALLOWED_UPLOAD_MIME_TYPES,
  getConfiguredCloudinaryCloudName,
  MAX_UPLOAD_FILE_SIZE_BYTES,
  resolveUploadFolder,
  type AllowedUploadFolder,
} from "../security/cloudinary";
import {
  normalizeDecimalRateNumber,
  parsePositiveDecimalToScaledBigInt,
} from "../services/silverPricingService";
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

function hasControlCharacters(value: string): boolean {
  return /[\u0000-\u001F\u007F]/.test(value);
}

function validateSafeTrackingUrl(rawUrl: unknown): ValidationResult<string | undefined> {
  if (rawUrl === undefined || rawUrl === null) {
    return { valid: true, data: undefined };
  }
  if (typeof rawUrl !== "string") {
    return { valid: false, status: 400, error: "courier.trackingUrl must be a string." };
  }
  if (hasControlCharacters(rawUrl)) {
    return {
      valid: false,
      status: 400,
      error: "courier.trackingUrl contains invalid control characters.",
    };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: true, data: undefined };
  }
  if (trimmed.length > 500) {
    return {
      valid: false,
      status: 400,
      error: "courier.trackingUrl cannot exceed 500 characters.",
    };
  }
  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      status: 400,
      error: "courier.trackingUrl cannot contain spaces.",
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, status: 400, error: "courier.trackingUrl must be a valid URL." };
  }
  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      status: 400,
      error: "courier.trackingUrl must use https:// (insecure or script schemes are not allowed).",
    };
  }
  if (!parsed.hostname || !parsed.hostname.includes(".") || parsed.username || parsed.password) {
    return {
      valid: false,
      status: 400,
      error: "courier.trackingUrl must reference a valid HTTPS domain without embedded credentials.",
    };
  }
  return { valid: true, data: parsed.toString() };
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

  let image: string | undefined;
  if (body.image !== undefined) {
    const imgCheck = validateSafeImageUrl(body.image, "image");
    if (!imgCheck.valid) return imgCheck;
    image = imgCheck.data;
  }

  let secondaryImage: string | undefined;
  if (body.secondaryImage !== undefined && body.secondaryImage !== null && body.secondaryImage !== "") {
    const secCheck = validateSafeImageUrl(body.secondaryImage, "secondaryImage");
    if (!secCheck.valid) return secCheck;
    secondaryImage = secCheck.data;
  }

  let gallery: string[] | undefined;
  if (body.gallery !== undefined) {
    const res = normalizeStringArray(body.gallery, "gallery");
    if (!res.valid) return res;
    const validatedGallery: string[] = [];
    for (const item of res.data) {
      const check = validateSafeImageUrl(item, "gallery");
      if (!check.valid) return check;
      validatedGallery.push(check.data);
    }
    gallery = validatedGallery;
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

  let matchSilverPrice = false;
  if (body.matchSilverPrice !== undefined) {
    if (typeof body.matchSilverPrice !== "boolean") {
      return { valid: false, status: 400, error: "matchSilverPrice must be a boolean." };
    }
    matchSilverPrice = body.matchSilverPrice;
  }

  let referenceSilverRate: number | null | undefined;
  if (body.referenceSilverRate !== undefined) {
    if (body.referenceSilverRate === null || body.referenceSilverRate === "") {
      referenceSilverRate = null;
    } else {
      const scaled = parsePositiveDecimalToScaledBigInt(body.referenceSilverRate as number | string);
      const normalized = normalizeDecimalRateNumber(body.referenceSilverRate as number | string);
      if (scaled === null || normalized === null || normalized > 10_000_000) {
        return {
          valid: false,
          status: 400,
          error: "referenceSilverRate must be a positive decimal (up to 2 decimal places).",
        };
      }
      referenceSilverRate = normalized;
    }
  }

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
      defaultPrice: body.price,
      originalPrice,
      matchSilverPrice,
      referenceSilverRate,
      stock,
      image,
      secondaryImage,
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

  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || !/^[a-z0-9-]{2,200}$/.test(body.slug.trim().toLowerCase())) {
      return { valid: false, status: 400, error: "Product slug must contain lowercase letters, numbers, and hyphens." };
    }
    updates.slug = body.slug.trim().toLowerCase();
  }

  if (body.sku !== undefined) {
    if (typeof body.sku !== "string" || body.sku.trim().length < 2 || body.sku.trim().length > 80) {
      return { valid: false, status: 400, error: "Product SKU must be between 2 and 80 characters." };
    }
    updates.sku = body.sku.trim().toUpperCase();
  }

  if (body.price !== undefined) {
    if (!isPositiveInt(body.price)) {
      return { valid: false, status: 400, error: "Product price must be a positive integer in INR." };
    }
    updates.price = body.price;
    updates.defaultPrice = body.price;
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
    const imgCheck = validateSafeImageUrl(body.image, "image");
    if (!imgCheck.valid) return imgCheck;
    updates.image = imgCheck.data;
  }

  if (body.secondaryImage !== undefined) {
    if (body.secondaryImage === null || body.secondaryImage === "") {
      updates.secondaryImage = undefined;
    } else {
      const secCheck = validateSafeImageUrl(body.secondaryImage, "secondaryImage");
      if (!secCheck.valid) return secCheck;
      updates.secondaryImage = secCheck.data;
    }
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
    const validatedGallery: string[] = [];
    for (const item of res.data) {
      const check = validateSafeImageUrl(item, "gallery");
      if (!check.valid) return check;
      validatedGallery.push(check.data);
    }
    updates.gallery = validatedGallery;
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

  if (body.matchSilverPrice !== undefined) {
    if (typeof body.matchSilverPrice !== "boolean") {
      return { valid: false, status: 400, error: "matchSilverPrice must be a boolean." };
    }
    updates.matchSilverPrice = body.matchSilverPrice;
  }

  if (body.referenceSilverRate !== undefined) {
    if (body.referenceSilverRate === null || body.referenceSilverRate === "") {
      updates.referenceSilverRate = null;
    } else {
      const scaled = parsePositiveDecimalToScaledBigInt(body.referenceSilverRate as number | string);
      const normalized = normalizeDecimalRateNumber(body.referenceSilverRate as number | string);
      if (scaled === null || normalized === null || normalized > 10_000_000) {
        return {
          valid: false,
          status: 400,
          error: "referenceSilverRate must be a positive decimal (up to 2 decimal places).",
        };
      }
      updates.referenceSilverRate = normalized;
    }
  }

  return { valid: true, data: updates };
}

export function validateSilverRateUpdateInput(body: unknown): ValidationResult<{
  rate: number;
  purity: string;
  unit: string;
  source: string;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for silver market rate update." };
  }

  const rawRate = body.rate as number | string | undefined;
  const scaled = parsePositiveDecimalToScaledBigInt(rawRate);
  const rate = normalizeDecimalRateNumber(rawRate);
  if (scaled === null || rate === null || rate > 10_000_000) {
    return {
      valid: false,
      status: 400,
      error: "Silver rate must be a positive number with up to 2 decimal places.",
    };
  }

  const purity = typeof body.purity === "string" ? body.purity.trim() : "925";
  if (!purity || purity.length > 40 || hasControlCharacters(purity)) {
    return {
      valid: false,
      status: 400,
      error: "Silver purity must be a valid label (1-40 characters).",
    };
  }

  const unit = typeof body.unit === "string" ? body.unit.trim() : "INR_PER_10G";
  if (!unit || unit.length > 40 || hasControlCharacters(unit)) {
    return {
      valid: false,
      status: 400,
      error: "Rate unit must be a valid label (1-40 characters).",
    };
  }

  const source = typeof body.source === "string" ? body.source.trim() : "Manual Admin Entry";
  if (!source || source.length > 120 || hasControlCharacters(source)) {
    return {
      valid: false,
      status: 400,
      error: "Rate source must be between 1 and 120 characters.",
    };
  }

  return {
    valid: true,
    data: { rate, purity, unit, source },
  };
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

export function validateOrderListQuery(searchParams: URLSearchParams): ValidationResult<{
  statuses?: OrderStatus[];
  search?: string;
  page?: number;
  limit?: number;
}> {
  let statuses: OrderStatus[] | undefined;
  const statusRaw = searchParams.get("status");
  if (statusRaw !== null) {
    const normalized = statusRaw.trim().toLowerCase();
    if (normalized && normalized !== "all") {
      if (normalized === "needs_dispatch") {
        statuses = ["pending", "confirmed", "processing"];
      } else {
        const parts = normalized
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parts.length === 0) {
          return {
            valid: false,
            status: 400,
            error: "Invalid status filter value.",
          };
        }
        const unique = new Set<OrderStatus>();
        for (const part of parts) {
          if (!ORDER_STATUSES.includes(part as OrderStatus)) {
            return {
              valid: false,
              status: 400,
              error:
                "Invalid order status filter. Allowed values: pending, confirmed, processing, shipped, delivered, cancelled, needs_dispatch, all.",
            };
          }
          unique.add(part as OrderStatus);
        }
        statuses = Array.from(unique);
      }
    }
  }

  let search: string | undefined;
  if (searchParams.has("search")) {
    const searchRaw = searchParams.get("search") || "";
    if (hasControlCharacters(searchRaw)) {
      return {
        valid: false,
        status: 400,
        error: "search query contains invalid control characters.",
      };
    }
    const trimmedSearch = searchRaw.trim();
    if (trimmedSearch) {
      search = trimmedSearch.slice(0, 100);
    }
  }

  let page: number | undefined;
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

  let limit: number | undefined;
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

  return {
    valid: true,
    data: {
      statuses,
      search,
      page,
      limit,
    },
  };
}

export function validateOrderStatusUpdateInput(body: unknown): ValidationResult<{
  status?: OrderStatus;
  courier?: { name: string; trackingNumber: string; trackingUrl?: string };
  clearTrackingUrl?: boolean;
  clearTracking?: boolean;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for order update." };
  }

  let status: OrderStatus | undefined;
  if (body.status !== undefined && body.status !== null) {
    const statusRaw = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
    if (!ORDER_STATUSES.includes(statusRaw as OrderStatus)) {
      return {
        valid: false,
        status: 400,
        error:
          "Invalid order status. Allowed values: pending, confirmed, processing, shipped, delivered, cancelled.",
      };
    }
    status = statusRaw as OrderStatus;
  }

  if (body.clearTrackingUrl !== undefined && typeof body.clearTrackingUrl !== "boolean") {
    return { valid: false, status: 400, error: "clearTrackingUrl must be a boolean." };
  }
  if (body.clearTracking !== undefined && typeof body.clearTracking !== "boolean") {
    return { valid: false, status: 400, error: "clearTracking must be a boolean." };
  }
  const clearTrackingUrl = body.clearTrackingUrl === true;
  const clearTracking = body.clearTracking === true;

  let courier: { name: string; trackingNumber: string; trackingUrl?: string } | undefined;
  if (body.courier !== undefined && body.courier !== null) {
    if (clearTracking) {
      return {
        valid: false,
        status: 400,
        error: "Cannot provide courier details while clearTracking is true.",
      };
    }
    if (!isPlainObject(body.courier)) {
      return { valid: false, status: 400, error: "courier must be an object." };
    }
    if (typeof body.courier.name !== "string" || hasControlCharacters(body.courier.name)) {
      return {
        valid: false,
        status: 400,
        error: "courier.name must be a valid string without control characters.",
      };
    }
    if (
      typeof body.courier.trackingNumber !== "string" ||
      hasControlCharacters(body.courier.trackingNumber)
    ) {
      return {
        valid: false,
        status: 400,
        error: "courier.trackingNumber must be a valid string without control characters.",
      };
    }

    const name = body.courier.name.trim();
    const trackingNumber = body.courier.trackingNumber.trim();

    if (name.length < 2 || name.length > 80) {
      return {
        valid: false,
        status: 400,
        error: "courier.name must be between 2 and 80 characters.",
      };
    }

    if (trackingNumber.length < 3 || trackingNumber.length > 64 || /[<>]/.test(trackingNumber)) {
      return {
        valid: false,
        status: 400,
        error: "courier.trackingNumber must be 3-64 characters without angle brackets.",
      };
    }

    const urlCheck = validateSafeTrackingUrl(body.courier.trackingUrl);
    if (!urlCheck.valid) {
      return urlCheck;
    }

    courier = {
      name,
      trackingNumber,
      trackingUrl: clearTrackingUrl ? undefined : urlCheck.data,
    };
  }

  if (!status && !courier && !clearTracking && !clearTrackingUrl) {
    return {
      valid: false,
      status: 400,
      error: "Provide an order status or courier tracking update.",
    };
  }

  return {
    valid: true,
    data: {
      status,
      courier,
      clearTrackingUrl: clearTrackingUrl || undefined,
      clearTracking: clearTracking || undefined,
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
  if (validUntilDate.getTime() <= Date.now()) {
    return { valid: false, status: 400, error: "validUntil must be a future date." };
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

export function validateCouponQueryParams(searchParams: URLSearchParams): ValidationResult<{
  search?: string;
  status?: "active" | "inactive" | "all";
  page: number;
  limit: number;
}> {
  const searchRaw = searchParams.get("search");
  const search = searchRaw && searchRaw.trim() ? searchRaw.trim().slice(0, 64) : undefined;

  let status: "active" | "inactive" | "all" | undefined;
  const statusRaw = searchParams.get("status")?.trim().toLowerCase();
  if (statusRaw) {
    if (statusRaw !== "active" && statusRaw !== "inactive" && statusRaw !== "all") {
      return {
        valid: false,
        status: 400,
        error: "Invalid coupon status filter. Allowed values: active, inactive, all.",
      };
    }
    status = statusRaw;
  }

  let page = 1;
  if (searchParams.has("page")) {
    const pageRaw = searchParams.get("page")?.trim() || "";
    const parsedPage = Number(pageRaw);
    if (!pageRaw || !Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > 10000) {
      return { valid: false, status: 400, error: "Invalid page parameter: must be a positive integer." };
    }
    page = parsedPage;
  }

  let limit = 50;
  if (searchParams.has("limit")) {
    const limitRaw = searchParams.get("limit")?.trim() || "";
    const parsedLimit = Number(limitRaw);
    if (!limitRaw || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      return { valid: false, status: 400, error: "Invalid limit parameter: must be between 1 and 100." };
    }
    limit = parsedLimit;
  }

  return { valid: true, data: { search, status, page, limit } };
}

export function validateCouponUpdateInput(body: unknown): ValidationResult<{
  code?: string;
  discountType?: "flat" | "percentage";
  discountValue?: number;
  minOrderValue?: number;
  maxDiscount?: number | null;
  isActive?: boolean;
  validUntil?: string;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for coupon update." };
  }

  const updates: {
    code?: string;
    discountType?: "flat" | "percentage";
    discountValue?: number;
    minOrderValue?: number;
    maxDiscount?: number | null;
    isActive?: boolean;
    validUntil?: string;
  } = {};

  if (body.code !== undefined) {
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      return {
        valid: false,
        status: 400,
        error: "Coupon code must be 3-32 alphanumeric characters (dashes/underscores allowed).",
      };
    }
    updates.code = code;
  }

  if (body.discountType !== undefined) {
    const discountType =
      typeof body.discountType === "string" ? body.discountType.trim().toLowerCase() : "";
    if (!DISCOUNT_TYPES.includes(discountType as (typeof DISCOUNT_TYPES)[number])) {
      return { valid: false, status: 400, error: "discountType must be 'flat' or 'percentage'." };
    }
    updates.discountType = discountType as "flat" | "percentage";
  }

  if (body.discountValue !== undefined) {
    if (!isPositiveInt(body.discountValue)) {
      return { valid: false, status: 400, error: "discountValue must be a positive integer." };
    }
    if (updates.discountType === "percentage" && body.discountValue > 100) {
      return { valid: false, status: 400, error: "Percentage discountValue cannot exceed 100." };
    }
    updates.discountValue = body.discountValue;
  }

  if (body.minOrderValue !== undefined) {
    if (!isNonNegativeInt(body.minOrderValue)) {
      return { valid: false, status: 400, error: "minOrderValue must be a non-negative integer." };
    }
    updates.minOrderValue = body.minOrderValue;
  }

  if (body.maxDiscount !== undefined) {
    if (body.maxDiscount === null) {
      updates.maxDiscount = null;
    } else if (!isPositiveInt(body.maxDiscount)) {
      return { valid: false, status: 400, error: "maxDiscount must be a positive integer." };
    } else {
      updates.maxDiscount = body.maxDiscount;
    }
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return { valid: false, status: 400, error: "isActive must be a boolean." };
    }
    updates.isActive = body.isActive;
  }

  if (body.validUntil !== undefined) {
    const validUntilRaw = typeof body.validUntil === "string" ? body.validUntil.trim() : "";
    const validUntilDate = new Date(validUntilRaw);
    if (!validUntilRaw || Number.isNaN(validUntilDate.getTime())) {
      return { valid: false, status: 400, error: "validUntil must be a valid ISO date string." };
    }
    if (validUntilDate.getTime() <= Date.now()) {
      return { valid: false, status: 400, error: "validUntil must be a future date." };
    }
    updates.validUntil = validUntilDate.toISOString();
  }

  if (Object.keys(updates).length === 0) {
    return { valid: false, status: 400, error: "Provide at least one coupon field to update." };
  }

  return { valid: true, data: updates };
}

export function normalizeCategorySlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateSafeImageUrl(
  value: unknown,
  fieldName = "image"
): ValidationResult<string> {
  if (typeof value !== "string") {
    return { valid: false, status: 400, error: `${fieldName} must be a valid URL string.` };
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} must be between 1 and 1000 characters.`,
    };
  }
  if (/[\x00-\x1f\s]/.test(trimmed)) {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} contains disallowed whitespace or control characters.`,
    };
  }

  if (trimmed.startsWith("/")) {
    if (
      trimmed.startsWith("//") ||
      trimmed.includes("\\") ||
      trimmed.includes("..")
    ) {
      return {
        valid: false,
        status: 400,
        error: `${fieldName} contains an unsafe relative path.`,
      };
    }
    return { valid: true, data: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} must be an approved HTTPS Cloudinary URL or root-relative path.`,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} URL scheme must be HTTPS (unsafe schemes such as javascript:, data:, or http: are rejected).`,
    };
  }

  if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} external host is not permitted. Upload images via Cloudinary or use /images/... assets.`,
    };
  }

  const configuredCloudName = getConfiguredCloudinaryCloudName();
  const pathPattern = configuredCloudName
    ? new RegExp(`^/${configuredCloudName}/image/upload/.+`, "i")
    : /^\/[a-z0-9_-]+\/image\/upload\/.+/i;

  if (!pathPattern.test(parsed.pathname)) {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} must reference a valid Cloudinary image upload URL.`,
    };
  }

  return { valid: true, data: trimmed };
}

export function validateUploadSignInput(body: unknown): ValidationResult<{
  folder: AllowedUploadFolder;
  mimeType: string;
  fileSize: number;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for upload signature request." };
  }

  const folderInput = body.folder ?? body.target;
  const folder = resolveUploadFolder(folderInput);
  if (!folder) {
    return {
      valid: false,
      status: 400,
      error: "Invalid upload folder. Allowed folders: shrivi/products, shrivi/categories.",
    };
  }

  if (body.folder !== undefined && body.target !== undefined) {
    const targetFolder = resolveUploadFolder(body.target);
    if (targetFolder !== folder) {
      return {
        valid: false,
        status: 400,
        error: "Upload target and folder mismatch.",
      };
    }
  }

  const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim().toLowerCase() : "";
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_UPLOAD_MIME_TYPES, mimeType)) {
    return {
      valid: false,
      status: 400,
      error: "Unsupported image format. Only JPEG, PNG, and WebP images are allowed.",
    };
  }

  if (
    typeof body.fileSize !== "number" ||
    !Number.isInteger(body.fileSize) ||
    body.fileSize <= 0 ||
    body.fileSize > MAX_UPLOAD_FILE_SIZE_BYTES
  ) {
    return {
      valid: false,
      status: 400,
      error: "Image file size must be between 1 byte and 5 MB.",
    };
  }

  return {
    valid: true,
    data: {
      folder,
      mimeType,
      fileSize: body.fileSize,
    },
  };
}

export function validateUploadVerifyInput(body: unknown): ValidationResult<{
  folder: AllowedUploadFolder;
  publicId: string;
  version: number;
  signature: string;
  resourceType: string;
  secureUrl: string;
  format: string;
  bytes: number;
  uploadGrantToken: string;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for upload verification." };
  }

  const folder = resolveUploadFolder(body.folder ?? body.target);
  if (!folder) {
    return {
      valid: false,
      status: 400,
      error: "Invalid upload folder. Allowed folders: shrivi/products, shrivi/categories.",
    };
  }

  const publicId =
    typeof body.publicId === "string"
      ? body.publicId.trim()
      : typeof body.public_id === "string"
      ? body.public_id.trim()
      : "";
  const version = Number(body.version);
  const signature = typeof body.signature === "string" ? body.signature.trim() : "";
  const resourceType =
    typeof body.resourceType === "string"
      ? body.resourceType.trim().toLowerCase()
      : typeof body.resource_type === "string"
      ? body.resource_type.trim().toLowerCase()
      : "";
  const secureUrl =
    typeof body.secureUrl === "string"
      ? body.secureUrl.trim()
      : typeof body.secure_url === "string"
      ? body.secure_url.trim()
      : "";
  const format = typeof body.format === "string" ? body.format.trim().toLowerCase() : "";
  const bytes = Number(body.bytes);
  const uploadGrantToken =
    typeof body.uploadGrantToken === "string" ? body.uploadGrantToken.trim() : "";

  if (!publicId || !signature || !resourceType || !secureUrl || !format || !uploadGrantToken) {
    return {
      valid: false,
      status: 400,
      error: "Missing required Cloudinary upload verification metadata.",
    };
  }

  if (!Number.isInteger(version) || version <= 0 || !Number.isInteger(bytes) || bytes <= 0) {
    return {
      valid: false,
      status: 400,
      error: "Invalid numeric asset version or byte count.",
    };
  }

  return {
    valid: true,
    data: {
      folder,
      publicId,
      version,
      signature,
      resourceType,
      secureUrl,
      format,
      bytes,
      uploadGrantToken,
    },
  };
}

const CATEGORY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateCategoryCreateInput(body: unknown): ValidationResult<{
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for category creation." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return {
      valid: false,
      status: 400,
      error: "Category name must be between 2 and 80 characters.",
    };
  }

  let slug: string;
  if (body.slug === undefined || (typeof body.slug === "string" && body.slug.trim() === "")) {
    slug = normalizeCategorySlug(name);
  } else if (typeof body.slug === "string") {
    slug = body.slug.trim().toLowerCase();
  } else {
    return { valid: false, status: 400, error: "Category slug must be a string." };
  }

  if (slug.length < 2 || slug.length > 80 || !CATEGORY_SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      status: 400,
      error: "Category slug must be 2-80 lowercase alphanumeric characters separated by single hyphens.",
    };
  }

  let description = "";
  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      return { valid: false, status: 400, error: "Category description must be a string." };
    }
    description = body.description.trim();
    if (description.length > 500) {
      return {
        valid: false,
        status: 400,
        error: "Category description cannot exceed 500 characters.",
      };
    }
  }

  const imageCheck =
    body.image === undefined
      ? { valid: true as const, data: "/images/demo/cat-rings.jpg" }
      : validateSafeImageUrl(body.image, "image");
  if (!imageCheck.valid) {
    return imageCheck;
  }

  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return { valid: false, status: 400, error: "isActive must be a boolean." };
  }

  return {
    valid: true,
    data: {
      name,
      slug,
      description,
      image: imageCheck.data,
      isActive: body.isActive ?? true,
    },
  };
}

export function validateCategoryUpdateInput(body: unknown): ValidationResult<{
  name?: string;
  slug?: string;
  description?: string;
  image?: string;
  isActive?: boolean;
}> {
  if (!isPlainObject(body)) {
    return { valid: false, status: 400, error: "Invalid JSON body for category update." };
  }

  const updates: {
    name?: string;
    slug?: string;
    description?: string;
    image?: string;
    isActive?: boolean;
  } = {};

  if (body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 80) {
      return {
        valid: false,
        status: 400,
        error: "Category name must be between 2 and 80 characters.",
      };
    }
    updates.name = name;
  }

  if (body.slug !== undefined) {
    if (typeof body.slug !== "string") {
      return { valid: false, status: 400, error: "Category slug must be a string." };
    }
    const slug = body.slug.trim().toLowerCase();
    if (slug.length < 2 || slug.length > 80 || !CATEGORY_SLUG_REGEX.test(slug)) {
      return {
        valid: false,
        status: 400,
        error: "Category slug must be 2-80 lowercase alphanumeric characters separated by single hyphens.",
      };
    }
    updates.slug = slug;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      return { valid: false, status: 400, error: "Category description must be a string." };
    }
    const description = body.description.trim();
    if (description.length > 500) {
      return {
        valid: false,
        status: 400,
        error: "Category description cannot exceed 500 characters.",
      };
    }
    updates.description = description;
  }

  if (body.image !== undefined) {
    const imageCheck = validateSafeImageUrl(body.image, "image");
    if (!imageCheck.valid) {
      return imageCheck;
    }
    updates.image = imageCheck.data;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return { valid: false, status: 400, error: "isActive must be a boolean." };
    }
    updates.isActive = body.isActive;
  }

  if (Object.keys(updates).length === 0) {
    return {
      valid: false,
      status: 400,
      error: "Provide at least one category field to update.",
    };
  }

  return { valid: true, data: updates };
}

export type PaymentLedgerStatusFilter =
  | "paid"
  | "pending"
  | "failed"
  | "refunded"
  | "created"
  | "success";

export type PaymentLedgerGatewayFilter = "RAZORPAY" | "COD" | "NONE";

const PAYMENT_LEDGER_STATUSES: readonly PaymentLedgerStatusFilter[] = [
  "paid",
  "pending",
  "failed",
  "refunded",
  "created",
  "success",
];

const PAYMENT_LEDGER_GATEWAYS: readonly PaymentLedgerGatewayFilter[] = [
  "RAZORPAY",
  "COD",
  "NONE",
];

function parseCalendarDateBoundary(
  raw: string,
  boundary: "start" | "end",
  fieldName: string
): ValidationResult<Date> {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} must use YYYY-MM-DD format.`,
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms =
    boundary === "start"
      ? Date.UTC(year, month - 1, day, 0, 0, 0, 0)
      : Date.UTC(year, month - 1, day, 23, 59, 59, 999);
  const parsed = new Date(ms);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return {
      valid: false,
      status: 400,
      error: `${fieldName} is not a valid calendar date.`,
    };
  }

  return { valid: true, data: parsed };
}

export function validatePaymentLedgerQuery(searchParams: URLSearchParams): ValidationResult<{
  search?: string;
  status?: PaymentLedgerStatusFilter;
  gateway?: PaymentLedgerGatewayFilter;
  dateFrom?: Date;
  dateTo?: Date;
  page: number;
  limit: number;
}> {
  let search: string | undefined;
  if (searchParams.has("search")) {
    const rawSearch = searchParams.get("search") || "";
    if (hasControlCharacters(rawSearch)) {
      return {
        valid: false,
        status: 400,
        error: "search query contains invalid control characters.",
      };
    }
    const trimmed = rawSearch.trim();
    if (trimmed) {
      search = trimmed.slice(0, 100);
    }
  }

  let status: PaymentLedgerStatusFilter | undefined;
  const rawStatus = searchParams.get("status");
  if (rawStatus !== null) {
    const normalized = rawStatus.trim().toLowerCase();
    if (normalized && normalized !== "all") {
      if (!PAYMENT_LEDGER_STATUSES.includes(normalized as PaymentLedgerStatusFilter)) {
        return {
          valid: false,
          status: 400,
          error:
            "Invalid payment status filter. Allowed values: all, paid, pending, failed, refunded, created.",
        };
      }
      status = normalized as PaymentLedgerStatusFilter;
    }
  }

  let gateway: PaymentLedgerGatewayFilter | undefined;
  const rawGateway = searchParams.get("gateway");
  if (rawGateway !== null) {
    const normalized = rawGateway.trim().toUpperCase();
    if (normalized && normalized !== "ALL") {
      if (!PAYMENT_LEDGER_GATEWAYS.includes(normalized as PaymentLedgerGatewayFilter)) {
        return {
          valid: false,
          status: 400,
          error: "Invalid gateway filter. Allowed values: ALL, RAZORPAY, COD, NONE.",
        };
      }
      gateway = normalized as PaymentLedgerGatewayFilter;
    }
  }

  let dateFrom: Date | undefined;
  const rawDateFrom = searchParams.get("dateFrom")?.trim();
  if (rawDateFrom) {
    const check = parseCalendarDateBoundary(rawDateFrom, "start", "dateFrom");
    if (!check.valid) return check;
    dateFrom = check.data;
  }

  let dateTo: Date | undefined;
  const rawDateTo = searchParams.get("dateTo")?.trim();
  if (rawDateTo) {
    const check = parseCalendarDateBoundary(rawDateTo, "end", "dateTo");
    if (!check.valid) return check;
    dateTo = check.data;
  }

  if (dateFrom && dateTo && dateFrom > dateTo) {
    return {
      valid: false,
      status: 400,
      error: "dateFrom cannot be later than dateTo.",
    };
  }

  let page = 1;
  if (searchParams.has("page")) {
    const rawPage = searchParams.get("page")?.trim() || "";
    const parsed = Number(rawPage);
    if (!rawPage || !Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
      return {
        valid: false,
        status: 400,
        error: "Invalid page parameter: must be a positive integer.",
      };
    }
    page = parsed;
  }

  let limit = 20;
  if (searchParams.has("limit")) {
    const rawLimit = searchParams.get("limit")?.trim() || "";
    const parsed = Number(rawLimit);
    if (!rawLimit || !Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      return {
        valid: false,
        status: 400,
        error: "Invalid limit parameter: must be an integer between 1 and 100.",
      };
    }
    limit = parsed;
  }

  return {
    valid: true,
    data: {
      search,
      status,
      gateway,
      dateFrom,
      dateTo,
      page,
      limit,
    },
  };
}

export type AnalyticsDateRangeKey = "7d" | "30d" | "90d" | "all";

const ANALYTICS_RANGES: readonly AnalyticsDateRangeKey[] = ["7d", "30d", "90d", "all"];

export function validateAnalyticsQuery(searchParams: URLSearchParams): ValidationResult<{
  range: AnalyticsDateRangeKey;
}> {
  const rawRange = searchParams.get("range");
  if (rawRange === null || rawRange.trim() === "") {
    return { valid: true, data: { range: "30d" } };
  }

  const normalized = rawRange.trim().toLowerCase();
  if (!ANALYTICS_RANGES.includes(normalized as AnalyticsDateRangeKey)) {
    return {
      valid: false,
      status: 400,
      error: "Invalid analytics range. Allowed values: 7d, 30d, 90d, all.",
    };
  }

  return { valid: true, data: { range: normalized as AnalyticsDateRangeKey } };
}

export function validateAdminChangePasswordInput(body: unknown): ValidationResult<{
  currentPassword: string;
  newPassword: string;
}> {
  if (!isPlainObject(body)) {
    return {
      valid: false,
      status: 400,
      error: "Invalid JSON body for password change.",
    };
  }

  const currentPassword =
    typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword) {
    return {
      valid: false,
      status: 400,
      error: "Current password is required.",
    };
  }

  if (newPassword.length < 12) {
    return {
      valid: false,
      status: 400,
      error: "New password must be at least 12 characters long.",
    };
  }

  if (newPassword.length > 128) {
    return {
      valid: false,
      status: 400,
      error: "New password cannot exceed 128 characters.",
    };
  }

  if (newPassword === currentPassword) {
    return {
      valid: false,
      status: 400,
      error: "New password must be different from your current password.",
    };
  }

  if (body.confirmPassword !== undefined) {
    if (typeof body.confirmPassword !== "string" || body.confirmPassword !== newPassword) {
      return {
        valid: false,
        status: 400,
        error: "New password and confirmation do not match.",
      };
    }
  }

  return {
    valid: true,
    data: {
      currentPassword,
      newPassword,
    },
  };
}

export type CustomerTierFilter = "repeat" | "regular" | "new";

export function validateCustomerListQuery(searchParams: URLSearchParams): ValidationResult<{
  search?: string;
  tier?: CustomerTierFilter;
  page: number;
  limit: number;
}> {
  const searchRaw = searchParams.get("search");
  const search = searchRaw && searchRaw.trim().length > 0 ? searchRaw.trim() : undefined;
  if (search && search.length > 120) {
    return {
      valid: false,
      status: 400,
      error: "Search query cannot exceed 120 characters.",
    };
  }

  let tier: CustomerTierFilter | undefined;
  const tierRaw = searchParams.get("tier")?.trim().toLowerCase();
  if (tierRaw && tierRaw !== "all") {
    if (tierRaw === "repeat" || tierRaw === "regular" || tierRaw === "new") {
      tier = tierRaw;
    } else {
      return {
        valid: false,
        status: 400,
        error: "Invalid tier parameter: expected all, repeat, regular, or new.",
      };
    }
  }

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

  return {
    valid: true,
    data: {
      search,
      tier,
      page,
      limit,
    },
  };
}
