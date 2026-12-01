/**
 * SHRIVI Luxury Jewellery - Production Database Repository
 *
 * Interfaces with Neon PostgreSQL via Prisma ORM.
 * Fails safely with explicit configuration errors if DATABASE_URL is unconfigured in production.
 */

import { Prisma, Product as PrismaProduct, ProductStatus, OrderItem as PrismaOrderItem } from "@prisma/client";
import { prisma } from "./prisma";
import {
  Product,
  ProductSpecifications,
  Category,
  Order,
  OrderStatus as ApiOrderStatus,
  PaymentStatus as ApiPaymentStatus,
  Customer,
  Coupon,
  User,
  InventoryItem,
} from "../types/api";

export class ProductionDatabase {
  public verifyDatabaseConfig(): void {
    const url = process.env.DATABASE_URL;
    if (!url || url.trim() === "" || url.includes("user:password@localhost")) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "DATABASE_URL_MISSING: Neon PostgreSQL connection string is required for production persistence. " +
          "In-memory fallbacks are prohibited in production to prevent data loss."
        );
      }
    }
  }

  // --- Users ---
  public async getUserByEmail(email: string): Promise<User | null> {
    this.verifyDatabaseConfig();
    try {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });
      if (!user) return null;
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase() as User["role"],
        phone: user.phone || undefined,
        avatar: user.avatar || undefined,
        passwordHash: user.passwordHash,
        createdAt: user.createdAt.toISOString(),
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async getUserById(id: string): Promise<User | null> {
    this.verifyDatabaseConfig();
    try {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) return null;
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase() as User["role"],
        phone: user.phone || undefined,
        avatar: user.avatar || undefined,
        passwordHash: user.passwordHash,
        createdAt: user.createdAt.toISOString(),
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  // --- Products ---
  public async getAllProducts(filter?: {
    category?: string;
    status?: string;
    search?: string;
  }): Promise<Product[]> {
    this.verifyDatabaseConfig();
    try {
      const where: Prisma.ProductWhereInput = {};
      if (filter?.category) where.categorySlug = filter.category.toLowerCase();
      if (filter?.status) where.status = filter.status.toUpperCase() as ProductStatus;
      if (filter?.search) {
        where.OR = [
          { name: { contains: filter.search, mode: "insensitive" } },
          { sku: { contains: filter.search, mode: "insensitive" } },
          { description: { contains: filter.search, mode: "insensitive" } },
        ];
      }

      const rows = await prisma.product.findMany({
        where,
        orderBy: { createdAt: "desc" },
      });

      return rows.map(this.mapPrismaProduct);
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  public async getProductByIdOrSlug(idOrSlug: string): Promise<Product | null> {
    this.verifyDatabaseConfig();
    try {
      const product = await prisma.product.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug }, { sku: idOrSlug }],
        },
      });
      return product ? this.mapPrismaProduct(product) : null;
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async saveProduct(product: Product): Promise<Product> {
    this.verifyDatabaseConfig();
    const created = await prisma.product.upsert({
      where: { id: product.id },
      update: {
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        stock: product.stock,
        badge: product.badge,
        categorySlug: product.category,
        description: product.description,
        image: product.image,
        secondaryImage: product.secondaryImage,
        gallery: product.gallery,
        specifications: product.specifications as unknown as Prisma.InputJsonValue,
        finishOptions: product.finishOptions,
        sizeOptions: product.sizeOptions,
        status: product.status.toUpperCase() as ProductStatus,
      },
      create: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        price: product.price,
        originalPrice: product.originalPrice,
        stock: product.stock,
        badge: product.badge,
        categorySlug: product.category,
        description: product.description,
        image: product.image,
        secondaryImage: product.secondaryImage,
        gallery: product.gallery,
        specifications: product.specifications as unknown as Prisma.InputJsonValue,
        finishOptions: product.finishOptions,
        sizeOptions: product.sizeOptions,
        status: product.status.toUpperCase() as ProductStatus,
        rating: product.rating,
        reviewCount: product.reviewCount,
      },
    });

    return this.mapPrismaProduct(created);
  }

  public async deleteProduct(id: string): Promise<boolean> {
    this.verifyDatabaseConfig();
    try {
      await prisma.product.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }

  // --- Categories ---
  public async getAllCategories(): Promise<Category[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
      return rows.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        image: c.image,
        productCount: c.productCount,
        isActive: c.isActive,
      }));
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  public async getCategoryBySlug(slug: string): Promise<Category | null> {
    this.verifyDatabaseConfig();
    try {
      const c = await prisma.category.findUnique({
        where: { slug: slug.toLowerCase() },
      });
      if (!c) return null;
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        image: c.image,
        productCount: c.productCount,
        isActive: c.isActive,
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  // --- Inventory ---
  public async getInventory(): Promise<InventoryItem[]> {
    this.verifyDatabaseConfig();
    try {
      const products = await prisma.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          categorySlug: true,
          stock: true,
          updatedAt: true,
        },
      });

      return products.map((p) => {
        let status: "in_stock" | "low_stock" | "out_of_stock" = "in_stock";
        if (p.stock <= 0) status = "out_of_stock";
        else if (p.stock <= 10) status = "low_stock";

        return {
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          category: p.categorySlug,
          currentStock: p.stock,
          lowStockThreshold: 10,
          status,
          lastAdjustedAt: p.updatedAt.toISOString(),
        };
      });
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  public async updateProductStock(
    productId: string,
    quantityDeltaOrAbsolute: number,
    isAbsolute = false,
    reason?: string,
    adjustedBy?: string
  ): Promise<Product | null> {
    this.verifyDatabaseConfig();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.product.findFirst({
        where: { OR: [{ id: productId }, { sku: productId }, { slug: productId }] },
      });
      if (!existing) return null;

      const previousStock = existing.stock;
      const newStock = isAbsolute
        ? Math.max(0, quantityDeltaOrAbsolute)
        : Math.max(0, existing.stock + quantityDeltaOrAbsolute);

      const delta = newStock - previousStock;

      const updated = await tx.product.update({
        where: { id: existing.id },
        data: { stock: newStock },
      });

      // Record immutable inventory audit adjustment
      await tx.inventoryAdjustment.create({
        data: {
          productId: existing.id,
          previousStock,
          newStock,
          delta,
          reason: reason || (isAbsolute ? "Manual stock adjustment" : "Order deduction"),
          adjustedBy: adjustedBy || "system",
        },
      });

      return this.mapPrismaProduct(updated);
    });
  }

  // --- Orders ---
  public async getAllOrders(): Promise<Order[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(this.mapPrismaOrder);
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  public async getOrderById(id: string): Promise<Order | null> {
    this.verifyDatabaseConfig();
    try {
      const order = await prisma.order.findUnique({
        where: { id },
        include: { items: true },
      });
      return order ? this.mapPrismaOrder(order) : null;
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  // --- Customers ---
  public async getAllCustomers(): Promise<Customer[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.customer.findMany({
        include: { addresses: true },
        orderBy: { createdAt: "desc" },
      });

      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        totalOrders: c.totalOrders,
        totalSpent: c.totalSpent,
        status: c.status as "active" | "inactive",
        createdAt: c.createdAt.toISOString(),
        addresses: c.addresses.map((a) => ({
          id: a.id,
          type: a.type.toLowerCase() as "home" | "work",
          isDefault: a.isDefault,
          street: a.street,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
        })),
      }));
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  // --- Coupons ---
  public async getCouponByCode(code: string): Promise<Coupon | null> {
    this.verifyDatabaseConfig();
    try {
      const coupon = await prisma.coupon.findUnique({
        where: { code: code.toUpperCase().trim() },
      });
      if (!coupon) return null;
      return {
        code: coupon.code,
        discountType: coupon.discountType.toLowerCase() as "flat" | "percentage",
        discountValue: coupon.discountValue,
        minOrderValue: coupon.minOrderValue,
        maxDiscount: coupon.maxDiscount || undefined,
        isActive: coupon.isActive,
        validUntil: coupon.validUntil.toISOString(),
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async getAllCoupons(includeInactive = false): Promise<Coupon[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.coupon.findMany({
        ...(includeInactive ? {} : { where: { isActive: true } }),
        orderBy: { code: "asc" },
      });
      return rows.map((c) => ({
        code: c.code,
        discountType: c.discountType.toLowerCase() as "flat" | "percentage",
        discountValue: c.discountValue,
        minOrderValue: c.minOrderValue,
        maxDiscount: c.maxDiscount || undefined,
        isActive: c.isActive,
        validUntil: c.validUntil.toISOString(),
      }));
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  // Helpers
  private mapPrismaProduct(row: PrismaProduct): Product {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.categorySlug,
      collection: row.collection || undefined,
      badge: row.badge || undefined,
      price: row.price,
      originalPrice: row.originalPrice,
      stock: row.stock,
      sku: row.sku,
      image: row.image,
      secondaryImage: row.secondaryImage || undefined,
      gallery: row.gallery || [],
      description: row.description,
      specifications: (row.specifications as unknown as ProductSpecifications) || {
        metal: "925 Sterling Silver",
        purity: "92.5% Pure Silver",
        plating: "Rhodium",
        weight: "3.5g",
        stone: "AAA+ Cubic Zirconia",
        hallmark: "BIS Hallmarked",
      },
      finishOptions: row.finishOptions || [],
      sizeOptions: row.sizeOptions || [],
      status: row.status.toLowerCase() as "active" | "draft" | "archived",
      isNewArrival: row.isNewArrival,
      isBestseller: row.isBestseller,
      rating: row.rating,
      reviewCount: row.reviewCount,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private mapPrismaOrder(
    row: Prisma.OrderGetPayload<{ include: { items: true } }>
  ): Order {
    return {
      id: row.id,
      customer: {
        id: row.customerId || undefined,
        name: row.customerName,
        email: row.customerEmail,
        phone: row.customerPhone,
      },
      items: (row.items || []).map((it: PrismaOrderItem) => ({
        productId: it.productId || "",
        name: it.productName,
        image: it.productImage,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.totalPrice,
        finish: it.finish || undefined,
        size: it.size || undefined,
      })),
      shippingAddress: {
        name: row.customerName,
        phone: row.customerPhone,
        street: row.shippingStreet,
        city: row.shippingCity,
        state: row.shippingState,
        pincode: row.shippingPincode,
        country: row.shippingCountry,
      },
      subtotal: row.subtotal,
      discount: row.discount,
      tax: row.tax,
      shippingFee: row.shippingFee,
      totalAmount: row.totalAmount,
      couponCode: row.couponCode || undefined,
      paymentStatus: row.paymentStatus.toLowerCase() as ApiPaymentStatus,
      paymentMethod: row.paymentMethod,
      paymentId: row.paymentId || undefined,
      orderStatus: row.orderStatus.toLowerCase() as ApiOrderStatus,
      courier: row.courierName
        ? {
            name: row.courierName,
            trackingNumber: row.trackingNumber || "",
            trackingUrl: row.trackingUrl || undefined,
          }
        : undefined,
      notes: row.notes || undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}

export const serverDb = new ProductionDatabase();
