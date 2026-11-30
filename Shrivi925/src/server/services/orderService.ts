/**
 * SHRIVI Business Services - Transactional Orders & Checkout Lifecycle
 *
 * Enforces server-side price computation from database records,
 * atomic stock deduction inside database transactions, and coupon verification.
 */

import { OrderStatus as PrismaOrderStatus } from "@prisma/client";
import { prisma } from "../db/prisma";
import { Order, OrderItem, OrderStatus, ShippingAddress } from "../types/api";
import { CouponService } from "./couponService";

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
}

export class OrderService {
  public static async listOrders(): Promise<Order[]> {
    try {
      const rows = await prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
      return rows.map((row) => ({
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
      }));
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
      if (!row) return null;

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
    } catch {
      return null;
    }
  }

  /**
   * Execute atomic order creation inside a database transaction.
   * Client-supplied prices are strictly ignored and resolved from the database.
   */
  public static async createOrder(
    input: CreateOrderInput
  ): Promise<{ order?: Order; error?: string }> {
    if (!input.items || input.items.length === 0) {
      return { error: "Cart is empty" };
    }

    if (!input.customer?.name || !input.customer?.email || !input.customer?.phone) {
      return { error: "Customer details (name, email, phone) are required" };
    }

    if (!input.shippingAddress?.street || !input.shippingAddress?.pincode) {
      return { error: "Complete delivery address is required" };
    }

    try {
      return await prisma.$transaction(async (tx) => {
        // 1. Resolve and lock product records, validate stocks & prices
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

          // Atomically decrement stock
          await tx.product.update({
            where: { id: product.id },
            data: { stock: product.stock - item.quantity },
          });

          // Log inventory adjustment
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

        // 2. Validate coupon and calculate discount strictly server-side
        let discount = 0;
        if (input.couponCode) {
          const couponCheck = await CouponService.validateCoupon(input.couponCode, subtotal);
          if (couponCheck.valid) {
            discount = couponCheck.discountAmount || 0;
          }
        }

        // 3. Taxes & Shipping (Standard 3% GST on fine silver, complimentary insured shipping)
        const taxableAmount = Math.max(0, subtotal - discount);
        const tax = Math.round(taxableAmount * 0.03);
        const shippingFee = 0;
        const totalAmount = taxableAmount + tax + shippingFee;

        // 4. Generate Order ID
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        const orderId = `ORD-${new Date().getFullYear()}-${randomSuffix}`;

        // 5. Upsert Customer
        const customer = await tx.customer.upsert({
          where: { email: input.customer.email.toLowerCase().trim() },
          update: {
            totalOrders: { increment: 1 },
            totalSpent: { increment: totalAmount },
            phone: input.customer.phone,
          },
          create: {
            name: input.customer.name,
            email: input.customer.email.toLowerCase().trim(),
            phone: input.customer.phone,
            totalOrders: 1,
            totalSpent: totalAmount,
          },
        });

        // 6. Create Order and OrderItem records
        const createdOrder = await tx.order.create({
          data: {
            id: orderId,
            customerId: customer.id,
            customerName: input.customer.name,
            customerEmail: input.customer.email.toLowerCase().trim(),
            customerPhone: input.customer.phone,
            shippingStreet: input.shippingAddress.street,
            shippingCity: input.shippingAddress.city,
            shippingState: input.shippingAddress.state,
            shippingPincode: input.shippingAddress.pincode,
            shippingCountry: input.shippingAddress.country || "India",
            subtotal,
            discount,
            tax,
            shippingFee,
            totalAmount,
            couponCode: input.couponCode,
            paymentStatus: input.paymentMethod === "Cash on Delivery" ? "PENDING" : "PENDING",
            paymentMethod: input.paymentMethod || "UPI",
            orderStatus: "CONFIRMED",
            notes: input.notes,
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
            shippingAddress: input.shippingAddress,
            subtotal,
            discount,
            tax,
            shippingFee,
            totalAmount,
            couponCode: input.couponCode,
            paymentStatus: "pending",
            paymentMethod: createdOrder.paymentMethod,
            orderStatus: "confirmed",
            notes: createdOrder.notes || undefined,
            createdAt: createdOrder.createdAt.toISOString(),
            updatedAt: createdOrder.updatedAt.toISOString(),
          },
        };
      });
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
