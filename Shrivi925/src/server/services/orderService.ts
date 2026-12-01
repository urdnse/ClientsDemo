/**
 * SHRIVI Business Services - Transactional Orders & Checkout Lifecycle
 *
 * Enforces server-side price computation from database records,
 * atomic stock deduction inside database transactions, and coupon verification.
 */

import crypto from "crypto";
import { OrderStatus as PrismaOrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { Order, OrderItem, OrderStatus, ShippingAddress } from "../types/api";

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
}

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

interface CachedIdempotentOrder {
  expiresAt: number;
  promise: Promise<{ order?: Order; error?: string }>;
}

const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000;
const recentOrderRequests = new Map<string, CachedIdempotentOrder>();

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

export class OrderService {
  public static async listOrders(): Promise<Order[]> {
    try {
      const rows = await prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(mapPrismaOrderRow);
    } catch {
      return [];
    }
  }

  public static async listCustomerOrders(email: string): Promise<Order[]> {
    try {
      const rows = await prisma.order.findMany({
        where: { customerEmail: email.toLowerCase().trim() },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(mapPrismaOrderRow);
    } catch {
      return [];
    }
  }

  public static async getOrder(id: string): Promise<Order | null> {
    try {
      const row = await prisma.order.findUnique({
        where: { id },
        include: { items: true },
      });
      return row ? mapPrismaOrderRow(row) : null;
    } catch {
      return null;
    }
  }

  /**
   * Execute atomic order creation inside a database transaction.
   * Client-supplied prices, discounts, and totals are strictly ignored and resolved from the database.
   */
  public static async createOrder(
    input: CreateOrderInput
  ): Promise<{ order?: Order; error?: string }> {
    if (!input.items || input.items.length === 0) {
      return { error: "Cart is empty" };
    }

    if (!input.customer?.name?.trim() || !input.customer?.email?.trim() || !input.customer?.phone?.trim()) {
      return { error: "Customer details (name, email, phone) are required" };
    }

    if (
      !input.shippingAddress?.street?.trim() ||
      !input.shippingAddress?.city?.trim() ||
      !input.shippingAddress?.state?.trim() ||
      !input.shippingAddress?.pincode?.trim()
    ) {
      return { error: "Complete delivery address is required" };
    }

    for (const item of input.items) {
      if (!item?.productId || !Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 50) {
        return { error: "Invalid product quantity requested." };
      }
    }

    const normalizedEmail = input.customer.email.toLowerCase().trim();
    const idempotencyKey = input.idempotencyKey?.trim();

    if (idempotencyKey) {
      const now = Date.now();
      for (const [key, entry] of recentOrderRequests.entries()) {
        if (entry.expiresAt < now) {
          recentOrderRequests.delete(key);
        }
      }
      const cacheKey = `${normalizedEmail}:${idempotencyKey}`;
      const existingRequest = recentOrderRequests.get(cacheKey);
      if (existingRequest) {
        return existingRequest.promise;
      }

      const execution = this.executeOrderTransaction(input, normalizedEmail).then((res) => {
        if (res.error) {
          recentOrderRequests.delete(cacheKey);
        }
        return res;
      });
      recentOrderRequests.set(cacheKey, {
        expiresAt: now + IDEMPOTENCY_TTL_MS,
        promise: execution,
      });
      return execution;
    }

    return this.executeOrderTransaction(input, normalizedEmail);
  }

  private static async executeOrderTransaction(
    input: CreateOrderInput,
    normalizedEmail: string
  ): Promise<{ order?: Order; error?: string }> {
    try {
      return await prisma.$transaction(
        async (tx) => {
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
          const unitPrice = product.price;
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

        // 5. Upsert Customer
        const customerName = input.customer.name.trim();
        const customerPhone = input.customer.phone.trim();
        const customer = await tx.customer.upsert({
          where: { email: normalizedEmail },
          update: {
            name: customerName,
            totalOrders: { increment: 1 },
            totalSpent: { increment: totalAmount },
            phone: customerPhone,
          },
          create: {
            name: customerName,
            email: normalizedEmail,
            phone: customerPhone,
            totalOrders: 1,
            totalSpent: totalAmount,
          },
        });

        // 6. Create Order and OrderItem records
        const shippingAddress: ShippingAddress = {
          name: customerName,
          phone: customerPhone,
          street: input.shippingAddress.street.trim(),
          city: input.shippingAddress.city.trim(),
          state: input.shippingAddress.state.trim(),
          pincode: input.shippingAddress.pincode.trim(),
          country: input.shippingAddress.country?.trim() || "India",
        };

        const createdOrder = await tx.order.create({
          data: {
            id: orderId,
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
            paymentMethod: input.paymentMethod || "Cash on Delivery",
            orderStatus: "CONFIRMED",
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
            paymentStatus: "pending",
            paymentMethod: createdOrder.paymentMethod,
            orderStatus: "confirmed",
            notes: createdOrder.notes || undefined,
            createdAt: createdOrder.createdAt.toISOString(),
            updatedAt: createdOrder.updatedAt.toISOString(),
          },
        };
        },
        { maxWait: 10000, timeout: 25000 }
      );
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Transactional checkout failed." };
    }
  }

  public static async updateOrderStatus(
    id: string,
    status: OrderStatus,
    courier?: { name: string; trackingNumber: string; trackingUrl?: string }
  ): Promise<Order | null> {
    try {
      const order = await prisma.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!order) return null;

      const previousStatus = order.orderStatus;

      // If order is cancelled, restore stock atomically in transaction!
      if (status.toUpperCase() === "CANCELLED" && previousStatus !== "CANCELLED") {
        await prisma.$transaction(async (tx) => {
          for (const item of order.items) {
            if (item.productId) {
              await tx.product.update({
                where: { id: item.productId },
                data: { stock: { increment: item.quantity } },
              });
              await tx.inventoryAdjustment.create({
                data: {
                  productId: item.productId,
                  previousStock: 0,
                  newStock: item.quantity,
                  delta: item.quantity,
                  reason: `Stock restored from cancelled order ${order.id}`,
                  adjustedBy: "order_cancellation_system",
                },
              });
            }
          }

          await tx.order.update({
            where: { id },
            data: {
              orderStatus: "CANCELLED",
              courierName: courier?.name || order.courierName,
              trackingNumber: courier?.trackingNumber || order.trackingNumber,
              trackingUrl: courier?.trackingUrl || order.trackingUrl,
            },
          });
        });
      } else {
        await prisma.order.update({
          where: { id },
          data: {
            orderStatus: status.toUpperCase() as PrismaOrderStatus,
            courierName: courier?.name || order.courierName,
            trackingNumber: courier?.trackingNumber || order.trackingNumber,
            trackingUrl: courier?.trackingUrl || order.trackingUrl,
          },
        });
      }

      return this.getOrder(id);
    } catch {
      return null;
    }
  }
}
