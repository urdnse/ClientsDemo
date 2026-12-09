/**
 * SHRIVI Production Payment Service - Razorpay Gateway Integration
 *
 * Enforces server-side configuration checks, server-only INR order totals,
 * cryptographic HMAC-SHA256 verification, strict order/amount/currency validation,
 * idempotent order & webhook handling, and atomic PaymentTransaction persistence.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import {
  createGatewayOrder,
  fetchGatewayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../payments/razorpayClient";
import {
  getPublicRazorpayKeyId,
  getRazorpayCredentials,
  getRazorpayWebhookSecret,
  RazorpayConfigError,
} from "../payments/razorpayConfig";

export class PaymentServiceError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = "PAYMENT_ERROR") {
    super(message);
    this.name = "PaymentServiceError";
    this.status = status;
    this.code = code;
  }
}

export interface RazorpayOrderResult {
  success: boolean;
  orderId: string;
  razorpayOrderId: string;
  amount: number; // in INR rupees
  amountInPaise: number;
  currency: "INR";
  keyId: string;
  reused?: boolean;
  message?: string;
}

export interface PaymentVerificationResult {
  success: boolean;
  status: number;
  orderId: string;
  paymentId?: string;
  paymentStatus?: "pending" | "paid" | "failed" | "refunded";
  alreadyVerified?: boolean;
  message: string;
}

export interface WebhookProcessResult {
  handled: boolean;
  status: number;
  alreadyProcessed?: boolean;
  message: string;
}

export interface PaymentServiceDeps {
  db?: typeof prisma;
  fetchFn?: typeof fetch;
}

const TX_OPTIONS = { maxWait: 10000, timeout: 20000 };
const inFlightOrderCreations = new Map<string, Promise<RazorpayOrderResult>>();

function sanitizePaymentMetadata(payload: Record<string, unknown>): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(payload)) as Prisma.InputJsonValue;
}

function isUniqueConstraintError(error: unknown, fieldName?: string): boolean {
  const errObj =
    typeof error === "object" && error !== null
      ? (error as { code?: unknown; meta?: { target?: unknown } })
      : null;

  const isP2002 =
    (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") ||
    errObj?.code === "P2002";

  if (!isP2002) {
    return false;
  }

  if (!fieldName) {
    return true;
  }

  const target = errObj?.meta?.target;
  if (Array.isArray(target)) {
    return target.some((item) => String(item).includes(fieldName));
  }
  if (typeof target === "string") {
    return target.includes(fieldName);
  }
  return false;
}

export class PaymentService {
  /**
   * Create (or idempotently reuse) a Razorpay Order based strictly on the server-persisted Order total.
   */
  public static async createRazorpayOrder(
    orderId: string,
    deps: PaymentServiceDeps = {}
  ): Promise<RazorpayOrderResult> {
    const db = deps.db ?? prisma;
    const cleanOrderId = orderId?.trim();
    if (!cleanOrderId) {
      throw new PaymentServiceError(400, "orderId is required", "INVALID_ORDER_ID");
    }

    const existingInFlight = inFlightOrderCreations.get(cleanOrderId);
    if (existingInFlight) {
      return existingInFlight;
    }

    const execution = this.executeCreateRazorpayOrder(cleanOrderId, db, deps.fetchFn).finally(
      () => {
        inFlightOrderCreations.delete(cleanOrderId);
      }
    );

    inFlightOrderCreations.set(cleanOrderId, execution);
    return execution;
  }

  private static async executeCreateRazorpayOrder(
    orderId: string,
    db: typeof prisma,
    fetchFn?: typeof fetch
  ): Promise<RazorpayOrderResult> {
    const creds = getRazorpayCredentials();

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new PaymentServiceError(404, `Order ${orderId} does not exist.`, "ORDER_NOT_FOUND");
    }

    if (order.orderStatus === "CANCELLED") {
      throw new PaymentServiceError(
        400,
        "Cannot create payment for a cancelled order.",
        "ORDER_CANCELLED"
      );
    }

    const methodLower = (order.paymentMethod || "").toLowerCase();
    if (methodLower.includes("cash") || methodLower.includes("cod")) {
      throw new PaymentServiceError(
        400,
        "Online payment cannot be initiated for a Cash on Delivery order.",
        "INVALID_PAYMENT_METHOD"
      );
    }

    if (order.paymentStatus === "PAID") {
      throw new PaymentServiceError(409, "Order has already been paid.", "ORDER_ALREADY_PAID");
    }

    if (order.paymentStatus === "REFUNDED") {
      throw new PaymentServiceError(
        400,
        "Cannot create payment for a refunded order.",
        "ORDER_REFUNDED"
      );
    }

    if (!Number.isInteger(order.totalAmount) || order.totalAmount <= 0) {
      throw new PaymentServiceError(400, "Invalid payable order total.", "INVALID_ORDER_AMOUNT");
    }

    const amountInPaise = order.totalAmount * 100;
    const publicKeyId = getPublicRazorpayKeyId() || creds.keyId;

    // Idempotent reuse of an already created Razorpay Order for this pending/failed SHRIVI order
    if (order.razorpayOrderId) {
      const existingTx = await db.paymentTransaction.findFirst({
        where: {
          orderId: order.id,
          gatewayOrderId: order.razorpayOrderId,
          status: "CREATED",
        },
      });

      if (!existingTx) {
        await db.paymentTransaction.create({
          data: {
            orderId: order.id,
            gateway: "RAZORPAY",
            gatewayOrderId: order.razorpayOrderId,
            amount: order.totalAmount,
            currency: "INR",
            status: "CREATED",
            rawPayload: { source: "REUSED_EXISTING_RZP_ORDER" },
          },
        });
      }

      return {
        success: true,
        orderId: order.id,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.totalAmount,
        amountInPaise,
        currency: "INR",
        keyId: publicKeyId,
        reused: true,
      };
    }

    const rzpOrder = await createGatewayOrder({
      orderId: order.id,
      amountInPaise,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      keyId: creds.keyId,
      keySecret: creds.keySecret,
      fetchFn,
    });

    let persistedRzpOrderId: string;
    try {
      persistedRzpOrderId = await db.$transaction(async (tx) => {
        const freshOrder = await tx.order.findUnique({ where: { id: order.id } });
        if (!freshOrder) {
          throw new PaymentServiceError(404, `Order ${order.id} does not exist.`, "ORDER_NOT_FOUND");
        }
        if (freshOrder.orderStatus === "CANCELLED") {
          throw new PaymentServiceError(400, "Cannot create payment for a cancelled order.", "ORDER_CANCELLED");
        }
        if (freshOrder.paymentStatus === "REFUNDED") {
          throw new PaymentServiceError(400, "Cannot create payment for a refunded order.", "ORDER_REFUNDED");
        }
        if (freshOrder.paymentStatus === "PAID") {
          throw new PaymentServiceError(409, "Order has already been paid.", "ORDER_ALREADY_PAID");
        }
        if (freshOrder.razorpayOrderId) {
          return freshOrder.razorpayOrderId;
        }

        await tx.order.update({
          where: { id: order.id },
          data: { razorpayOrderId: rzpOrder.id },
        });

        await tx.paymentTransaction.create({
          data: {
            orderId: order.id,
            gateway: "RAZORPAY",
            gatewayOrderId: rzpOrder.id,
            amount: order.totalAmount,
            currency: "INR",
            status: "CREATED",
            rawPayload: sanitizePaymentMetadata({
              id: rzpOrder.id,
              amount: rzpOrder.amount,
              currency: rzpOrder.currency,
              receipt: rzpOrder.receipt ?? order.id,
              gatewayStatus: rzpOrder.status ?? "created",
            }),
          },
        });

        return rzpOrder.id;
      }, TX_OPTIONS);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const currentOrder = await db.order.findUnique({ where: { id: order.id } });
        if (currentOrder?.razorpayOrderId) {
          persistedRzpOrderId = currentOrder.razorpayOrderId;
        } else {
          throw new PaymentServiceError(
            409,
            "Razorpay order reference is already linked to another order.",
            "RAZORPAY_ORDER_CONFLICT"
          );
        }
      } else {
        throw error;
      }
    }

    return {
      success: true,
      orderId: order.id,
      razorpayOrderId: persistedRzpOrderId,
      amount: order.totalAmount,
      amountInPaise,
      currency: "INR",
      keyId: publicKeyId,
      reused: persistedRzpOrderId !== rzpOrder.id,
    };
  }

  /**
   * Cryptographically verify a Razorpay checkout signature and confirm amount, currency,
   * order association, and payment status against Razorpay's API before marking paid.
   */
  public static async verifyPaymentSignature(
    params: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      expectedAmountInPaise?: number;
      expectedCurrency?: string;
    },
    deps: PaymentServiceDeps = {}
  ): Promise<PaymentVerificationResult> {
    const db = deps.db ?? prisma;
    const creds = getRazorpayCredentials();

    const orderId = params.orderId?.trim();
    const razorpayOrderId = params.razorpayOrderId?.trim();
    const razorpayPaymentId = params.razorpayPaymentId?.trim();
    const razorpaySignature = params.razorpaySignature?.trim();

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return {
        success: false,
        status: 400,
        orderId: orderId || "",
        message: "orderId, razorpayOrderId, razorpayPaymentId, and razorpaySignature are required.",
      };
    }

    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return { success: false, status: 404, orderId, message: `Order ${orderId} not found.` };
    }

    if (order.paymentStatus === "PAID") {
      if (order.paymentId === razorpayPaymentId) {
        return {
          success: true,
          status: 200,
          orderId: order.id,
          paymentId: razorpayPaymentId,
          paymentStatus: "paid",
          alreadyVerified: true,
          message: "Payment already verified for this order.",
        };
      }
      return {
        success: false,
        status: 409,
        orderId: order.id,
        paymentStatus: "paid",
        message: "Order is already paid with a different payment reference.",
      };
    }

    if (order.orderStatus === "CANCELLED") {
      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Cannot verify payment for a cancelled order.",
      };
    }

    // Prevent reusing a single successful Razorpay payment ID across different SHRIVI orders
    const replayedSuccess = await db.paymentTransaction.findFirst({
      where: { gatewayPaymentId: razorpayPaymentId, status: "SUCCESS" },
    });
    if (replayedSuccess && replayedSuccess.orderId !== order.id) {
      return {
        success: false,
        status: 409,
        orderId: order.id,
        message: "Payment ID is already associated with another order.",
      };
    }

    // Strict SHRIVI Order <-> Razorpay Order association check
    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpayOrderId) {
      await this.recordAuditTransaction(db, {
        orderId: order.id,
        gatewayOrderId: razorpayOrderId,
        gatewayPaymentId: razorpayPaymentId,
        gatewaySignature: razorpaySignature,
        amount: order.totalAmount,
        currency: "INR",
        status: "FAILED_ORDER_MISMATCH",
        rawPayload: { expectedRazorpayOrderId: order.razorpayOrderId ?? null },
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Razorpay order ID does not match this SHRIVI order.",
      };
    }

    // Optional caller-provided hints must never violate INR / order total
    if (params.expectedCurrency && params.expectedCurrency.trim().toUpperCase() !== "INR") {
      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Invalid currency: only INR payments are accepted.",
      };
    }

    const expectedPaise = order.totalAmount * 100;
    if (
      params.expectedAmountInPaise !== undefined &&
      Number(params.expectedAmountInPaise) !== expectedPaise
    ) {
      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Payment amount does not match the order total.",
      };
    }

    // Constant-time HMAC SHA-256 signature verification
    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      keySecret: creds.keySecret,
    });

    if (!signatureValid) {
      await this.recordAuditTransaction(db, {
        orderId: order.id,
        gatewayOrderId: razorpayOrderId,
        gatewayPaymentId: razorpayPaymentId,
        gatewaySignature: razorpaySignature,
        amount: order.totalAmount,
        currency: "INR",
        status: "FAILED_SIGNATURE_MISMATCH",
        rawPayload: { source: "SIGNATURE_CHECK" },
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Cryptographic signature verification failed.",
      };
    }

    // Authoritative Razorpay Payment API fetch to verify amount, currency, order binding, and state
    const gatewayPayment = await fetchGatewayPayment({
      razorpayPaymentId,
      keyId: creds.keyId,
      keySecret: creds.keySecret,
      fetchFn: deps.fetchFn,
    });

    const validationError = await this.validateGatewayPaymentEntity(db, order, gatewayPayment, {
      gatewayOrderId: razorpayOrderId,
      gatewaySignature: razorpaySignature,
      source: "VERIFY_ENDPOINT",
    });

    if (validationError) {
      return validationError;
    }

    if (gatewayPayment.status === "failed") {
      await this.recordFailedOrderPayment(db, {
        orderId: order.id,
        gatewayOrderId: razorpayOrderId,
        gatewayPaymentId: razorpayPaymentId,
        amount: order.totalAmount,
        currency: "INR",
        rawPayload: sanitizePaymentMetadata({
          source: "VERIFY_GATEWAY_FAILED",
          gatewayStatus: gatewayPayment.status,
          errorCode: gatewayPayment.error_code ?? null,
        }),
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        paymentId: razorpayPaymentId,
        paymentStatus: "failed",
        message: gatewayPayment.error_description || "Payment failed at Razorpay gateway.",
      };
    }

    if (gatewayPayment.status !== "captured" && gatewayPayment.status !== "authorized") {
      return {
        success: false,
        status: 400,
        orderId: order.id,
        paymentId: razorpayPaymentId,
        message: `Payment is not in a confirmable state (${gatewayPayment.status}).`,
      };
    }

    const confirmResult = await this.confirmOrderPayment(db, {
      orderId: order.id,
      gatewayOrderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      gatewaySignature: razorpaySignature,
      amount: order.totalAmount,
      rawPayload: sanitizePaymentMetadata({
        source: "SIGNATURE_VERIFIED",
        method: gatewayPayment.method ?? null,
        gatewayStatus: gatewayPayment.status,
      }),
    });

    if (confirmResult.conflict) {
      return {
        success: false,
        status: 409,
        orderId: order.id,
        paymentStatus: "paid",
        message: "Order is already paid with a different payment reference.",
      };
    }

    return {
      success: true,
      status: 200,
      orderId: order.id,
      paymentId: razorpayPaymentId,
      paymentStatus: "paid",
      alreadyVerified: confirmResult.alreadyProcessed,
      message: confirmResult.alreadyProcessed
        ? "Payment already verified for this order."
        : "Payment successfully verified and order confirmed.",
    };
  }

  /**
   * Process Razorpay Webhooks using raw-body HMAC-SHA256 verification, strict amount/currency
   * validation, and idempotent PaymentTransaction persistence.
   */
  public static async processWebhook(
    params: {
      rawPayload: string;
      signatureHeader: string | null;
      webhookEventId?: string | null;
    },
    deps: PaymentServiceDeps = {}
  ): Promise<WebhookProcessResult> {
    const db = deps.db ?? prisma;
    const webhookSecret = getRazorpayWebhookSecret();

    if (!params.rawPayload || !params.signatureHeader?.trim()) {
      return {
        handled: false,
        status: 401,
        message: "Missing raw payload or x-razorpay-signature header.",
      };
    }

    const validSignature = verifyRazorpayWebhookSignature({
      rawBody: params.rawPayload,
      signatureHeader: params.signatureHeader,
      webhookSecret,
    });

    if (!validSignature) {
      return {
        handled: false,
        status: 401,
        message: "Invalid webhook signature.",
      };
    }

    const webhookEventId = params.webhookEventId?.trim() || null;
    if (webhookEventId) {
      const existingEventTx = await db.paymentTransaction.findFirst({
        where: { webhookEventId },
      });
      if (existingEventTx) {
        return {
          handled: true,
          status: 200,
          alreadyProcessed: true,
          message: "Duplicate webhook event ignored idempotently.",
        };
      }
    }

    let event: {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            status?: string;
            method?: string;
            error_code?: string | null;
            error_description?: string | null;
          };
        };
      };
    };

    try {
      event = JSON.parse(params.rawPayload);
    } catch {
      return {
        handled: false,
        status: 400,
        message: "Malformed webhook JSON payload.",
      };
    }

    const eventType = event?.event;
    if (!eventType) {
      return { handled: false, status: 400, message: "Missing webhook event type." };
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const entity = event.payload?.payment?.entity;
      const rzpPaymentId = entity?.id?.trim();
      const rzpOrderId = entity?.order_id?.trim();

      if (!rzpPaymentId || !rzpOrderId) {
        return {
          handled: false,
          status: 400,
          message: "Webhook payment entity missing payment or order identifier.",
        };
      }

      const replayedSuccess = await db.paymentTransaction.findFirst({
        where: { gatewayPaymentId: rzpPaymentId, status: "SUCCESS" },
      });

      const order = await db.order.findFirst({
        where: { razorpayOrderId: rzpOrderId },
      });

      if (!order) {
        return {
          handled: true,
          status: 200,
          message: `No matching SHRIVI order for Razorpay order ${rzpOrderId}; acknowledged.`,
        };
      }

      if (replayedSuccess && replayedSuccess.orderId !== order.id) {
        return {
          handled: false,
          status: 409,
          message: "Payment ID already applied to another order.",
        };
      }

      if (order.paymentStatus === "PAID") {
        if (order.paymentId === rzpPaymentId || replayedSuccess) {
          return {
            handled: true,
            status: 200,
            alreadyProcessed: true,
            message: "Duplicate webhook event ignored idempotently.",
          };
        }

        return {
          handled: true,
          status: 200,
          alreadyProcessed: true,
          message: "Order already marked PAID with another payment ID; conflicting update ignored.",
        };
      }

      if (order.orderStatus === "CANCELLED") {
        return {
          handled: true,
          status: 200,
          message: "Ignored payment capture webhook for cancelled order.",
        };
      }

      if (order.paymentStatus === "REFUNDED") {
        return {
          handled: true,
          status: 200,
          message: "Ignored payment capture webhook for refunded order.",
        };
      }

      const validationError = await this.validateGatewayPaymentEntity(
        db,
        order,
        {
          id: rzpPaymentId,
          order_id: rzpOrderId,
          amount: Number(entity?.amount),
          currency: String(entity?.currency ?? ""),
        },
        {
          gatewayOrderId: rzpOrderId,
          webhookEventId,
          source: `WEBHOOK_${eventType.toUpperCase()}`,
        }
      );

      if (validationError) {
        return {
          handled: false,
          status: validationError.status,
          message: validationError.message,
        };
      }

      let confirmResult: { alreadyProcessed: boolean; conflict?: boolean };
      try {
        confirmResult = await this.confirmOrderPayment(db, {
          orderId: order.id,
          gatewayOrderId: rzpOrderId,
          paymentId: rzpPaymentId,
          webhookEventId,
          amount: order.totalAmount,
          rawPayload: sanitizePaymentMetadata({
            event: eventType,
            webhookEventId,
            paymentId: rzpPaymentId,
            orderId: rzpOrderId,
            amount: entity?.amount ?? null,
            currency: entity?.currency ?? null,
            method: entity?.method ?? null,
          }),
        });
      } catch (err) {
        if (
          err instanceof PaymentServiceError &&
          (err.code === "ORDER_CANCELLED" || err.code === "ORDER_REFUNDED")
        ) {
          return {
            handled: false,
            status: err.status,
            message: err.message,
          };
        }
        throw err;
      }

      return {
        handled: true,
        status: 200,
        alreadyProcessed: confirmResult.alreadyProcessed,
        message: confirmResult.alreadyProcessed
          ? "Duplicate webhook event ignored idempotently."
          : `Webhook ${eventType} confirmed payment for order ${order.id}.`,
      };
    }

    if (eventType === "payment.failed") {
      const entity = event.payload?.payment?.entity;
      const rzpPaymentId = entity?.id?.trim();
      const rzpOrderId = entity?.order_id?.trim();

      if (!rzpPaymentId || !rzpOrderId) {
        return {
          handled: false,
          status: 400,
          message: "Webhook failed payment entity missing payment or order identifier.",
        };
      }

      const order = await db.order.findFirst({
        where: { razorpayOrderId: rzpOrderId },
      });

      if (!order) {
        return {
          handled: true,
          status: 200,
          message: `No matching SHRIVI order for failed Razorpay order ${rzpOrderId}; acknowledged.`,
        };
      }

      // Never downgrade an already paid order on a delayed/conflicting failure event
      if (order.paymentStatus === "PAID") {
        return {
          handled: true,
          status: 200,
          alreadyProcessed: true,
          message: "Ignored payment.failed webhook for already-paid order.",
        };
      }

      const failResult = await this.recordFailedOrderPayment(db, {
        orderId: order.id,
        gatewayOrderId: rzpOrderId,
        gatewayPaymentId: rzpPaymentId,
        webhookEventId,
        amount: Math.round((Number(entity?.amount) || order.totalAmount * 100) / 100),
        currency: String(entity?.currency || "INR").toUpperCase(),
        rawPayload: sanitizePaymentMetadata({
          event: eventType,
          webhookEventId,
          paymentId: rzpPaymentId,
          orderId: rzpOrderId,
          errorCode: entity?.error_code ?? null,
          errorDescription: entity?.error_description ?? null,
        }),
      });

      return {
        handled: true,
        status: 200,
        alreadyProcessed: failResult.alreadyProcessed,
        message: failResult.alreadyProcessed
          ? "Duplicate payment.failed webhook ignored idempotently."
          : `Recorded failed payment for order ${order.id}.`,
      };
    }

    return {
      handled: true,
      status: 200,
      message: `Webhook event ${eventType} acknowledged.`,
    };
  }

  private static async validateGatewayPaymentEntity(
    db: typeof prisma,
    order: { id: string; totalAmount: number; razorpayOrderId: string | null },
    gatewayPayment: { id: string; order_id: string; amount: number; currency: string },
    context: {
      gatewayOrderId: string;
      gatewaySignature?: string;
      webhookEventId?: string | null;
      source: string;
    }
  ): Promise<PaymentVerificationResult | null> {
    if (gatewayPayment.order_id !== order.razorpayOrderId) {
      await this.recordAuditTransaction(db, {
        orderId: order.id,
        gatewayOrderId: context.gatewayOrderId,
        gatewayPaymentId: gatewayPayment.id,
        gatewaySignature: context.gatewaySignature,
        webhookEventId: context.webhookEventId,
        amount: order.totalAmount,
        currency: (gatewayPayment.currency || "INR").toUpperCase(),
        status: "FAILED_ORDER_MISMATCH",
        rawPayload: {
          source: context.source,
          expectedOrderId: order.razorpayOrderId,
          actualOrderId: gatewayPayment.order_id,
        },
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: "Gateway payment does not belong to this Razorpay order.",
      };
    }

    const currency = (gatewayPayment.currency || "").trim().toUpperCase();
    if (currency !== "INR") {
      await this.recordAuditTransaction(db, {
        orderId: order.id,
        gatewayOrderId: context.gatewayOrderId,
        gatewayPaymentId: gatewayPayment.id,
        gatewaySignature: context.gatewaySignature,
        webhookEventId: context.webhookEventId,
        amount: Math.round((Number(gatewayPayment.amount) || 0) / 100),
        currency: currency || "UNKNOWN",
        status: "FAILED_CURRENCY_MISMATCH",
        rawPayload: {
          source: context.source,
          expectedCurrency: "INR",
          actualCurrency: currency,
        },
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: `Currency mismatch: expected INR, received ${currency || "unknown"}.`,
      };
    }

    const expectedPaise = order.totalAmount * 100;
    const actualPaise = Number(gatewayPayment.amount);
    if (!Number.isFinite(actualPaise) || actualPaise !== expectedPaise) {
      await this.recordAuditTransaction(db, {
        orderId: order.id,
        gatewayOrderId: context.gatewayOrderId,
        gatewayPaymentId: gatewayPayment.id,
        gatewaySignature: context.gatewaySignature,
        webhookEventId: context.webhookEventId,
        amount: Math.round((actualPaise || 0) / 100),
        currency: "INR",
        status: "FAILED_AMOUNT_MISMATCH",
        rawPayload: {
          source: context.source,
          expectedPaise,
          actualPaise,
        },
      });

      return {
        success: false,
        status: 400,
        orderId: order.id,
        message: `Amount mismatch: expected ${expectedPaise} paise, received ${actualPaise} paise.`,
      };
    }

    return null;
  }

  private static async recordAuditTransaction(
    db: typeof prisma,
    data: {
      orderId: string;
      gatewayOrderId?: string;
      gatewayPaymentId?: string;
      gatewaySignature?: string;
      webhookEventId?: string | null;
      amount: number;
      currency: string;
      status: string;
      rawPayload?: Prisma.InputJsonValue;
    }
  ): Promise<void> {
    try {
      await db.paymentTransaction.create({
        data: {
          orderId: data.orderId,
          gateway: "RAZORPAY",
          gatewayOrderId: data.gatewayOrderId,
          gatewayPaymentId: data.gatewayPaymentId,
          gatewaySignature: data.gatewaySignature,
          webhookEventId: data.webhookEventId ?? undefined,
          amount: data.amount,
          currency: data.currency,
          status: data.status,
          rawPayload: data.rawPayload,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error, "webhookEventId")) {
        return;
      }
      if (isUniqueConstraintError(error)) {
        throw new PaymentServiceError(
          409,
          "A conflicting payment audit transaction already exists.",
          "PAYMENT_CONFLICT"
        );
      }
      throw error;
    }
  }

  private static async confirmOrderPayment(
    db: typeof prisma,
    params: {
      orderId: string;
      gatewayOrderId: string;
      paymentId: string;
      gatewaySignature?: string;
      webhookEventId?: string | null;
      amount: number;
      rawPayload: Prisma.InputJsonValue;
    }
  ): Promise<{ alreadyProcessed: boolean; conflict?: boolean }> {
    try {
      return await db.$transaction(async (tx) => {
        const currentBefore = await tx.order.findUnique({ where: { id: params.orderId } });
        if (!currentBefore) {
          throw new PaymentServiceError(404, `Order ${params.orderId} does not exist.`, "ORDER_NOT_FOUND");
        }
        if (currentBefore.orderStatus === "CANCELLED") {
          throw new PaymentServiceError(
            409,
            "Cannot confirm payment for a cancelled order.",
            "ORDER_CANCELLED"
          );
        }
        if (currentBefore.paymentStatus === "REFUNDED") {
          throw new PaymentServiceError(
            409,
            "Cannot confirm payment for a refunded order.",
            "ORDER_REFUNDED"
          );
        }
        if (currentBefore.paymentStatus === "PAID") {
          if (currentBefore.paymentId && currentBefore.paymentId !== params.paymentId) {
            return { alreadyProcessed: false, conflict: true };
          }
          return { alreadyProcessed: true };
        }

        const nextOrderStatus =
          currentBefore.orderStatus === "PENDING" ? "CONFIRMED" : currentBefore.orderStatus;

        const updated = await tx.order.updateMany({
          where: {
            id: params.orderId,
            orderStatus: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
            paymentStatus: { in: ["PENDING", "FAILED"] },
          },
          data: {
            paymentStatus: "PAID",
            paymentId: params.paymentId,
            orderStatus: nextOrderStatus,
          },
        });

        if (updated.count === 0) {
          const current = await tx.order.findUnique({ where: { id: params.orderId } });
          if (!current) {
            throw new PaymentServiceError(404, `Order ${params.orderId} does not exist.`, "ORDER_NOT_FOUND");
          }
          if (current.orderStatus === "CANCELLED") {
            throw new PaymentServiceError(
              409,
              "Cannot confirm payment for a cancelled order.",
              "ORDER_CANCELLED"
            );
          }
          if (current.paymentStatus === "REFUNDED") {
            throw new PaymentServiceError(
              409,
              "Cannot confirm payment for a refunded order.",
              "ORDER_REFUNDED"
            );
          }
          if (current.paymentStatus === "PAID") {
            if (current.paymentId && current.paymentId !== params.paymentId) {
              return { alreadyProcessed: false, conflict: true };
            }
            return { alreadyProcessed: true };
          }
        }

        const existingSuccess = await tx.paymentTransaction.findFirst({
          where: {
            orderId: params.orderId,
            gatewayPaymentId: params.paymentId,
            status: "SUCCESS",
          },
        });

        if (!existingSuccess) {
          await tx.paymentTransaction.create({
            data: {
              orderId: params.orderId,
              gateway: "RAZORPAY",
              gatewayOrderId: params.gatewayOrderId,
              gatewayPaymentId: params.paymentId,
              gatewaySignature: params.gatewaySignature,
              webhookEventId: params.webhookEventId ?? undefined,
              amount: params.amount,
              currency: "INR",
              status: "SUCCESS",
              rawPayload: params.rawPayload,
            },
          });
        }

        return { alreadyProcessed: updated.count === 0 };
      }, TX_OPTIONS);
    } catch (error) {
      if (isUniqueConstraintError(error, "webhookEventId")) {
        return { alreadyProcessed: true };
      }
      if (isUniqueConstraintError(error)) {
        throw new PaymentServiceError(
          409,
          "A conflicting payment confirmation already exists for this order.",
          "PAYMENT_CONFLICT"
        );
      }
      throw error;
    }
  }

  private static async recordFailedOrderPayment(
    db: typeof prisma,
    params: {
      orderId: string;
      gatewayOrderId: string;
      gatewayPaymentId: string;
      webhookEventId?: string | null;
      amount: number;
      currency: string;
      rawPayload: Prisma.InputJsonValue;
    }
  ): Promise<{ alreadyProcessed: boolean }> {
    try {
      return await db.$transaction(async (tx) => {
        const current = await tx.order.findUnique({ where: { id: params.orderId } });
        if (
          !current ||
          current.paymentStatus === "PAID" ||
          current.paymentStatus === "REFUNDED" ||
          current.orderStatus === "CANCELLED"
        ) {
          return { alreadyProcessed: true };
        }

        const existingFailure = await tx.paymentTransaction.findFirst({
          where: {
            orderId: params.orderId,
            gatewayPaymentId: params.gatewayPaymentId,
            status: "FAILED",
          },
        });

        if (existingFailure) {
          return { alreadyProcessed: true };
        }

        if (current.paymentStatus === "PENDING") {
          await tx.order.updateMany({
            where: {
              id: params.orderId,
              orderStatus: { in: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] },
              paymentStatus: "PENDING",
            },
            data: { paymentStatus: "FAILED" },
          });
        }

        await tx.paymentTransaction.create({
          data: {
            orderId: params.orderId,
            gateway: "RAZORPAY",
            gatewayOrderId: params.gatewayOrderId,
            gatewayPaymentId: params.gatewayPaymentId,
            webhookEventId: params.webhookEventId ?? undefined,
            amount: params.amount,
            currency: params.currency,
            status: "FAILED",
            rawPayload: params.rawPayload,
          },
        });

        return { alreadyProcessed: false };
      }, TX_OPTIONS);
    } catch (error) {
      if (isUniqueConstraintError(error, "webhookEventId")) {
        return { alreadyProcessed: true };
      }
      if (isUniqueConstraintError(error)) {
        throw new PaymentServiceError(
          409,
          "A conflicting failed payment transaction already exists.",
          "PAYMENT_CONFLICT"
        );
      }
      throw error;
    }
  }

  public static isConfigError(error: unknown): error is RazorpayConfigError {
    return error instanceof RazorpayConfigError;
  }
}
