import { shriviApi, type ApiResponse } from "@/lib/api-client";
import type { Order } from "@/server/types/api";

export const RAZORPAY_CHECKOUT_SCRIPT_URL =
  "https://checkout.razorpay.com/v1/checkout.js";
export const PENDING_ONLINE_ORDER_STORAGE_KEY = "shrivi_pending_online_order";

export interface RazorpayPaymentSuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayPaymentFailurePayload {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: "INR";
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    confirm_close?: boolean;
  };
  handler: (response: RazorpayPaymentSuccessPayload) => void;
}

export interface RazorpayCheckoutInstance {
  open: () => void;
  close?: () => void;
  on: (
    event: "payment.failed",
    callback: (response: RazorpayPaymentFailurePayload) => void
  ) => void;
}

export type RazorpayCheckoutConstructor = new (
  options: RazorpayCheckoutOptions
) => RazorpayCheckoutInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayCheckoutConstructor;
  }
}

export type OnlinePaymentPhase =
  | "idle"
  | "creating_order"
  | "initializing_gateway"
  | "modal_open"
  | "verifying_payment"
  | "reconciling_status";

export type PendingOnlineOrderStatus =
  | "awaiting_payment"
  | "cancelled"
  | "failed"
  | "verify_interrupted";

export interface PendingOnlineOrderRecord {
  orderId: string;
  receiptToken?: string;
  razorpayOrderId?: string;
  keyId?: string;
  amount?: number;
  amountInPaise?: number;
  currency?: "INR";
  cartSignature?: string;
  customerEmail?: string;
  status: PendingOnlineOrderStatus;
  errorMessage?: string;
  lastPaymentResponse?: RazorpayPaymentSuccessPayload;
  updatedAt: string;
}

export function isCodPaymentMethod(method: string | undefined | null): boolean {
  const lower = (method || "").trim().toLowerCase();
  return lower.includes("cash") || lower.includes("cod");
}

export function getOrderReceiptStorageKey(orderId: string): string {
  return `shrivi_order_receipt_${orderId}`;
}

export function saveOrderReceiptToken(orderId: string, token: string): void {
  if (typeof window === "undefined" || !orderId || !token) return;
  try {
    sessionStorage.setItem(getOrderReceiptStorageKey(orderId), token);
  } catch {
    // Ignore storage unavailability
  }
}

export function readOrderReceiptToken(orderId: string): string | undefined {
  if (typeof window === "undefined" || !orderId) return undefined;
  try {
    return sessionStorage.getItem(getOrderReceiptStorageKey(orderId)) || undefined;
  } catch {
    return undefined;
  }
}

export function readPendingOnlineOrder(): PendingOnlineOrderRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_ONLINE_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingOnlineOrderRecord> | null;
    if (!parsed || typeof parsed.orderId !== "string" || !parsed.orderId.trim()) {
      return null;
    }
    return {
      orderId: parsed.orderId.trim(),
      receiptToken:
        typeof parsed.receiptToken === "string" ? parsed.receiptToken : undefined,
      razorpayOrderId:
        typeof parsed.razorpayOrderId === "string" ? parsed.razorpayOrderId : undefined,
      keyId: typeof parsed.keyId === "string" ? parsed.keyId : undefined,
      amount: typeof parsed.amount === "number" ? parsed.amount : undefined,
      amountInPaise:
        typeof parsed.amountInPaise === "number" ? parsed.amountInPaise : undefined,
      currency: parsed.currency === "INR" ? "INR" : undefined,
      cartSignature:
        typeof parsed.cartSignature === "string" ? parsed.cartSignature : undefined,
      customerEmail:
        typeof parsed.customerEmail === "string" ? parsed.customerEmail : undefined,
      status:
        parsed.status === "cancelled" ||
        parsed.status === "failed" ||
        parsed.status === "verify_interrupted"
          ? parsed.status
          : "awaiting_payment",
      errorMessage:
        typeof parsed.errorMessage === "string" ? parsed.errorMessage : undefined,
      lastPaymentResponse:
        parsed.lastPaymentResponse &&
        typeof parsed.lastPaymentResponse.razorpay_order_id === "string" &&
        typeof parsed.lastPaymentResponse.razorpay_payment_id === "string" &&
        typeof parsed.lastPaymentResponse.razorpay_signature === "string"
          ? parsed.lastPaymentResponse
          : undefined,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function writePendingOnlineOrder(record: PendingOnlineOrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      PENDING_ONLINE_ORDER_STORAGE_KEY,
      JSON.stringify(record)
    );
  } catch {
    // Ignore storage unavailability
  }
}

export function clearPendingOnlineOrder(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_ONLINE_ORDER_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

let inFlightScriptLoad: Promise<{ loaded: boolean; error?: string }> | null = null;

export function resetRazorpayScriptLoaderForTests(): void {
  inFlightScriptLoad = null;
}

export async function loadRazorpayCheckoutScript(): Promise<{
  loaded: boolean;
  error?: string;
}> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      loaded: false,
      error: "Razorpay Checkout requires a browser environment.",
    };
  }

  if (typeof window.Razorpay === "function") {
    return { loaded: true };
  }

  if (inFlightScriptLoad) {
    return inFlightScriptLoad;
  }

  inFlightScriptLoad = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`
    );
    if (existing) {
      // Remove stale/failed script tag so retries cleanly attempt loading again
      existing.remove();
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;

    let settled = false;
    const finish = (result: { loaded: boolean; error?: string }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      inFlightScriptLoad = null;
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({
        loaded: false,
        error:
          "Timed out while loading Razorpay Checkout. Please check your connection and retry.",
      });
    }, 15000);

    script.onload = () => {
      if (typeof window.Razorpay === "function") {
        finish({ loaded: true });
      } else {
        finish({
          loaded: false,
          error: "Razorpay Checkout SDK did not initialize properly.",
        });
      }
    };

    script.onerror = () => {
      finish({
        loaded: false,
        error:
          "Unable to load Razorpay Checkout. Please disable blockers or check your network and retry.",
      });
    };

    document.body.appendChild(script);
  });

  return inFlightScriptLoad;
}

export type RazorpayModalOutcome =
  | { status: "completed"; response: RazorpayPaymentSuccessPayload }
  | { status: "dismissed" }
  | { status: "failed"; errorMessage: string; razorpayPaymentId?: string };

export function openRazorpayCheckoutModal(params: {
  keyId: string;
  amountInPaise: number;
  currency: "INR";
  orderId: string;
  razorpayOrderId: string;
  customer: {
    name?: string;
    email?: string;
    phone?: string;
  };
  RazorpayCtor?: RazorpayCheckoutConstructor;
  onPaymentFailedAttempt?: (failure: {
    errorMessage: string;
    razorpayPaymentId?: string;
  }) => void;
}): Promise<RazorpayModalOutcome> {
  return new Promise((resolve) => {
    const Ctor =
      params.RazorpayCtor ||
      (typeof window !== "undefined" ? window.Razorpay : undefined);

    if (typeof Ctor !== "function") {
      resolve({
        status: "failed",
        errorMessage: "Razorpay Checkout SDK is unavailable in this browser.",
      });
      return;
    }

    let settled = false;
    let lastFailure: { errorMessage: string; razorpayPaymentId?: string } | null =
      null;

    const finalize = (outcome: RazorpayModalOutcome) => {
      if (settled) return;
      settled = true;
      resolve(outcome);
    };

    try {
      const rzp = new Ctor({
        key: params.keyId,
        amount: params.amountInPaise,
        currency: params.currency,
        name: "SHRIVI",
        description: `Order #${params.orderId}`,
        order_id: params.razorpayOrderId,
        prefill: {
          name: params.customer.name || undefined,
          email: params.customer.email || undefined,
          contact: params.customer.phone || undefined,
        },
        notes: {
          orderId: params.orderId,
        },
        theme: {
          color: "#1B1B1B",
        },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            if (lastFailure) {
              finalize({
                status: "failed",
                errorMessage: lastFailure.errorMessage,
                razorpayPaymentId: lastFailure.razorpayPaymentId,
              });
              return;
            }
            finalize({ status: "dismissed" });
          },
        },
        handler: (response) => {
          finalize({ status: "completed", response });
        },
      });

      rzp.on("payment.failed", (payload) => {
        const errorMessage =
          payload?.error?.description ||
          payload?.error?.reason ||
          "Payment failed at Razorpay gateway. Please retry or use another method.";
        const razorpayPaymentId = payload?.error?.metadata?.payment_id;
        lastFailure = { errorMessage, razorpayPaymentId };
        params.onPaymentFailedAttempt?.(lastFailure);
      });

      rzp.open();
    } catch (err) {
      finalize({
        status: "failed",
        errorMessage:
          err instanceof Error
            ? err.message
            : "Unable to open Razorpay payment window.",
      });
    }
  });
}

export interface PaymentIntentData {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  amountInPaise: number;
  currency: "INR";
  keyId: string;
  reused?: boolean;
}

export interface PaymentVerifyData {
  orderId: string;
  paymentId?: string;
  paymentStatus?: string;
  alreadyVerified?: boolean;
}

export interface RazorpayOrchestrationDeps {
  createIntent: (
    orderId: string,
    receiptToken?: string
  ) => Promise<ApiResponse<PaymentIntentData>>;
  verifyPayment: (
    payload: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      amountInPaise?: number;
      currency?: "INR";
    },
    receiptToken?: string
  ) => Promise<ApiResponse<PaymentVerifyData>>;
  getOrder: (
    orderId: string,
    receiptToken?: string
  ) => Promise<ApiResponse<Order>>;
  loadScript: () => Promise<{ loaded: boolean; error?: string }>;
  openModal: (params: {
    keyId: string;
    amountInPaise: number;
    currency: "INR";
    orderId: string;
    razorpayOrderId: string;
    customer: { name?: string; email?: string; phone?: string };
  }) => Promise<RazorpayModalOutcome>;
}

const defaultDeps: RazorpayOrchestrationDeps = {
  createIntent: (orderId, receiptToken) =>
    shriviApi.payments.createIntent(orderId, receiptToken),
  verifyPayment: (payload, receiptToken) =>
    shriviApi.payments.verify(payload, receiptToken),
  getOrder: (orderId, receiptToken) =>
    shriviApi.orders.get(orderId, receiptToken),
  loadScript: loadRazorpayCheckoutScript,
  openModal: (params) => openRazorpayCheckoutModal(params),
};

export type OnlinePaymentRunResult =
  | {
      outcome: "paid";
      orderId: string;
      paymentId?: string;
      alreadyVerified: boolean;
    }
  | {
      outcome: "dismissed";
      orderId: string;
      razorpayOrderId: string;
      intent: PaymentIntentData;
    }
  | {
      outcome: "failed";
      orderId: string;
      errorMessage: string;
      razorpayOrderId?: string;
      intent?: PaymentIntentData;
    }
  | {
      outcome: "verify_rejected";
      orderId: string;
      errorMessage: string;
      status?: number;
      intent: PaymentIntentData;
    }
  | {
      outcome: "verify_interrupted";
      orderId: string;
      errorMessage: string;
      lastPaymentResponse: RazorpayPaymentSuccessPayload;
      intent: PaymentIntentData;
    }
  | {
      outcome: "intent_error";
      orderId: string;
      errorMessage: string;
      status?: number;
      code?: string;
    }
  | {
      outcome: "script_error";
      orderId: string;
      errorMessage: string;
      intent: PaymentIntentData;
    };

function isNetworkOrServerInterruption(res: ApiResponse<unknown>): boolean {
  return !res.status || res.status >= 500;
}

export async function verifyStoredPaymentOrReconcile(params: {
  orderId: string;
  receiptToken?: string;
  lastPaymentResponse?: RazorpayPaymentSuccessPayload;
  amountInPaise?: number;
  currency?: "INR";
  onPhaseChange?: (phase: OnlinePaymentPhase) => void;
  deps?: Partial<RazorpayOrchestrationDeps>;
}): Promise<
  | {
      outcome: "paid";
      orderId: string;
      paymentId?: string;
      alreadyVerified: boolean;
    }
  | {
      outcome: "still_pending" | "failed" | "rejected";
      orderStatus?: Order["orderStatus"];
      paymentStatus?: Order["paymentStatus"];
      errorMessage: string;
    }
> {
  const deps: RazorpayOrchestrationDeps = { ...defaultDeps, ...params.deps };

  params.onPhaseChange?.("reconciling_status");
  const liveOrder = await deps.getOrder(params.orderId, params.receiptToken);
  if (liveOrder.success && liveOrder.data) {
    if (liveOrder.data.paymentStatus === "paid") {
      return {
        outcome: "paid",
        orderId: liveOrder.data.id,
        paymentId: liveOrder.data.paymentId,
        alreadyVerified: true,
      };
    }
    if (liveOrder.data.orderStatus === "cancelled") {
      return {
        outcome: "rejected",
        orderStatus: "cancelled",
        paymentStatus: liveOrder.data.paymentStatus,
        errorMessage: "This order was cancelled and cannot accept payment.",
      };
    }
  }

  if (params.lastPaymentResponse) {
    params.onPhaseChange?.("verifying_payment");
    const verifyRes = await deps.verifyPayment(
      {
        orderId: params.orderId,
        razorpayOrderId: params.lastPaymentResponse.razorpay_order_id,
        razorpayPaymentId: params.lastPaymentResponse.razorpay_payment_id,
        razorpaySignature: params.lastPaymentResponse.razorpay_signature,
        amountInPaise: params.amountInPaise,
        currency: params.currency,
      },
      params.receiptToken
    );

    if (verifyRes.success && verifyRes.data?.paymentStatus === "paid") {
      return {
        outcome: "paid",
        orderId: params.orderId,
        paymentId:
          verifyRes.data.paymentId ||
          params.lastPaymentResponse.razorpay_payment_id,
        alreadyVerified: Boolean(verifyRes.data.alreadyVerified),
      };
    }

    if (!isNetworkOrServerInterruption(verifyRes)) {
      return {
        outcome: "rejected",
        errorMessage:
          verifyRes.error || "Payment verification was rejected by the server.",
      };
    }

    // Re-check once in case webhook landed concurrently
    const secondCheck = await deps.getOrder(params.orderId, params.receiptToken);
    if (secondCheck.success && secondCheck.data?.paymentStatus === "paid") {
      return {
        outcome: "paid",
        orderId: secondCheck.data.id,
        paymentId: secondCheck.data.paymentId,
        alreadyVerified: true,
      };
    }

    return {
      outcome: "still_pending",
      errorMessage:
        verifyRes.error ||
        "Still unable to reach verification servers. Please check again shortly.",
    };
  }

  if (liveOrder.success && liveOrder.data?.paymentStatus === "failed") {
    return {
      outcome: "failed",
      orderStatus: liveOrder.data.orderStatus,
      paymentStatus: "failed",
      errorMessage: "Previous payment attempt failed. Please retry payment.",
    };
  }

  return {
    outcome: "still_pending",
    orderStatus: liveOrder.data?.orderStatus,
    paymentStatus: liveOrder.data?.paymentStatus,
    errorMessage:
      "Payment is still awaiting confirmation. Click Retry Payment to complete checkout.",
  };
}

export async function executeRazorpayOrderPayment(params: {
  orderId: string;
  receiptToken?: string;
  customer: { name?: string; email?: string; phone?: string };
  onPhaseChange?: (phase: OnlinePaymentPhase) => void;
  deps?: Partial<RazorpayOrchestrationDeps>;
}): Promise<OnlinePaymentRunResult> {
  const deps: RazorpayOrchestrationDeps = { ...defaultDeps, ...params.deps };

  params.onPhaseChange?.("initializing_gateway");
  const intentRes = await deps.createIntent(params.orderId, params.receiptToken);

  if (!intentRes.success || !intentRes.data) {
    // Handle webhook confirming payment before retry intent request
    if (intentRes.status === 409 || intentRes.code === "ORDER_ALREADY_PAID") {
      const orderCheck = await deps.getOrder(params.orderId, params.receiptToken);
      if (orderCheck.success && orderCheck.data?.paymentStatus === "paid") {
        return {
          outcome: "paid",
          orderId: orderCheck.data.id,
          paymentId: orderCheck.data.paymentId,
          alreadyVerified: true,
        };
      }
    }

    return {
      outcome: "intent_error",
      orderId: params.orderId,
      errorMessage:
        intentRes.error ||
        "Unable to initialize Razorpay checkout for this order.",
      status: intentRes.status,
      code: intentRes.code,
    };
  }

  const intent = intentRes.data;
  if (
    !intent.keyId ||
    !intent.razorpayOrderId ||
    !Number.isInteger(intent.amountInPaise) ||
    intent.amountInPaise <= 0 ||
    intent.currency !== "INR"
  ) {
    return {
      outcome: "intent_error",
      orderId: params.orderId,
      errorMessage: "Server returned an invalid Razorpay payment intent.",
      status: 500,
    };
  }

  const scriptStatus = await deps.loadScript();
  if (!scriptStatus.loaded) {
    return {
      outcome: "script_error",
      orderId: params.orderId,
      errorMessage:
        scriptStatus.error || "Unable to load Razorpay payment window.",
      intent,
    };
  }

  params.onPhaseChange?.("modal_open");
  const modalOutcome = await deps.openModal({
    keyId: intent.keyId,
    amountInPaise: intent.amountInPaise,
    currency: intent.currency,
    orderId: params.orderId,
    razorpayOrderId: intent.razorpayOrderId,
    customer: params.customer,
  });

  if (modalOutcome.status === "dismissed") {
    // Check quickly whether webhook arrived right as modal closed
    const postDismissOrder = await deps.getOrder(params.orderId, params.receiptToken);
    if (
      postDismissOrder.success &&
      postDismissOrder.data?.paymentStatus === "paid"
    ) {
      return {
        outcome: "paid",
        orderId: postDismissOrder.data.id,
        paymentId: postDismissOrder.data.paymentId,
        alreadyVerified: true,
      };
    }

    return {
      outcome: "dismissed",
      orderId: params.orderId,
      razorpayOrderId: intent.razorpayOrderId,
      intent,
    };
  }

  if (modalOutcome.status === "failed") {
    return {
      outcome: "failed",
      orderId: params.orderId,
      errorMessage: modalOutcome.errorMessage,
      razorpayOrderId: intent.razorpayOrderId,
      intent,
    };
  }

  params.onPhaseChange?.("verifying_payment");
  const verifyRes = await deps.verifyPayment(
    {
      orderId: params.orderId,
      razorpayOrderId: modalOutcome.response.razorpay_order_id,
      razorpayPaymentId: modalOutcome.response.razorpay_payment_id,
      razorpaySignature: modalOutcome.response.razorpay_signature,
      amountInPaise: intent.amountInPaise,
      currency: intent.currency,
    },
    params.receiptToken
  );

  if (verifyRes.success && verifyRes.data?.paymentStatus === "paid") {
    return {
      outcome: "paid",
      orderId: params.orderId,
      paymentId:
        verifyRes.data.paymentId || modalOutcome.response.razorpay_payment_id,
      alreadyVerified: Boolean(verifyRes.data.alreadyVerified),
    };
  }

  if (isNetworkOrServerInterruption(verifyRes)) {
    // Check if webhook confirmed the payment concurrently
    const orderCheck = await deps.getOrder(params.orderId, params.receiptToken);
    if (orderCheck.success && orderCheck.data?.paymentStatus === "paid") {
      return {
        outcome: "paid",
        orderId: orderCheck.data.id,
        paymentId: orderCheck.data.paymentId,
        alreadyVerified: true,
      };
    }

    return {
      outcome: "verify_interrupted",
      orderId: params.orderId,
      errorMessage:
        verifyRes.error ||
        "Connection interrupted while verifying payment. Please verify status or retry safely.",
      lastPaymentResponse: modalOutcome.response,
      intent,
    };
  }

  return {
    outcome: "verify_rejected",
    orderId: params.orderId,
    errorMessage:
      verifyRes.error || "Payment verification failed on the server.",
    status: verifyRes.status,
    intent,
  };
}
