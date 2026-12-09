/**
 * SHRIVI Luxury Jewellery - Production Database Repository
 *
 * Interfaces with Neon PostgreSQL via Prisma ORM.
 * Fails safely with explicit configuration errors if DATABASE_URL is unconfigured in production.
 */

import { Prisma, Product as PrismaProduct, ProductStatus, OrderItem as PrismaOrderItem } from "@prisma/client";
import { DomainError } from "../errors/domainError";
import { normalizeDecimalRateNumber } from "../services/silverPricingService";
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
        authProvider: user.authProvider,
        customerId: user.customerId || undefined,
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
        authProvider: user.authProvider,
        customerId: user.customerId || undefined,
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

  private async syncCategoryProductCount(
    tx: Prisma.TransactionClient,
    categoryRef: { id?: string | null; slug?: string | null }
  ): Promise<void> {
    const category = categoryRef.id
      ? await tx.category.findUnique({ where: { id: categoryRef.id } })
      : categoryRef.slug
      ? await tx.category.findUnique({ where: { slug: categoryRef.slug.toLowerCase() } })
      : null;

    if (!category) return;

    const activeCount = await tx.product.count({
      where: {
        status: ProductStatus.ACTIVE,
        OR: [{ categoryId: category.id }, { categorySlug: category.slug }],
      },
    });

    await tx.category.update({
      where: { id: category.id },
      data: { productCount: activeCount },
    });
  }

  public async saveProduct(product: Product): Promise<Product> {
    this.verifyDatabaseConfig();
    const targetSlug = (product.category || "").trim().toLowerCase();

    return prisma.$transaction(async (tx) => {
      const category = await tx.category.findUnique({
        where: { slug: targetSlug },
      });
      if (!category) {
        throw new DomainError(`Category '${targetSlug}' does not exist.`, 400);
      }

      const existing = await tx.product.findUnique({
        where: { id: product.id },
        select: { id: true, categoryId: true, categorySlug: true, slug: true, sku: true },
      });

      const slugCollision = await tx.product.findFirst({
        where: {
          slug: product.slug,
          ...(existing ? { id: { not: existing.id } } : {}),
        },
        select: { id: true },
      });
      if (slugCollision) {
        throw new DomainError(`A product with slug '${product.slug}' already exists.`, 409);
      }

      const skuCollision = await tx.product.findFirst({
        where: {
          sku: product.sku,
          ...(existing ? { id: { not: existing.id } } : {}),
        },
        select: { id: true },
      });
      if (skuCollision) {
        throw new DomainError(`A product with SKU '${product.sku}' already exists.`, 409);
      }

      const basePrice =
        typeof product.defaultPrice === "number" && Number.isInteger(product.defaultPrice) && product.defaultPrice > 0
          ? product.defaultPrice
          : product.price;
      const serializedReferenceRate =
        typeof product.referenceSilverRate === "number" && Number.isFinite(product.referenceSilverRate)
          ? new Prisma.Decimal(product.referenceSilverRate.toFixed(2))
          : null;

      const saved = await tx.product.upsert({
        where: { id: product.id },
        update: {
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          price: basePrice,
          originalPrice: product.originalPrice,
          matchSilverPrice: Boolean(product.matchSilverPrice),
          referenceSilverRate: serializedReferenceRate,
          stock: product.stock,
          badge: product.badge ?? null,
          categoryId: category.id,
          categorySlug: category.slug,
          collection: product.collection ?? null,
          description: product.description,
          image: product.image,
          secondaryImage: product.secondaryImage ?? null,
          gallery: product.gallery,
          specifications: product.specifications as unknown as Prisma.InputJsonValue,
          finishOptions: product.finishOptions,
          sizeOptions: product.sizeOptions,
          status: product.status.toUpperCase() as ProductStatus,
          isNewArrival: Boolean(product.isNewArrival),
          isBestseller: Boolean(product.isBestseller),
        },
        create: {
          id: product.id,
          slug: product.slug,
          name: product.name,
          sku: product.sku,
          price: basePrice,
          originalPrice: product.originalPrice,
          matchSilverPrice: Boolean(product.matchSilverPrice),
          referenceSilverRate: serializedReferenceRate,
          stock: product.stock,
          badge: product.badge ?? null,
          categoryId: category.id,
          categorySlug: category.slug,
          collection: product.collection ?? null,
          description: product.description,
          image: product.image,
          secondaryImage: product.secondaryImage ?? null,
          gallery: product.gallery,
          specifications: product.specifications as unknown as Prisma.InputJsonValue,
          finishOptions: product.finishOptions,
          sizeOptions: product.sizeOptions,
          status: product.status.toUpperCase() as ProductStatus,
          isNewArrival: Boolean(product.isNewArrival),
          isBestseller: Boolean(product.isBestseller),
          rating: product.rating,
          reviewCount: product.reviewCount,
        },
      });

      if (existing && (existing.categoryId !== category.id || existing.categorySlug !== category.slug)) {
        await this.syncCategoryProductCount(tx, {
          id: existing.categoryId,
          slug: existing.categorySlug,
        });
      }
      await this.syncCategoryProductCount(tx, { id: category.id, slug: category.slug });

      return this.mapPrismaProduct(saved);
    });
  }

  public async deleteProduct(
    idOrSlug: string
  ): Promise<{ action: "deleted" | "archived"; product?: Product } | null> {
    this.verifyDatabaseConfig();
    return prisma.$transaction(async (tx) => {
      const existing = await tx.product.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug }, { sku: idOrSlug }],
        },
      });
      if (!existing) return null;

      const orderRefCount = await tx.orderItem.count({
        where: { productId: existing.id },
      });

      if (orderRefCount > 0) {
        const archived = await tx.product.update({
          where: { id: existing.id },
          data: { status: ProductStatus.ARCHIVED },
        });
        await this.syncCategoryProductCount(tx, {
          id: existing.categoryId,
          slug: existing.categorySlug,
        });
        return { action: "archived", product: this.mapPrismaProduct(archived) };
      }

      await tx.product.delete({ where: { id: existing.id } });
      await this.syncCategoryProductCount(tx, {
        id: existing.categoryId,
        slug: existing.categorySlug,
      });
      return { action: "deleted" };
    });
  }

  // --- Categories ---
  private mapPrismaCategory(row: {
    id: string;
    slug: string;
    name: string;
    description: string;
    image: string;
    productCount: number;
    isActive: boolean;
  }): Category {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      image: row.image,
      productCount: row.productCount,
      isActive: row.isActive,
    };
  }

  public async getAllCategories(options?: {
    includeInactive?: boolean;
    strictDb?: boolean;
  }): Promise<Category[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.category.findMany({
        ...(options?.includeInactive ? {} : { where: { isActive: true } }),
        orderBy: { name: "asc" },
      });
      return rows.map((c) => this.mapPrismaCategory(c));
    } catch (err) {
      if (options?.strictDb || process.env.NODE_ENV === "production") throw err;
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
      return this.mapPrismaCategory(c);
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async getCategoryByIdOrSlug(
    idOrSlug: string,
    includeInactive = false,
    strictDb = true
  ): Promise<Category | null> {
    this.verifyDatabaseConfig();
    try {
      const c = await prisma.category.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug.toLowerCase() }],
        },
      });
      if (!c || (!includeInactive && !c.isActive)) return null;
      return this.mapPrismaCategory(c);
    } catch (err) {
      if (strictDb || process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async createCategory(input: {
    name: string;
    slug: string;
    description: string;
    image: string;
    isActive: boolean;
  }): Promise<Category> {
    this.verifyDatabaseConfig();
    return prisma.$transaction(async (tx) => {
      const existing = await tx.category.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (existing) {
        throw new DomainError(
          `A category with slug '${input.slug}' already exists.`,
          409
        );
      }

      const created = await tx.category.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description,
          image: input.image,
          isActive: input.isActive,
          productCount: 0,
        },
      });

      // Repair any pre-existing products matching this slug and sync active productCount
      await tx.product.updateMany({
        where: { categorySlug: created.slug },
        data: { categoryId: created.id },
      });
      await this.syncCategoryProductCount(tx, {
        id: created.id,
        slug: created.slug,
      });

      const refreshed = await tx.category.findUnique({
        where: { id: created.id },
      });
      return this.mapPrismaCategory(refreshed ?? created);
    });
  }

  public async updateCategory(
    idOrSlug: string,
    updates: {
      name?: string;
      slug?: string;
      description?: string;
      image?: string;
      isActive?: boolean;
    }
  ): Promise<Category | null> {
    this.verifyDatabaseConfig();
    return prisma.$transaction(async (tx) => {
      const existing = await tx.category.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug.toLowerCase() }],
        },
      });
      if (!existing) return null;

      const previousSlug = existing.slug;
      const targetSlug = updates.slug ?? previousSlug;
      if (targetSlug !== previousSlug) {
        const collision = await tx.category.findFirst({
          where: {
            slug: targetSlug,
            id: { not: existing.id },
          },
          select: { id: true },
        });
        if (collision) {
          throw new DomainError(
            `A category with slug '${targetSlug}' already exists.`,
            409
          );
        }
      }

      const updated = await tx.category.update({
        where: { id: existing.id },
        data: {
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.slug !== undefined ? { slug: targetSlug } : {}),
          ...(updates.description !== undefined
            ? { description: updates.description }
            : {}),
          ...(updates.image !== undefined ? { image: updates.image } : {}),
          ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
        },
      });

      // Keep Product.categorySlug and Product.categoryId consistent transactionally
      await tx.product.updateMany({
        where: {
          OR: [{ categoryId: existing.id }, { categorySlug: previousSlug }],
        },
        data: {
          categoryId: existing.id,
          categorySlug: targetSlug,
        },
      });

      await this.syncCategoryProductCount(tx, {
        id: existing.id,
        slug: targetSlug,
      });

      const refreshed = await tx.category.findUnique({
        where: { id: existing.id },
      });
      return this.mapPrismaCategory(refreshed ?? updated);
    });
  }

  public async deleteCategory(
    idOrSlug: string
  ): Promise<{ action: "deleted"; id: string; slug: string } | null> {
    this.verifyDatabaseConfig();
    return prisma.$transaction(async (tx) => {
      const existing = await tx.category.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug.toLowerCase() }],
        },
      });
      if (!existing) return null;

      const linkedCount = await tx.product.count({
        where: {
          OR: [{ categoryId: existing.id }, { categorySlug: existing.slug }],
        },
      });

      if (linkedCount > 0) {
        throw new DomainError(
          `Cannot delete category '${existing.name}' because ${linkedCount} product(s) reference it. Reassign products or deactivate the category instead.`,
          409
        );
      }

      await tx.category.delete({ where: { id: existing.id } });
      return { action: "deleted", id: existing.id, slug: existing.slug };
    });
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
  public async getCustomersPaginated(params: {
    search?: string;
    tier?: "repeat" | "regular" | "new";
    page?: number;
    limit?: number;
  } = {}): Promise<{
    customers: Customer[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    summary: {
      totalCustomers: number;
      repeatCustomers: number;
      activeCustomers: number;
      avgSpend: number;
    };
  }> {
    this.verifyDatabaseConfig();
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 50));
    const search = params.search?.trim();

    const andConditions: Prisma.CustomerWhereInput[] = [];
    if (search) {
      andConditions.push({
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { phone: { contains: search, mode: "insensitive" } },
          {
            addresses: {
              some: {
                city: { contains: search, mode: "insensitive" },
              },
            },
          },
        ],
      });
    }

    if (params.tier === "repeat") {
      andConditions.push({ totalOrders: { gte: 3 } });
    } else if (params.tier === "regular") {
      andConditions.push({ totalOrders: { gte: 1, lt: 3 } });
    } else if (params.tier === "new") {
      andConditions.push({ totalOrders: 0 });
    }

    const where: Prisma.CustomerWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    try {
      const [rows, total, overallAgg, repeatCustomers, activeCustomers] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: {
            addresses: true,
            orders: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                id: true,
                createdAt: true,
                shippingStreet: true,
                shippingCity: true,
                shippingState: true,
                shippingPincode: true,
                shippingCountry: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.customer.count({ where }),
        prisma.customer.aggregate({
          _count: { _all: true },
          _avg: { totalSpent: true },
        }),
        prisma.customer.count({ where: { totalOrders: { gte: 2 } } }),
        prisma.customer.count({ where: { status: "active" } }),
      ]);

      const customers: Customer[] = rows.map((c) => {
        const latestOrder = c.orders[0];
        return {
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
          latestOrderAddress: latestOrder
            ? {
                orderId: latestOrder.id,
                orderCreatedAt: latestOrder.createdAt.toISOString(),
                street: latestOrder.shippingStreet,
                city: latestOrder.shippingCity,
                state: latestOrder.shippingState,
                pincode: latestOrder.shippingPincode,
                country: latestOrder.shippingCountry,
              }
            : null,
        };
      });

      return {
        customers,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        summary: {
          totalCustomers: overallAgg._count._all,
          repeatCustomers,
          activeCustomers,
          avgSpend: overallAgg._avg.totalSpent || 0,
        },
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return {
        customers: [],
        total: 0,
        page,
        limit,
        totalPages: 1,
        summary: {
          totalCustomers: 0,
          repeatCustomers: 0,
          activeCustomers: 0,
          avgSpend: 0,
        },
      };
    }
  }

  public async getAllCustomers(): Promise<Customer[]> {
    const result = await this.getCustomersPaginated({ page: 1, limit: 100 });
    return result.customers;
  }

  // --- Coupons ---
  private mapPrismaCoupon(c: {
    id: string;
    code: string;
    discountType: string;
    discountValue: number;
    minOrderValue: number;
    maxDiscount: number | null;
    isActive: boolean;
    validUntil: Date;
    usedCount?: number;
    createdAt?: Date | string | null;
  }): Coupon {
    return {
      id: c.id,
      code: c.code,
      discountType: c.discountType.toLowerCase() as "flat" | "percentage",
      discountValue: c.discountValue,
      minOrderValue: c.minOrderValue,
      maxDiscount: c.maxDiscount ?? undefined,
      isActive: c.isActive,
      validUntil:
        c.validUntil instanceof Date
          ? c.validUntil.toISOString()
          : String(c.validUntil),
      usedCount: typeof c.usedCount === "number" ? c.usedCount : 0,
      createdAt:
        c.createdAt instanceof Date
          ? c.createdAt.toISOString()
          : typeof c.createdAt === "string"
          ? c.createdAt
          : undefined,
    };
  }

  public async getCouponByCode(code: string, strictDb = true): Promise<Coupon | null> {
    this.verifyDatabaseConfig();
    try {
      const coupon = await prisma.coupon.findUnique({
        where: { code: code.toUpperCase().trim() },
      });
      if (!coupon) return null;
      return this.mapPrismaCoupon(coupon);
    } catch (err) {
      if (strictDb || process.env.NODE_ENV === "production") throw err;
      return null;
    }
  }

  public async getCouponByIdOrCode(idOrCode: string): Promise<Coupon | null> {
    this.verifyDatabaseConfig();
    const cleaned = idOrCode.trim();
    const row = await prisma.coupon.findFirst({
      where: {
        OR: [{ id: cleaned }, { code: cleaned.toUpperCase() }],
      },
    });
    return row ? this.mapPrismaCoupon(row) : null;
  }

  public async getAllCoupons(includeInactive = false): Promise<Coupon[]> {
    this.verifyDatabaseConfig();
    try {
      const rows = await prisma.coupon.findMany({
        ...(includeInactive ? {} : { where: { isActive: true } }),
        orderBy: { code: "asc" },
      });
      return rows.map((c) => this.mapPrismaCoupon(c));
    } catch (err) {
      if (process.env.NODE_ENV === "production") throw err;
      return [];
    }
  }

  public async listCouponsPaginated(filter?: {
    search?: string;
    status?: "active" | "inactive" | "all";
    page?: number;
    limit?: number;
  }): Promise<{ coupons: Coupon[]; total: number; page: number; limit: number }> {
    this.verifyDatabaseConfig();
    const page = filter?.page ?? 1;
    const limit = filter?.limit ?? 50;

    const where: Prisma.CouponWhereInput = {};
    if (filter?.status === "active") where.isActive = true;
    if (filter?.status === "inactive") where.isActive = false;
    if (filter?.search) {
      where.code = { contains: filter.search.toUpperCase(), mode: "insensitive" };
    }

    const allMatching = await prisma.coupon.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const total = allMatching.length;
    const offset = (page - 1) * limit;
    const sliced = allMatching.slice(offset, offset + limit);

    return {
      coupons: sliced.map((c) => this.mapPrismaCoupon(c)),
      total,
      page,
      limit,
    };
  }

  public async createCoupon(input: {
    code: string;
    discountType: "flat" | "percentage";
    discountValue: number;
    minOrderValue: number;
    maxDiscount?: number;
    isActive: boolean;
    validUntil: string;
  }): Promise<Coupon> {
    this.verifyDatabaseConfig();
    const normalizedCode = input.code.trim().toUpperCase();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.coupon.findUnique({
        where: { code: normalizedCode },
        select: { id: true },
      });
      if (existing) {
        throw new DomainError(
          `A coupon with code '${normalizedCode}' already exists.`,
          409
        );
      }

      const created = await tx.coupon.create({
        data: {
          code: normalizedCode,
          discountType: input.discountType.toUpperCase() as "FLAT" | "PERCENTAGE",
          discountValue: input.discountValue,
          minOrderValue: input.minOrderValue,
          maxDiscount: input.maxDiscount ?? null,
          isActive: input.isActive,
          validUntil: new Date(input.validUntil),
          usedCount: 0,
        },
      });

      return this.mapPrismaCoupon(created);
    });
  }

  public async updateCoupon(
    idOrCode: string,
    updates: {
      code?: string;
      discountType?: "flat" | "percentage";
      discountValue?: number;
      minOrderValue?: number;
      maxDiscount?: number | null;
      isActive?: boolean;
      validUntil?: string;
    }
  ): Promise<Coupon | null> {
    this.verifyDatabaseConfig();
    const cleaned = idOrCode.trim();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.coupon.findFirst({
        where: {
          OR: [{ id: cleaned }, { code: cleaned.toUpperCase() }],
        },
      });
      if (!existing) return null;

      const targetCode = updates.code ? updates.code.trim().toUpperCase() : existing.code;
      if (targetCode !== existing.code) {
        const collision = await tx.coupon.findFirst({
          where: {
            code: targetCode,
            id: { not: existing.id },
          },
          select: { id: true },
        });
        if (collision) {
          throw new DomainError(
            `A coupon with code '${targetCode}' already exists.`,
            409
          );
        }

        const linkedOrders = await tx.order.count({
          where: { couponCode: existing.code },
        });
        if (existing.usedCount > 0 || linkedOrders > 0) {
          throw new DomainError(
            `Cannot rename coupon '${existing.code}' because it is referenced by historical orders.`,
            409
          );
        }
      }

      const effectiveType = (
        updates.discountType ?? existing.discountType.toLowerCase()
      ) as "flat" | "percentage";
      const effectiveValue = updates.discountValue ?? existing.discountValue;

      if (effectiveType === "percentage" && effectiveValue > 100) {
        throw new DomainError("Percentage discountValue cannot exceed 100.", 400);
      }

      const updated = await tx.coupon.update({
        where: { id: existing.id },
        data: {
          ...(updates.code !== undefined ? { code: targetCode } : {}),
          ...(updates.discountType !== undefined
            ? { discountType: updates.discountType.toUpperCase() as "FLAT" | "PERCENTAGE" }
            : {}),
          ...(updates.discountValue !== undefined
            ? { discountValue: updates.discountValue }
            : {}),
          ...(updates.minOrderValue !== undefined
            ? { minOrderValue: updates.minOrderValue }
            : {}),
          ...(updates.maxDiscount !== undefined
            ? { maxDiscount: updates.maxDiscount }
            : {}),
          ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
          ...(updates.validUntil !== undefined
            ? { validUntil: new Date(updates.validUntil) }
            : {}),
        },
      });

      return this.mapPrismaCoupon(updated);
    });
  }

  public async deleteOrDeactivateCoupon(
    idOrCode: string
  ): Promise<
    | { action: "deleted"; id: string; code: string }
    | { action: "deactivated"; coupon: Coupon }
    | null
  > {
    this.verifyDatabaseConfig();
    const cleaned = idOrCode.trim();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.coupon.findFirst({
        where: {
          OR: [{ id: cleaned }, { code: cleaned.toUpperCase() }],
        },
      });
      if (!existing) return null;

      const linkedOrderCount = await tx.order.count({
        where: { couponCode: existing.code },
      });

      if (existing.usedCount > 0 || linkedOrderCount > 0) {
        const deactivated = await tx.coupon.update({
          where: { id: existing.id },
          data: { isActive: false },
        });
        return {
          action: "deactivated",
          coupon: this.mapPrismaCoupon(deactivated),
        };
      }

      await tx.coupon.delete({ where: { id: existing.id } });
      return {
        action: "deleted",
        id: existing.id,
        code: existing.code,
      };
    });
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
      defaultPrice: row.price,
      originalPrice: row.originalPrice,
      matchSilverPrice: Boolean(row.matchSilverPrice),
      referenceSilverRate: normalizeDecimalRateNumber(row.referenceSilverRate),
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
