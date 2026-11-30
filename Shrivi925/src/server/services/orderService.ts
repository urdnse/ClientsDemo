/**
 * SHRIVI Business Services - Orders & Checkout Lifecycle
 */

import { serverDb } from "../db/database";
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
  public static listOrders() {
    return serverDb.getAllOrders();
  }

  public static getOrder(id: string): Order | null {
    return serverDb.getOrderById(id) || null;
  }

  public static createOrder(input: CreateOrderInput): { order?: Order; error?: string } {
    if (!input.items || input.items.length === 0) {
      return { error: "Cart is empty" };
    }

    if (!input.customer?.name || !input.customer?.email || !input.customer?.phone) {
      return { error: "Customer details (name, email, phone) are required" };
    }

    if (!input.shippingAddress?.street || !input.shippingAddress?.pincode) {
      return { error: "Complete delivery address is required" };
    }

    // 1. Verify product availability and prepare line items
    const resolvedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of input.items) {
      const product = serverDb.getProductByIdOrSlug(item.productId);
      if (!product) {
        return { error: `Product with ID ${item.productId} not found` };
      }

      if (product.stock < item.quantity) {
        return {
          error: `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`,
        };
      }

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      resolvedItems.push({
        productId: product.id,
        name: product.name,
        image: product.image,
        quantity: item.quantity,
        unitPrice: product.price,
        totalPrice: itemTotal,
        finish: item.finish || product.finishOptions[0] || "925 Sterling Silver",
        size: item.size || product.sizeOptions[0] || "Free Size",
      });
    }

    // 2. Coupon Validation
    let discount = 0;
    if (input.couponCode) {
      const couponCheck = CouponService.validateCoupon(input.couponCode, subtotal);
      if (couponCheck.valid) {
        discount = couponCheck.discountAmount || 0;
      }
    }

    // 3. Taxes & Shipping (Standard complimentary insured shipping for SHRIVI)
    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableAmount * 0.03); // 3% GST on fine jewellery
    const shippingFee = 0; // Complimentary signature delivery
    const totalAmount = taxableAmount + tax + shippingFee;

    // 4. Atomically decrement stock
    for (const item of resolvedItems) {
      serverDb.updateProductStock(item.productId, -item.quantity, false);
    }

    // 5. Generate Order ID
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `ORD-${new Date().getFullYear()}-${randomSuffix}`;

    const newOrder: Order = {
      id: orderId,
      customer: input.customer,
      items: resolvedItems,
      shippingAddress: input.shippingAddress,
      subtotal,
      discount,
      tax,
      shippingFee,
      totalAmount,
      couponCode: input.couponCode,
      paymentStatus: input.paymentMethod === "Cash on Delivery" ? "pending" : "paid",
      paymentMethod: input.paymentMethod || "UPI",
      orderStatus: "confirmed",
      notes: input.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    serverDb.saveOrder(newOrder);

    // 6. Update or register customer record
    if (input.customer.email) {
      const existingCustomer = serverDb
        .getAllCustomers()
        .find((c) => c.email.toLowerCase() === input.customer.email.toLowerCase());

      if (existingCustomer) {
        existingCustomer.totalOrders += 1;
        existingCustomer.totalSpent += totalAmount;
        serverDb.saveCustomer(existingCustomer);
      } else {
        const newCustomer = {
          id: `CUST-${Date.now().toString().slice(-4)}`,
          name: input.customer.name,
          email: input.customer.email,
          phone: input.customer.phone,
          totalOrders: 1,
          totalSpent: totalAmount,
          addresses: [
            {
              id: `addr_${Date.now()}`,
              type: "home" as const,
              isDefault: true,
              street: input.shippingAddress.street,
              city: input.shippingAddress.city,
              state: input.shippingAddress.state,
              pincode: input.shippingAddress.pincode,
            },
          ],
          status: "active" as const,
          createdAt: new Date().toISOString(),
        };
        serverDb.saveCustomer(newCustomer);
      }
    }

    return { order: newOrder };
  }

  public static updateOrderStatus(
    id: string,
    status: OrderStatus,
    courier?: { name: string; trackingNumber: string; trackingUrl?: string }
  ): Order | null {
    const order = serverDb.getOrderById(id);
    if (!order) return null;

    const previousStatus = order.orderStatus;
    order.orderStatus = status;

    if (courier) {
      order.courier = courier;
    }

    // If order was cancelled and wasn't already cancelled, restore stock!
    if (status === "cancelled" && previousStatus !== "cancelled") {
      for (const item of order.items) {
        serverDb.updateProductStock(item.productId, item.quantity, false);
      }
    }

    if (status === "delivered") {
      order.paymentStatus = "paid";
    }

    return serverDb.saveOrder(order);
  }
}
