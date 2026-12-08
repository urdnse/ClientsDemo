/**
 * SHRIVI Business Services - Product & Category Management
 */

import crypto from "crypto";
import { DomainError } from "../errors/domainError";
import { serverDb } from "../db/database";
import {
  applySilverPricingToProduct,
  SilverPricingService,
} from "./silverPricingService";
import { Product, Category } from "../types/api";

export class ProductService {
  public static async listProducts(params?: {
    category?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const [products, silverRate] = await Promise.all([
      serverDb.getAllProducts({
        category: params?.category,
        status: params?.status,
        search: params?.search,
      }),
      SilverPricingService.getCurrentSilverRate(),
    ]);

    const resolvedProducts = products.map((p) => applySilverPricingToProduct(p, silverRate));

    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const startIndex = (page - 1) * limit;
    const paginated = resolvedProducts.slice(startIndex, startIndex + limit);

    return {
      products: paginated,
      total: resolvedProducts.length,
      page,
      limit,
    };
  }

  public static async getProduct(idOrSlug: string): Promise<Product | null> {
    const [product, silverRate] = await Promise.all([
      serverDb.getProductByIdOrSlug(idOrSlug),
      SilverPricingService.getCurrentSilverRate(),
    ]);
    if (!product) return null;
    return applySilverPricingToProduct(product, silverRate);
  }

  public static async createProduct(input: Partial<Product>): Promise<Product> {
    const price = input.defaultPrice ?? input.price ?? 1499;
    const originalPrice = input.originalPrice ?? price;
    const stock = input.stock ?? 0;
    const matchSilverPrice = Boolean(input.matchSilverPrice);

    if (!Number.isInteger(price) || price <= 0) {
      throw new DomainError("Product price must be a positive integer.", 400);
    }
    if (!Number.isInteger(originalPrice) || originalPrice <= 0 || originalPrice < price) {
      throw new DomainError("Product originalPrice must be a positive integer >= price.", 400);
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new DomainError("Product stock must be a non-negative integer.", 400);
    }

    const currentSilverRate = await SilverPricingService.getCurrentSilverRate();
    let referenceSilverRate = input.referenceSilverRate ?? null;
    if (matchSilverPrice && (referenceSilverRate === null || referenceSilverRate <= 0)) {
      if (!currentSilverRate) {
        throw new DomainError(
          "Configure the silver market rate in Admin Settings before enabling Match Silver Market Price.",
          400
        );
      }
      referenceSilverRate = currentSilverRate.rate;
    }

    const suffix = crypto.randomBytes(4).toString("hex");
    const id = `shr-${suffix}`;
    const slug =
      input.slug ||
      (input.name || "new-product")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `product-${suffix}`;

    const newProduct: Product = {
      id,
      slug,
      name: input.name || "Untitled Fine Silver Piece",
      category: input.category || "rings",
      collection: input.collection || "timeless-classics",
      badge: input.badge,
      price,
      defaultPrice: price,
      originalPrice,
      matchSilverPrice,
      referenceSilverRate,
      stock,
      sku:
        input.sku ||
        `SHR-${(input.category || "JEW").substring(0, 3).toUpperCase()}-${suffix.toUpperCase()}`,
      image: input.image || "/images/demo/editorial-craft.jpg",
      secondaryImage: input.secondaryImage,
      gallery:
        input.gallery && input.gallery.length > 0
          ? input.gallery
          : [input.image || "/images/demo/editorial-craft.jpg"],
      description:
        input.description ||
        "Authentic 925 sterling silver fine jewellery with BIS Hallmark.",
      specifications: input.specifications || {
        metal: "925 Sterling Silver",
        purity: "92.5% Pure Silver",
        plating: "Rhodium Anti-Tarnish Coating",
        weight: "3.2 grams (approx)",
        stone: "AAA+ Swiss Cubic Zirconia",
        hallmark: "BIS Hallmarked with Physical Certificate",
      },
      finishOptions: input.finishOptions || ["925 Sterling Silver"],
      sizeOptions: input.sizeOptions || ["Free Size / Adjustable"],
      status: input.status || "active",
      isNewArrival: input.isNewArrival ?? true,
      isBestseller: input.isBestseller ?? false,
      rating: 4.8,
      reviewCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const saved = await serverDb.saveProduct(newProduct);
    return applySilverPricingToProduct(saved, currentSilverRate);
  }

  public static async updateProduct(
    id: string,
    updates: Partial<Product>
  ): Promise<Product | null> {
    const existing = await serverDb.getProductByIdOrSlug(id);
    if (!existing) return null;

    const existingDefaultPrice = existing.defaultPrice ?? existing.price;
    const price = updates.defaultPrice ?? (updates.price !== undefined ? updates.price : existingDefaultPrice);
    const originalPrice =
      updates.originalPrice !== undefined ? updates.originalPrice : existing.originalPrice;
    const stock = updates.stock !== undefined ? updates.stock : existing.stock;

    if (!Number.isInteger(price) || price <= 0) {
      throw new DomainError("Product price must be a positive integer.", 400);
    }
    if (!Number.isInteger(originalPrice) || originalPrice <= 0 || originalPrice < price) {
      throw new DomainError("Product originalPrice must be a positive integer >= price.", 400);
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new DomainError("Product stock must be a non-negative integer.", 400);
    }

    const matchSilverPrice =
      updates.matchSilverPrice !== undefined
        ? Boolean(updates.matchSilverPrice)
        : Boolean(existing.matchSilverPrice);

    const currentSilverRate = await SilverPricingService.getCurrentSilverRate();

    let referenceSilverRate =
      updates.referenceSilverRate !== undefined
        ? updates.referenceSilverRate
        : existing.referenceSilverRate ?? null;

    if (matchSilverPrice && (referenceSilverRate === null || referenceSilverRate <= 0)) {
      if (!currentSilverRate) {
        throw new DomainError(
          "Configure the silver market rate in Admin Settings before enabling Match Silver Market Price.",
          400
        );
      }
      referenceSilverRate = currentSilverRate.rate;
    }

    const updated: Product = {
      ...existing,
      ...updates,
      id: existing.id,
      price,
      defaultPrice: price,
      originalPrice,
      matchSilverPrice,
      referenceSilverRate,
      stock,
      updatedAt: new Date().toISOString(),
    };

    const saved = await serverDb.saveProduct(updated);
    return applySilverPricingToProduct(saved, currentSilverRate);
  }

  public static async deleteProduct(
    id: string
  ): Promise<{ action: "deleted" | "archived"; product?: Product } | null> {
    return serverDb.deleteProduct(id);
  }

  public static async listCategories(options?: {
    includeInactive?: boolean;
    strictDb?: boolean;
  }): Promise<Category[]> {
    return serverDb.getAllCategories(options);
  }

  public static async getCategory(
    idOrSlug: string,
    includeInactive = false
  ): Promise<Category | null> {
    return serverDb.getCategoryByIdOrSlug(idOrSlug, includeInactive, true);
  }

  public static async createCategory(input: {
    name: string;
    slug: string;
    description: string;
    image: string;
    isActive: boolean;
  }): Promise<Category> {
    return serverDb.createCategory(input);
  }

  public static async updateCategory(
    idOrSlug: string,
    updates: {
      name?: string;
      slug?: string;
      description?: string;
      image?: string;
      isActive?: boolean;
    }
  ): Promise<Category | null> {
    return serverDb.updateCategory(idOrSlug, updates);
  }

  public static async deleteCategory(
    idOrSlug: string
  ): Promise<{ action: "deleted"; id: string; slug: string } | null> {
    return serverDb.deleteCategory(idOrSlug);
  }
}
