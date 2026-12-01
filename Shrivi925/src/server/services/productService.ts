/**
 * SHRIVI Business Services - Product & Category Management
 */

import { serverDb } from "../db/database";
import { Product, Category } from "../types/api";

export class ProductService {
  public static async listProducts(params?: {
    category?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const products = await serverDb.getAllProducts({
      category: params?.category,
      status: params?.status,
      search: params?.search,
    });

    const page = params?.page || 1;
    const limit = params?.limit || 50;
    const startIndex = (page - 1) * limit;
    const paginated = products.slice(startIndex, startIndex + limit);

    return {
      products: paginated,
      total: products.length,
      page,
      limit,
    };
  }

  public static async getProduct(idOrSlug: string): Promise<Product | null> {
    return serverDb.getProductByIdOrSlug(idOrSlug);
  }

  public static async createProduct(input: Partial<Product>): Promise<Product> {
    const price = input.price ?? 1499;
    const originalPrice = input.originalPrice ?? price;
    const stock = input.stock ?? 0;

    if (!Number.isInteger(price) || price <= 0) {
      throw new Error("Product price must be a positive integer.");
    }
    if (!Number.isInteger(originalPrice) || originalPrice <= 0 || originalPrice < price) {
      throw new Error("Product originalPrice must be a positive integer >= price.");
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("Product stock must be a non-negative integer.");
    }

    const id = `shr-${Date.now().toString().slice(-6)}`;
    const slug =
      input.slug ||
      (input.name || "new-product")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const newProduct: Product = {
      id,
      slug,
      name: input.name || "Untitled Fine Silver Piece",
      category: input.category || "rings",
      collection: input.collection || "timeless-classics",
      badge: input.badge,
      price,
      originalPrice,
      stock,
      sku:
        input.sku ||
        `SHR-${(input.category || "JEW").substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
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

    return serverDb.saveProduct(newProduct);
  }

  public static async updateProduct(
    id: string,
    updates: Partial<Product>
  ): Promise<Product | null> {
    const existing = await serverDb.getProductByIdOrSlug(id);
    if (!existing) return null;

    const price = updates.price !== undefined ? updates.price : existing.price;
    const originalPrice =
      updates.originalPrice !== undefined ? updates.originalPrice : existing.originalPrice;
    const stock = updates.stock !== undefined ? updates.stock : existing.stock;

    if (!Number.isInteger(price) || price <= 0) {
      throw new Error("Product price must be a positive integer.");
    }
    if (!Number.isInteger(originalPrice) || originalPrice <= 0) {
      throw new Error("Product originalPrice must be a positive integer.");
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("Product stock must be a non-negative integer.");
    }

    const updated: Product = {
      ...existing,
      ...updates,
      id: existing.id,
      price,
      originalPrice,
      stock,
      updatedAt: new Date().toISOString(),
    };

    return serverDb.saveProduct(updated);
  }

  public static async deleteProduct(id: string): Promise<boolean> {
    return serverDb.deleteProduct(id);
  }

  public static async listCategories(): Promise<Category[]> {
    return serverDb.getAllCategories();
  }
}
