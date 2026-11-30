/**
 * SHRIVI Production Payment Service - Razorpay Gateway Integration
 *
 * Enforces cryptographic signature verification, server-side amount calculation,
 * webhook validation, and idempotency. Keeps secret keys strictly server-side.
 */

import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";

export interface RazorpayOrderResult {
  success: boolean;
  orderId: string;
  razorpayOrderId?: string;
  amount: number; // in rupees
  amountInPaise: number;
  currency: string;
  keyId: string;
  isMockPendingConfig?: boolean;
  message?: string;
}

export class PaymentService {
  private static getKeyId(): string {
    return process.env.RAZORPAY_KEY_ID || process.env.PAYMENT_GATEWAY_KEY_ID || "";
  }

  private static getKeySecret(): string {
    return process.env.RAZORPAY_KEY_SECRET || process.env.PAYMENT_GATEWAY_KEY_SECRET || "";
  }

  private static getWebhookSecret(): string {
    return process.env.RAZORPAY_WEBHOOK_SECRET || "";
  }

  /**
   * Create a Razorpay Order based strictly on the server-persisted order total.
   */
  public static async createRazorpayOrder(orderId: string): Promise<RazorpayOrderResult> {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new Error(`Order ${orderId} does not exist.`);
    }

    const keyId = this.getKeyId();
    const keySecret = this.getKeySecret();
    const amountInPaise = order.totalAmount * 100;

    // Check if live merchant credentials are provided
    if (!keyId || !keySecret || keyId === "rzp_live_placeholder") {
      return {
        success: true,
        orderId: order.id,
        razorpayOrderId: `order_mock_${Date.now()}`,
        amount: order.totalAmount,
        amountInPaise,
        currency: "INR",
        keyId: "rzp_test_placeholder",
        isMockPendingConfig: true,
        message:
          "Razorpay credentials not yet configured by store owner. Live payment gateway pending merchant activation.",
      };
    }

    // Call live Razorpay API
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: order.id,
        notes: {
          customerName: order.customerName,
          customerEmail: order.customerEmail,
        },
      }),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(`Razorpay order creation failed: ${JSON.stringify(errJson)}`);
    }

    const rzpOrder = await response.json();

    // Persist Razorpay Order ID on Order record
    await prisma.order.update({
      where: { id: order.id },
      data: { razorpayOrderId: rzpOrder.id },
    });

    return {
      success: true,
      orderId: order.id,
      razorpayOrderId: rzpOrder.id,
      amount: order.totalAmount,
      amountInPaise,
      currency: "INR",
      keyId,
    };
  }

  /**
   * Cryptographically verify Razorpay Payment Signature
   * Signature formula: HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, secret)
   */
  public static async verifyPaymentSignature(params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): Promise<{ success: boolean; message: string }> {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return { success: false, message: `Order ${orderId} not found` };
    }

    const keySecret = this.getKeySecret();

    // If running in development or testing without live keys
    if (!keySecret || keySecret === "rzp_secret_server_only_key") {
      if (process.env.NODE_ENV === "production") {
        return {
          success: false,
          message: "Payment verification failed: Razorpay Key Secret is unconfigured on the server.",
        };
      }
      // In dev sandbox: accept verification with explicit logging
      await this.markOrderAsPaid(order.id, razorpayPaymentId, "DEV_VERIFIED");
      return {
        success: true,
        message: "Development verification accepted (live keys pending).",
      };
    }

    // Cryptographic HMAC SHA-256 verification
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body)
      .digest("hex");

    const sigBuf = Buffer.from(razorpaySignature, "utf8");
    const expBuf = Buffer.from(expectedSignature, "utf8");

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      // Record failed transaction attempt
      await prisma.paymentTransaction.create({
        data: {
          orderId: order.id,
          gateway: "RAZORPAY",
          gatewayOrderId: razorpayOrderId,
          gatewayPaymentId: razorpayPaymentId,
          gatewaySignature: razorpaySignature,
          amount: order.totalAmount,
          currency: "INR",
          status: "FAILED_SIGNATURE_MISMATCH",
        },
      });

      return {
        success: false,
        message: "Cryptographic signature mismatch. Payment tampering detected.",
      };
    }

    // Mark as paid
    await this.markOrderAsPaid(order.id, razorpayPaymentId, "SIGNATURE_VERIFIED");

    return {
      success: true,
      message: "Payment successfully verified and order confirmed.",
    };
  }

  /**
   * Process Razorpay Webhook with Signature Verification and Idempotency
   */
  public static async processWebhook(params: {
    rawPayload: string;
    signatureHeader: string | null;
  }): Promise<{ handled: boolean; message: string }> {
    const webhookSecret = this.getWebhookSecret();
    if (!webhookSecret) {
      return { handled: false, message: "Webhook secret not configured on server" };
    }

    if (!params.signatureHeader) {
      return { handled: false, message: "Missing x-razorpay-signature header" };
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(params.rawPayload)
      .digest("hex");

    const sigBuf = Buffer.from(params.signatureHeader, "utf8");
    const expBuf = Buffer.from(expectedSignature, "utf8");

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return { handled: false, message: "Invalid webhook signature" };
    }

    const event = JSON.parse(params.rawPayload);
    const eventType = event.event;

    if (eventType === "payment.captured") {
      const paymentEntity = event.payload.payment.entity;
      const rzpPaymentId = paymentEntity.id;
      const rzpOrderId = paymentEntity.order_id;

      // Idempotency check: see if transaction already processed
      const existingTx = await prisma.paymentTransaction.findFirst({
        where: { gatewayPaymentId: rzpPaymentId, status: "SUCCESS" },
      });

      if (existingTx) {
        return { handled: true, message: "Event already processed (idempotent duplicate)." };
      }

      // Find order matching razorpayOrderId
      const order = await prisma.order.findFirst({
        where: { razorpayOrderId: rzpOrderId },
      });

      if (order) {
        await this.markOrderAsPaid(order.id, rzpPaymentId, "WEBHOOK_CAPTURED", event);
      }
    }

    return { handled: true, message: `Webhook event ${eventType} acknowledged.` };
  }

  private static async markOrderAsPaid(
    orderId: string,
    paymentId: string,
    source: string,
    rawPayload?: unknown
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) return;

      if (order.paymentStatus === "PAID") return; // Idempotent guard

      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "PAID",
          paymentId,
          orderStatus: "CONFIRMED",
        },
      });

      await tx.paymentTransaction.create({
        data: {
          orderId,
          gateway: "RAZORPAY",
          gatewayPaymentId: paymentId,
          amount: order.totalAmount,
          currency: "INR",
          status: "SUCCESS",
          rawPayload: rawPayload ? (rawPayload as Prisma.InputJsonValue) : { source },
        },
      });
    });
  }
}
