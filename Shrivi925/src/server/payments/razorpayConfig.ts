/**
 * SHRIVI Server-Only Razorpay Configuration Validation
 *
 * Strictly separates server secrets (RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET)
 * from public checkout Key ID (NEXT_PUBLIC_RAZORPAY_KEY_ID / RAZORPAY_KEY_ID).
 * Never exposes secret values in logs or error responses.
 */

export class RazorpayConfigError extends Error {
  public readonly code = "RAZORPAY_NOT_CONFIGURED";
  public readonly status = 503;

  constructor(message: string) {
    super(message);
    this.name = "RazorpayConfigError";
  }
}

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
  mode: "test" | "live" | "unknown";
}

const PLACEHOLDER_VALUES = new Set([
  "rzp_live_placeholder",
  "rzp_test_placeholder",
  "rzp_secret_server_only_key",
  "your_razorpay_key_id",
  "your_razorpay_key_secret",
  "your_razorpay_webhook_secret",
  "changeme",
  "placeholder",
]);

function normalizeConfiguredValue(raw?: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

export function detectRazorpayMode(keyId: string | null): "test" | "live" | "unknown" | "unconfigured" {
  if (!keyId) return "unconfigured";
  if (keyId.startsWith("rzp_test_")) return "test";
  if (keyId.startsWith("rzp_live_")) return "live";
  return "unknown";
}

export function getRazorpayCredentials(): RazorpayCredentials {
  const keyId =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_ID) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_ID);
  const keySecret =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_SECRET) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_SECRET);

  if (!keyId || !keySecret) {
    throw new RazorpayConfigError(
      "Razorpay API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server."
    );
  }

  const mode = keyId.startsWith("rzp_test_")
    ? "test"
    : keyId.startsWith("rzp_live_")
    ? "live"
    : "unknown";

  return { keyId, keySecret, mode };
}

export function getRazorpayWebhookSecret(): string {
  const webhookSecret = normalizeConfiguredValue(process.env.RAZORPAY_WEBHOOK_SECRET);
  if (!webhookSecret) {
    throw new RazorpayConfigError(
      "Razorpay webhook secret (RAZORPAY_WEBHOOK_SECRET) is not configured on the server."
    );
  }
  return webhookSecret;
}

export function getPublicRazorpayKeyId(): string | null {
  return (
    normalizeConfiguredValue(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) ??
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_ID) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_ID)
  );
}

export function getRazorpayConfigStatus(): {
  apiConfigured: boolean;
  webhookConfigured: boolean;
  publicKeyConfigured: boolean;
  mode: "test" | "live" | "unknown" | "unconfigured";
} {
  const keyId =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_ID) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_ID);
  const keySecret =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_SECRET) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_SECRET);
  const webhookSecret = normalizeConfiguredValue(process.env.RAZORPAY_WEBHOOK_SECRET);
  const publicKey = getPublicRazorpayKeyId();

  const apiConfigured = Boolean(keyId && keySecret);
  return {
    apiConfigured,
    webhookConfigured: Boolean(webhookSecret),
    publicKeyConfigured: Boolean(publicKey),
    mode: apiConfigured ? detectRazorpayMode(keyId) : "unconfigured",
  };
}
