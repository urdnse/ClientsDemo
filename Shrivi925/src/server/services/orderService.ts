/**
 * SHRIVI Business Services - Transactional Orders & Checkout Lifecycle
 *
 * Enforces server-side price computation from database records,
 * atomic stock deduction inside database transactions, and coupon verification.
 */

import crypto from "crypto";
import { OrderStatus as PrismaOrderStatus, Prisma } from "@prisma/client";
import { validateShippingAddress } from "@/lib/shipping-address";
import { DomainError } from "../errors/domainError";
import { prisma } from "../db/prisma";
import { SilverPricingService } from "./silverPricingService";
import { Order, OrderItem, OrderStatus, ShippingAddress } from "../types/api";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
  confirmed: ["confirmed", "processing", "shipped", "delivered", "cancelled"],
  processing: ["processing", "shipped", "delivered", "cancelled"],
  shipped: ["shipped", "delivered"],
  delivered: ["delivered"],
  cancelled: [],
};

export interface CreateOrderInput {
  customer: {
    id?: string;
    name: string;
    email: string;
    phone: string;
  };
  items: Array<{
    productId: string;
    quantity: number;
    finish?: string;
    size?: string;
  }>;
  shippingAddress: ShippingAddress;
  couponCode?: string;
  paymentMethod: string;
  notes?: string;
  idempotencyKey?: string;
  isAuthenticatedCheckout?: boolean;
  authenticatedUserId?: string;
  authenticatedCustomerId?: string;
}

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const IDEMPOTENCY_CLEANUP_THROTTLE_MS = 60 * 1000;
let lastIdempotencyCleanupMs = 0;

function computeIdempotencyKeyHash(normalizedEmail: string, idempotencyKey: string): string {
  return crypto
    .createHash("sha256")
    .update(`shrivi-order-idem-v1:${normalizedEmail}:${idempotencyKey}`)
    .digest("hex");
}

function computeOrderRequestHash(input: CreateOrderInput, normalizedEmail: string): string {
  const canonicalItems = [...input.items]
    .map((it) => ({
      productId: it.productId.trim(),
      quantity: it.quantity,
      finish: (it.finish || "").trim(),
      size: (it.size || "").trim(),
    }))
    .sort((a, b) =>
      `${a.productId}|${a.finish}|${a.size}|${a.quantity}`.localeCompare(
        `${b.productId}|${b.finish}|${b.size}|${b.quantity}`
      )
    );

  const canonical = JSON.stringify({
    email: normalizedEmail,
    name: input.customer.name.trim(),
    phone: input.customer.phone.trim(),
    items: canonicalItems,
    shippingAddress: {
      street: input.shippingAddress.street.trim(),
      city: input.shippingAddress.city.trim(),
      state: input.shippingAddress.state.trim(),
      pincode: input.shippingAddress.pincode.trim(),
      country: (input.shippingAddress.country || "India").trim(),
    },
    couponCode: (input.couponCode || "").trim().toUpperCase(),
    paymentMethod: (input.paymentMethod || "Cash on Delivery").trim().toLowerCase(),
    notes: (input.notes || "").trim(),
  });

  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function isUniqueKeyError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return true;
  }
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function triggerBestEffortIdempotencyCleanup(): void {
  const now = Date.now();
  if (now - lastIdempotencyCleanupMs < IDEMPOTENCY_CLEANUP_THROTTLE_MS) return;
  lastIdempotencyCleanupMs = now;
  void prisma.orderIdempotencyKey
    .deleteMany({ where: { expiresAt: { lt: new Date(now) } } })
    .catch(() => {});
}

async function resolveExistingIdempotentOrder(
  keyHash: string,
  requestHash: string
): Promise<{ status: "hit"; order: Order } | { status: "conflict" } | { status: "miss" }> {
  const existing = await prisma.orderIdempotencyKey.findUnique({
    where: { keyHash },
  });
  if (!existing) return { status: "miss" };

  if (existing.expiresAt.getTime() <= Date.now()) {
    await prisma.orderIdempotencyKey.deleteMany({
      where: { id: existing.id, expiresAt: { lte: new Date() } },
    });
    return { status: "miss" };
  }

  if (existing.requestHash !== requestHash) {
    return { status: "conflict" };
  }

  const existingOrder = await prisma.order.findUnique({
    where: { id: existing.orderId },
    include: { items: true },
  });
  if (!existingOrder) {
    return { status: "conflict" };
  }

  return { status: "hit", order: mapPrismaOrderRow(existingOrder) };
}

function mapPrismaOrderRow(row: OrderWithItems): Order {
  return {
    id: row.id,
    customer: {
      id: row.customerId || undefined,
      name: row.customerName,
      email: row.customerEmail,
      phone: row.customerPhone,
    },
    items: row.items.map((it) => ({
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
    paymentStatus: row.paymentStatus.toLowerCase() as Order["paymentStatus"],
    paymentMethod: row.paymentMethod,
    paymentId: row.paymentId || undefined,
    orderStatus: row.orderStatus.toLowerCase() as OrderStatus,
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

export interface ShippingSummary {
  totalOrders: number;
  awaitingDispatch: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
  withCourierCount: number;
  carriers: Array<{ name: string; count: number }>;
}

export interface AdminOrderListOptions {
  statuses?: OrderStatus[];
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminOrderListResult {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  shippingSummary: ShippingSummary;
}

export class OrderService {
  public static async listOrders(): Promise<Order[]> {
    const rows = await prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPrismaOrderRow);
  }

  public static async listAdminOrders(
    options: AdminOrderListOptions = {}
  ): Promise<AdminOrderListResult> {
    const where: Prisma.OrderWhereInput = {};
    if (options.statuses && options.statuses.length > 0) {
      where.orderStatus = {
        in: options.statuses.map((s) => s.toUpperCase() as PrismaOrderStatus),
      };
    }

    if (options.search) {
      where.OR = [
        { id: { contains: options.search, mode: "insensitive" } },
        { customerName: { contains: options.search, mode: "insensitive" } },
        { customerEmail: { contains: options.search, mode: "insensitive" } },
        { customerPhone: { contains: options.search, mode: "insensitive" } },
        { shippingCity: { contains: options.search, mode: "insensitive" } },
        { shippingPincode: { contains: options.search, mode: "insensitive" } },
        { courierName: { contains: options.search, mode: "insensitive" } },
        { trackingNumber: { contains: options.search, mode: "insensitive" } },
      ];
    }

    const paginate = options.page !== undefined || options.limit !== undefined;
    const isUnfilteredUnpaginated =
      !paginate && (!options.statuses || options.statuses.length === 0) && !options.search;

    if (isUnfilteredUnpaginated) {
      const rows = await prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });

      const statusCounts: Record<string, number> = {};
      const carrierMap = new Map<string, { name: string; count: number }>();
      let withCourierCount = 0;

      for (const row of rows) {
        statusCounts[row.orderStatus] = (statusCounts[row.orderStatus] || 0) + 1;
        if (row.orderStatus !== "CANCELLED") {
          const cleanName = row.courierName?.trim();
          if (cleanName) {
            withCourierCount += 1;
            const key = cleanName.toLowerCase();
            const existing = carrierMap.get(key);
            if (existing) {
              existing.count += 1;
            } else {
              carrierMap.set(key, { name: cleanName, count: 1 });
            }
          }
        }
      }

      const total = rows.length;
      return {
        orders: rows.map(mapPrismaOrderRow),
        total,
        page: 1,
        limit: Math.max(total, 1),
        totalPages: 1,
        shippingSummary: {
          totalOrders: total,
          awaitingDispatch:
            (statusCounts.PENDING || 0) +
            (statusCounts.CONFIRMED || 0) +
            (statusCounts.PROCESSING || 0),
          inTransit: statusCounts.SHIPPED || 0,
          delivered: statusCounts.DELIVERED || 0,
          cancelled: statusCounts.CANCELLED || 0,
          withCourierCount,
          carriers: Array.from(carrierMap.values()).sort(
            (a, b) => b.count - a.count || a.name.localeCompare(b.name)
          ),
        },
      };
    }

    const page = options.page ?? 1;
    const limit = options.limit ?? 20;

    const [total, rows, statusGroups, carrierGroups] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
        ...(paginate ? { skip: (page - 1) * limit, take: limit } : {}),
      }),
      prisma.order.groupBy({
        by: ["orderStatus"],
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ["courierName"],
        where: {
          orderStatus: { not: "CANCELLED" },
          courierName: { not: null },
        },
        _count: { _all: true },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    let totalOrders = 0;
    for (const grp of statusGroups) {
      statusCounts[grp.orderStatus] = grp._count._all;
      totalOrders += grp._count._all;
    }

    const carrierMap = new Map<string, { name: string; count: number }>();
    let withCourierCount = 0;
    for (const grp of carrierGroups) {
      const cleanName = grp.courierName?.trim();
      if (!cleanName) continue;
      withCourierCount += grp._count._all;
      const key = cleanName.toLowerCase();
      const existing = carrierMap.get(key);
      if (existing) {
        existing.count += grp._count._all;
      } else {
        carrierMap.set(key, { name: cleanName, count: grp._count._all });
      }
    }

    const carriers = Array.from(carrierMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );

    const shippingSummary: ShippingSummary = {
      totalOrders,
      awaitingDispatch:
        (statusCounts.PENDING || 0) +
        (statusCounts.CONFIRMED || 0) +
        (statusCounts.PROCESSING || 0),
      inTransit: statusCounts.SHIPPED || 0,
      delivered: statusCounts.DELIVERED || 0,
      cancelled: statusCounts.CANCELLED || 0,
      withCourierCount,
      carriers,
    };

    const effectiveLimit = paginate ? limit : Math.max(total, 1);
    const totalPages = Math.max(1, Math.ceil(total / effectiveLimit));

    return {
      orders: rows.map(mapPrismaOrderRow),
      total,
      page: paginate ? page : 1,
      limit: effectiveLimit,
      totalPages,
      shippingSummary,
    };
  }

  public static async listCustomerOrders(
    identity:
      | string
      | {
          userId: string;
          authProvider?: string;
          email?: string;
        }
  ): Promise<Order[]> {
    let where: Prisma.OrderWhereInput;
    if (typeof identity === "string") {
      where = { customerEmail: identity.toLowerCase().trim() };
    } else if (identity.authProvider === "LOCAL" && identity.email) {
      where = {
        OR: [
          { userId: identity.userId },
          { userId: null, customerEmail: identity.email.toLowerCase().trim() },
        ],
      };
    } else {
      // Google-authenticated accounts strictly view only orders bound to their verified User ID.
      // Prior unauthenticated guest orders remain isolated and require Order ID + receipt token tracking.
      where = { userId: identity.userId };
    }

    const rows = await prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPrismaOrderRow);
  }

  public static async getOrder(
    id: string,
    options?: { includeCodAudit?: boolean }
  ): Promise<Order | null> {
    const row = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!row) return null;

    const mapped = mapPrismaOrderRow(row);
    if (options?.includeCodAudit && row.paymentStatus === "PAID") {
      const codTx = await prisma.paymentTransaction.findFirst({
        where: {
          orderId: row.id,
          gateway: "COD",
          status: "SUCCESS",
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          rawPayload: true,
        },
      });
      if (codTx) {
        const payload =
          codTx.rawPayload && typeof codTx.rawPayload === "object" && !Array.isArray(codTx.rawPayload)
            ? (codTx.rawPayload as Record<string, unknown>)
            : null;
        mapped.codAudit = {
          transactionId: codTx.id,
          confirmedAt:
            typeof payload?.confirmedAt === "string"
              ? payload.confirmedAt
              : codTx.createdAt.toISOString(),
          confirmedByEmail:
            typeof payload?.confirmedByEmail === "string"
              ? payload.confirmedByEmail
              : undefined,
          confirmedByRole:
            typeof payload?.confirmedByRole === "string"
              ? payload.confirmedByRole
              : undefined,
        };
      }
    }

    return mapped;
  }

  /**
   * Execute atomic order creation inside a database transaction.
   * Client-supplied prices, discounts, and totals are strictly ignored and resolved from the database.
   */
  public static async createOrder(
    input: CreateOrderInput
  ): Promise<{ order?: Order; error?: string; status?: number; idempotentReplay?: boolean }> {
    if (!input.items || input.items.length === 0) {
      return { error: "Cart is empty" };
    }

    if (!input.customer?.name?.trim() || !input.customer?.email?.trim() || !input.customer?.phone?.trim()) {
      return { error: "Customer details (name, email, phone) are required" };
    }

    const phoneDigits = input.customer.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return { error: "Please enter a valid mobile number (10 to 15 digits)." };
    }

    const addressValidation = validateShippingAddress(input.shippingAddress, {
      requireCountry: true,
    });
    if (!addressValidation.valid) {
      return { error: addressValidation.error };
    }

    for (const item of input.items) {
      if (!item?.productId || !Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 50) {
        return { error: "Invalid product quantity requested." };
      }
    }

    const normalizedEmail = input.customer.email.toLowerCase().trim();
    const idempotencyKey = input.idempotencyKey?.trim();
    const keyHash = idempotencyKey
      ? computeIdempotencyKeyHash(normalizedEmail, idempotencyKey)
      : undefined;
    const requestHash = idempotencyKey
      ? computeOrderRequestHash(input, normalizedEmail)
      : undefined;

    if (keyHash && requestHash && typeof prisma.orderIdempotencyKey?.findUnique === "function") {
      try {
        const replay = await resolveExistingIdempotentOrder(keyHash, requestHash);
        if (replay.status === "hit") {
          return { order: replay.order, idempotentReplay: true };
        }
        if (replay.status === "conflict") {
          return {
            error: "Idempotency key was already used with a different order request payload.",
            status: 409,
          };
        }
      } catch (err) {
        return {
          error:
            err instanceof Error
              ? err.message
              : "Unable to verify checkout idempotency state.",
          status: 503,
        };
      }
    }

    const txResult = await this.executeOrderTransaction(
      input,
      normalizedEmail,
      keyHash && requestHash ? { keyHash, requestHash } : undefined
    );

    if (txResult.idempotencyCollision && keyHash && requestHash) {
      const replay = await resolveExistingIdempotentOrder(keyHash, requestHash);
      if (replay.status === "hit") {
        return { order: replay.order, idempotentReplay: true };
      }
      if (replay.status === "conflict") {
        return {
          error: "Idempotency key was already used with a different order request payload.",
          status: 409,
        };
      }
      return {
        error: "Concurrent duplicate checkout detected. Please retry.",
        status: 409,
      };
    }

    if (keyHash && !txResult.error && typeof prisma.orderIdempotencyKey?.deleteMany === "function") {
      triggerBestEffortIdempotencyCleanup();
    }

    return txResult;
  }

  private static async executeOrderTransaction(
    input: CreateOrderInput,
    normalizedEmail: string,
    idempotency?: { keyHash: string; requestHash: string }
  ): Promise<{ order?: Order; error?: string; status?: number; idempotencyCollision?: boolean }> {
    try {
      return await prisma.$transaction(
        async (tx) => {
        const silverRate = await SilverPricingService.getCurrentSilverRate(tx);

        // 1. Resolve product records, validate stocks & prices, and atomically decrement stock
        const resolvedItems: OrderItem[] = [];
        let subtotal = 0;

        for (const item of input.items) {
          const product = await tx.product.findFirst({
            where: { OR: [{ id: item.productId }, { sku: item.productId }] },
          });

          if (!product) {
            throw new Error(`Product ${item.productId} was not found in catalog.`);
          }

          if (product.status !== "ACTIVE") {
            throw new Error(`Product "${product.name}" is not currently available for purchase.`);
          }

          if (product.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}.`
            );
          }

          // Conditional atomic decrement prevents race-condition overselling
          const decremented = await tx.product.updateMany({
            where: {
              id: product.id,
              status: "ACTIVE",
              stock: { gte: item.quantity },
            },
            data: { stock: { decrement: item.quantity } },
          });

          if (decremented.count !== 1) {
            throw new Error(`Insufficient stock for "${product.name}".`);
          }

          // SERVER-SIDE PRICE COMPUTATION: ignore any client-supplied unitPrice
          const unitPrice = SilverPricingService.resolveOrderItemUnitPrice({
            price: product.price,
            matchSilverPrice: Boolean(product.matchSilverPrice),
            referenceSilverRate: product.referenceSilverRate,
            silverRate,
          });
          const totalPrice = unitPrice * item.quantity;
          subtotal += totalPrice;

          resolvedItems.push({
            productId: product.id,
            name: product.name,
            image: product.image,
            quantity: item.quantity,
            unitPrice,
            totalPrice,
            finish: item.finish || product.finishOptions[0] || "925 Sterling Silver",
            size: item.size || product.sizeOptions[0] || "Free Size",
          });

          await tx.inventoryAdjustment.create({
            data: {
              productId: product.id,
              previousStock: product.stock,
              newStock: product.stock - item.quantity,
              delta: -item.quantity,
              reason: `Order checkout deduction`,
              adjustedBy: "checkout_system",
            },
          });
        }

        // 2. Validate coupon strictly server-side inside transaction
        let discount = 0;
        let normalizedCouponCode: string | undefined;
        if (input.couponCode && input.couponCode.trim()) {
          const code = input.couponCode.toUpperCase().trim();
          const coupon = await tx.coupon.findUnique({ where: { code } });

          if (!coupon || !coupon.isActive) {
            throw new Error("Invalid or inactive coupon code.");
          }
          if (new Date(coupon.validUntil) < new Date()) {
            throw new Error("This coupon code has expired.");
          }
          if (subtotal < coupon.minOrderValue) {
            throw new Error(
              `Minimum order value of ₹${coupon.minOrderValue.toLocaleString()} required for code ${coupon.code}.`
            );
          }

          if (coupon.discountType === "FLAT") {
            discount = coupon.discountValue;
          } else if (coupon.discountType === "PERCENTAGE") {
            discount = Math.round((subtotal * coupon.discountValue) / 100);
            if (coupon.maxDiscount && discount > coupon.maxDiscount) {
              discount = coupon.maxDiscount;
            }
          }
          discount = Math.min(discount, subtotal);
          normalizedCouponCode = coupon.code;

          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }

        // 3. Taxes & Shipping (Standard 3% GST on fine silver, complimentary insured shipping)
        const taxableAmount = Math.max(0, subtotal - discount);
        const tax = Math.round(taxableAmount * 0.03);
        const shippingFee = 0;
        const totalAmount = taxableAmount + tax + shippingFee;

        // 4. Generate collision-resistant Order ID
        const randomSuffix = crypto.randomInt(100000, 999999);
        const orderId = `ORD-${new Date().getFullYear()}-${randomSuffix}`;

        // 5. Preserve registered user profile PII on unauthenticated checkout & upsert Customer
        let preserveExistingCustomerIdentity = false;
        if (input.isAuthenticatedCheckout === false && tx.user?.findUnique) {
          const registeredUser = await tx.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true },
          });
          if (registeredUser) {
            preserveExistingCustomerIdentity = true;
          }
        }

        const customerName = input.customer.name.trim();
        const customerPhone = input.customer.phone.trim();

        let customer: { id: string } | null = null;
        if (
          input.isAuthenticatedCheckout &&
          input.authenticatedCustomerId &&
          typeof tx.customer?.findUnique === "function" &&
          typeof tx.customer?.update === "function"
        ) {
          const authCustomer = await tx.customer.findUnique({
            where: { id: input.authenticatedCustomerId },
          });
          if (authCustomer) {
            customer = await tx.customer.update({
              where: { id: authCustomer.id },
              data: {
                ...(authCustomer.name ? {} : { name: customerName }),
                ...(!authCustomer.phone && customerPhone ? { phone: customerPhone } : {}),
                totalOrders: { increment: 1 },
                totalSpent: { increment: totalAmount },
              },
            });
          }
        }

        if (!customer) {
          customer = await tx.customer.upsert({
            where: { email: normalizedEmail },
            update: {
              ...(preserveExistingCustomerIdentity
                ? {}
                : { name: customerName, phone: customerPhone }),
              totalOrders: { increment: 1 },
              totalSpent: { increment: totalAmount },
            },
            create: {
              name: customerName,
              email: normalizedEmail,
              phone: customerPhone,
              totalOrders: 1,
              totalSpent: totalAmount,
            },
          });
        }

        // 6. Create Order and OrderItem records (preserving exact validated address fields)
        const addrCheck = validateShippingAddress(input.shippingAddress, {
          requireCountry: true,
        });
        if (!addrCheck.valid) {
          throw new Error(addrCheck.error);
        }
        const validatedAddr = addrCheck.address as {
          street: string;
          city: string;
          state: string;
          pincode: string;
          country: string;
        };

        const shippingAddress: ShippingAddress = {
          name: customerName,
          phone: customerPhone,
          street: validatedAddr.street,
          city: validatedAddr.city,
          state: validatedAddr.state,
          pincode: validatedAddr.pincode,
          country: validatedAddr.country,
        };

        const resolvedPaymentMethod =
          input.paymentMethod?.trim() || "Cash on Delivery";
        const lowerMethod = resolvedPaymentMethod.toLowerCase();
        const isCodOrder =
          lowerMethod.includes("cash") || lowerMethod.includes("cod");
        const initialOrderStatus: PrismaOrderStatus = isCodOrder
          ? "CONFIRMED"
          : "PENDING";

        const createdOrder = await tx.order.create({
          data: {
            id: orderId,
            userId:
              input.isAuthenticatedCheckout && input.authenticatedUserId
                ? input.authenticatedUserId
                : null,
            customerId: customer.id,
            customerName,
            customerEmail: normalizedEmail,
            customerPhone,
            shippingStreet: shippingAddress.street,
            shippingCity: shippingAddress.city,
            shippingState: shippingAddress.state,
            shippingPincode: shippingAddress.pincode,
            shippingCountry: shippingAddress.country,
            subtotal,
            discount,
            tax,
            shippingFee,
            totalAmount,
            couponCode: normalizedCouponCode,
            paymentStatus: "PENDING",
            paymentMethod: resolvedPaymentMethod,
            orderStatus: initialOrderStatus,
            notes: input.notes?.trim() || undefined,
            items: {
              create: resolvedItems.map((it) => ({
                productId: it.productId,
                productName: it.name,
                productImage: it.image,
                quantity: it.quantity,
                unitPrice: it.unitPrice,
                totalPrice: it.totalPrice,
                finish: it.finish,
                size: it.size,
              })),
            },
          },
          include: { items: true },
        });

        // 7. Persist idempotency claim inside the same atomic transaction so
        // failed checkouts roll back cleanly and concurrent duplicate requests collide via UNIQUE(keyHash).
        if (idempotency && typeof tx.orderIdempotencyKey?.create === "function") {
          await tx.orderIdempotencyKey.create({
            data: {
              keyHash: idempotency.keyHash,
              requestHash: idempotency.requestHash,
              orderId: createdOrder.id,
              expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
            },
          });
        }

        return {
          order: {
            id: createdOrder.id,
            customer: {
              id: customer.id,
              name: createdOrder.customerName,
              email: createdOrder.customerEmail,
              phone: createdOrder.customerPhone,
            },
            items: resolvedItems,
            shippingAddress,
            subtotal,
            discount,
            tax,
            shippingFee,
            totalAmount,
            couponCode: normalizedCouponCode,
            paymentStatus: createdOrder.paymentStatus.toLowerCase() as Order["paymentStatus"],
            paymentMethod: createdOrder.paymentMethod,
            orderStatus: createdOrder.orderStatus.toLowerCase() as OrderStatus,
            notes: createdOrder.notes || undefined,
            createdAt: createdOrder.createdAt.toISOString(),
            updatedAt: createdOrder.updatedAt.toISOString(),
          },
        };
        },
        { maxWait: 10000, timeout: 25000 }
      );
    } catch (err) {
      if (idempotency && isUniqueKeyError(err)) {
        return { idempotencyCollision: true };
      }
      return { error: err instanceof Error ? err.message : "Transactional checkout failed." };
    }
  }

  public static async updateOrderStatus(
    id: string,
    status?: OrderStatus,
    courier?: { name: string; trackingNumber: string; trackingUrl?: string },
    actorEmail?: string,
    options?: { clearTrackingUrl?: boolean; clearTracking?: boolean }
  ): Promise<Order | null> {
    const updatedRow = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) return null;

      const currentStatus = order.orderStatus.toLowerCase() as OrderStatus;
      const targetStatus = (status ? status.toLowerCase() : currentStatus) as OrderStatus;

      if (currentStatus === "cancelled") {
        throw new DomainError(
          "Order is already cancelled and cannot be modified or cancelled again.",
          409
        );
      }

      const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
      if (!allowed.includes(targetStatus)) {
        throw new DomainError(
          `Invalid order status transition from '${currentStatus}' to '${targetStatus}'.`,
          409
        );
      }

      if (targetStatus === "cancelled") {
        if (courier || options?.clearTracking || options?.clearTrackingUrl) {
          throw new DomainError(
            "Cannot modify courier tracking details while cancelling an order.",
            409
          );
        }
        // Atomic compare-and-set prevents duplicate stock restoration under concurrent requests
        const claim = await tx.order.updateMany({
          where: {
            id,
            orderStatus: { not: "CANCELLED" },
          },
          data: {
            orderStatus: "CANCELLED",
            courierName: order.courierName,
            trackingNumber: order.trackingNumber,
            trackingUrl: order.trackingUrl,
          },
        });

        if (claim.count !== 1) {
          throw new DomainError("Order was already cancelled concurrently.", 409);
        }

        for (const item of order.items) {
          if (item.productId) {
            const currentProduct = await tx.product.findUnique({
              where: { id: item.productId },
              select: { id: true, stock: true },
            });
            if (!currentProduct) continue;

            const previousStock = currentProduct.stock;
            const newStock = previousStock + item.quantity;

            await tx.product.update({
              where: { id: currentProduct.id },
              data: { stock: newStock },
            });

            await tx.inventoryAdjustment.create({
              data: {
                productId: currentProduct.id,
                previousStock,
                newStock,
                delta: item.quantity,
                reason: `Stock restored from cancelled order ${order.id}`,
                adjustedBy: actorEmail || "order_cancellation_system",
              },
            });
          }
        }

        if (order.couponCode) {
          await tx.coupon.updateMany({
            where: {
              code: order.couponCode.toUpperCase().trim(),
              usedCount: { gt: 0 },
            },
            data: {
              usedCount: { decrement: 1 },
            },
          });
        }

        // Reverse Customer aggregate counters atomically inside the same compare-and-set cancel claim
        if (tx.customer?.findUnique && tx.customer?.update) {
          const customerWhere = order.customerId
            ? { id: order.customerId }
            : { email: order.customerEmail.toLowerCase().trim() };
          const customerRow = await tx.customer.findUnique({
            where: customerWhere,
            select: { id: true, totalOrders: true, totalSpent: true },
          });
          if (customerRow) {
            await tx.customer.update({
              where: { id: customerRow.id },
              data: {
                totalOrders: Math.max(0, customerRow.totalOrders - 1),
                totalSpent: Math.max(0, customerRow.totalSpent - order.totalAmount),
              },
            });
          }
        }
      } else {
        const nextCourierName = options?.clearTracking
          ? null
          : courier?.name || order.courierName || null;
        const nextTrackingNumber = options?.clearTracking
          ? null
          : courier?.trackingNumber || order.trackingNumber || null;
        const nextTrackingUrl =
          options?.clearTracking || options?.clearTrackingUrl
            ? null
            : courier?.trackingUrl || order.trackingUrl || null;

        await tx.order.update({
          where: { id },
          data: {
            orderStatus: targetStatus.toUpperCase() as PrismaOrderStatus,
            courierName: nextCourierName,
            trackingNumber: nextTrackingNumber,
            trackingUrl: nextTrackingUrl,
          },
        });
      }

      return tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
    });

    return updatedRow ? mapPrismaOrderRow(updatedRow) : null;
  }

  /**
   * Manually confirms Cash on Delivery (COD) payment collection inside a transaction,
   * preventing duplicate confirmation and recording an audit trail row in PaymentTransaction.
   */
  public static async confirmCodPaymentCollected(
    id: string,
    actor: { userId: string; email: string; role: string }
  ): Promise<{
    order: Order;
    audit: {
      transactionId: string;
      confirmedAt: string;
      confirmedByEmail: string;
      confirmedByRole: string;
    };
  } | null> {
    const confirmedAtIso = new Date().toISOString();

    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) return null;

      const lowerMethod = order.paymentMethod.trim().toLowerCase();
      const isCodOrder = lowerMethod.includes("cash") || /\bcod\b/.test(lowerMethod);
      if (!isCodOrder) {
        throw new DomainError(
          "Only Cash on Delivery (COD) orders can be confirmed using COD payment collection.",
          409
        );
      }

      if (order.orderStatus === "CANCELLED") {
        throw new DomainError(
          "Cannot confirm COD payment for a cancelled order.",
          409
        );
      }

      if (order.paymentStatus === "PAID") {
        throw new DomainError(
          "Payment for this COD order has already been confirmed as PAID.",
          409
        );
      }

      if (order.paymentStatus !== "PENDING") {
        throw new DomainError(
          `Cannot confirm COD payment when payment status is '${order.paymentStatus.toLowerCase()}'.`,
          409
        );
      }

      const paymentRef = order.paymentId || `COD-${order.id}`;
      const claim = await tx.order.updateMany({
        where: {
          id: order.id,
          paymentStatus: "PENDING",
          orderStatus: { not: "CANCELLED" },
        },
        data: {
          paymentStatus: "PAID",
          paymentId: paymentRef,
        },
      });

      if (claim.count !== 1) {
        throw new DomainError(
          "COD payment was already confirmed or order status changed concurrently.",
          409
        );
      }

      const auditTx = await tx.paymentTransaction.create({
        data: {
          orderId: order.id,
          gateway: "COD",
          gatewayPaymentId: paymentRef,
          webhookEventId: `cod_confirm_${order.id}`,
          amount: order.totalAmount,
          currency: "INR",
          status: "SUCCESS",
          rawPayload: {
            event: "COD_PAYMENT_CONFIRMED",
            orderId: order.id,
            confirmedByUserId: actor.userId,
            confirmedByEmail: actor.email,
            confirmedByRole: actor.role,
            confirmedAt: confirmedAtIso,
            previousPaymentStatus: "PENDING",
            newPaymentStatus: "PAID",
          },
        },
      });

      const updatedRow = await tx.order.findUnique({
        where: { id: order.id },
        include: { items: true },
      });
      if (!updatedRow) return null;

      const mapped = mapPrismaOrderRow(updatedRow);
      const audit = {
        transactionId: auditTx.id,
        confirmedAt: confirmedAtIso,
        confirmedByEmail: actor.email,
        confirmedByRole: actor.role,
      };
      mapped.codAudit = audit;

      return { order: mapped, audit };
    });
  }
}
