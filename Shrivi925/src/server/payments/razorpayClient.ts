/**
 * SHRIVI Razorpay Cryptographic Helpers & Gateway HTTP Adapter
 *
 * Uses constant-time comparisons for payment and webhook signatures and avoids
 * leaking secrets or Authorization headers in error messages.
 */

import crypto from "crypto";

export interface RazorpayOrderEntity {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
}

export interface RazorpayPaymentEntity {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  error_code?: string | null;
  error_description?: string | null;
}

function timingSafeHexMatch(actual: string, expected: string): boolean {
  if (!actual || !expected) return false;
  const a = Buffer.from(actual.trim(), "utf8");
  const b = Buffer.from(expected.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  if (
    !params.razorpayOrderId?.trim() ||
    !params.razorpayPaymentId?.trim() ||
    !params.razorpaySignature?.trim() ||
    !params.keySecret
  ) {
    return false;
  }

  const signedPayload = `${params.razorpayOrderId.trim()}|${params.razorpayPaymentId.trim()}`;
  const expected = crypto
    .createHmac("sha256", params.keySecret)
    .update(signedPayload)
    .digest("hex");

  return timingSafeHexMatch(params.razorpaySignature, expected);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  webhookSecret: string;
}): boolean {
  if (!params.rawBody || !params.signatureHeader?.trim() || !params.webhookSecret) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", params.webhookSecret)
    .update(params.rawBody)
    .digest("hex");

  return timingSafeHexMatch(params.signatureHeader, expected);
}

export async function createGatewayOrder(params: {
  orderId: string;
  amountInPaise: number;
  customerName: string;
  customerEmail: string;
  keyId: string;
  keySecret: string;
  fetchFn?: typeof fetch;
}): Promise<RazorpayOrderEntity> {
  const fetchFn = params.fetchFn ?? fetch;
  const authHeader = Buffer.from(`${params.keyId}:${params.keySecret}`).toString("base64");

  const response = await fetchFn("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      amount: params.amountInPaise,
      currency: "INR",
      receipt: params.orderId,
      notes: {
        orderId: params.orderId,
        customerName: params.customerName,
        customerEmail: params.customerEmail,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => null) as {
      error?: { code?: string; description?: string };
    } | null;
    const desc = errBody?.error?.description || `Gateway returned HTTP ${response.status}`;
    throw new Error(`Razorpay order creation failed: ${desc}`);
  }

  const data = (await response.json()) as RazorpayOrderEntity;
  if (
    !data?.id ||
    data.currency?.toUpperCase() !== "INR" ||
    Number(data.amount) !== params.amountInPaise
  ) {
    throw new Error("Razorpay returned an inconsistent order payload.");
  }

  return data;
}

export async function fetchGatewayPayment(params: {
  razorpayPaymentId: string;
  keyId: string;
  keySecret: string;
  fetchFn?: typeof fetch;
}): Promise<RazorpayPaymentEntity> {
  const fetchFn = params.fetchFn ?? fetch;
  const authHeader = Buffer.from(`${params.keyId}:${params.keySecret}`).toString("base64");

  const response = await fetchFn(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.razorpayPaymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${authHeader}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => null) as {
      error?: { description?: string };
    } | null;
    const desc = errBody?.error?.description || `Gateway returned HTTP ${response.status}`;
    throw new Error(`Unable to verify payment details with Razorpay: ${desc}`);
  }

  return (await response.json()) as RazorpayPaymentEntity;
}
