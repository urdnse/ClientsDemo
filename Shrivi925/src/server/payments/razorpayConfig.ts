/**
 * SHRIVI Server-Only Razorpay Configuration Validation
 *
 * Strictly separates server secrets (RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET)
 * from public checkout Key ID (NEXT_PUBLIC_RAZORPAY_KEY_ID / RAZORPAY_KEY_ID),
 * prevents public/server Key ID mismatches, and enforces Test vs Live mode separation:
 * - Production rejects Test Mode (`rzp_test_*`) keys and fails closed.
 * - Staging / preview / local environments reject Live Mode (`rzp_live_*`) keys and fail closed.
 * Never exposes secret values in logs or error responses.
 *
 * Optional explicit mode control:
 *   RAZORPAY_ENV_MODE = "test" | "staging" | "live" | "production"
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
  mode: "test" | "live";
}

export type ExpectedRazorpayMode = "test" | "live";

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

export function resolveExpectedRazorpayMode(): ExpectedRazorpayMode {
  const explicitRaw = process.env.RAZORPAY_ENV_MODE?.trim().toLowerCase();
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  const appEnv = process.env.APP_ENV?.trim().toLowerCase();
  const nodeEnv = process.env.NODE_ENV?.trim().toLowerCase();

  const isStagingContext =
    vercelEnv === "preview" || appEnv === "staging" || appEnv === "preview";
  const isProductionContext =
    vercelEnv === "production" ||
    (nodeEnv === "production" && !isStagingContext && appEnv !== "development" && appEnv !== "test");

  if (explicitRaw) {
    if (explicitRaw === "test" || explicitRaw === "staging") {
      if (isProductionContext) {
        throw new RazorpayConfigError(
          "Razorpay configuration conflict: Test/Staging mode cannot be enabled in production."
        );
      }
      return "test";
    }

    if (explicitRaw === "live" || explicitRaw === "production") {
      if (isStagingContext || (!isProductionContext && (nodeEnv === "development" || nodeEnv === "test"))) {
        throw new RazorpayConfigError(
          "Razorpay configuration conflict: Live mode cannot be used in staging or local non-production environments."
        );
      }
      return "live";
    }

    throw new RazorpayConfigError(
      "Invalid RAZORPAY_ENV_MODE configuration. Expected 'test' (or 'staging') or 'live' (or 'production')."
    );
  }

  return isProductionContext ? "live" : "test";
}

function readAndValidateKeyIds(): {
  keyId: string | null;
  publicKeyId: string | null;
} {
  const keyId =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_ID) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_ID);
  const publicKeyId = normalizeConfiguredValue(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);

  if (keyId && publicKeyId && keyId !== publicKeyId) {
    throw new RazorpayConfigError(
      "Razorpay configuration mismatch: NEXT_PUBLIC_RAZORPAY_KEY_ID does not match server RAZORPAY_KEY_ID."
    );
  }

  return { keyId, publicKeyId };
}

export function getRazorpayCredentials(): RazorpayCredentials {
  const { keyId } = readAndValidateKeyIds();
  const keySecret =
    normalizeConfiguredValue(process.env.RAZORPAY_KEY_SECRET) ??
    normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_SECRET);

  if (!keyId || !keySecret) {
    throw new RazorpayConfigError(
      "Razorpay API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server."
    );
  }

  const detectedMode = detectRazorpayMode(keyId);
  if (detectedMode !== "test" && detectedMode !== "live") {
    throw new RazorpayConfigError(
      "Invalid Razorpay Key ID format: expected 'rzp_test_*' or 'rzp_live_*' prefix."
    );
  }

  const expectedMode = resolveExpectedRazorpayMode();
  if (expectedMode === "live" && detectedMode !== "live") {
    throw new RazorpayConfigError(
      "Production payment gateway requires Razorpay Live Mode credentials (rzp_live_*); Test Mode keys are rejected."
    );
  }

  if (expectedMode === "test" && detectedMode !== "test") {
    throw new RazorpayConfigError(
      "Staging and local environments require Razorpay Test Mode credentials (rzp_test_*); Live Mode keys are rejected."
    );
  }

  return { keyId, keySecret, mode: detectedMode };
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
  try {
    const { keyId, publicKeyId } = readAndValidateKeyIds();
    return publicKeyId ?? keyId;
  } catch {
    return null;
  }
}

export function getRazorpayConfigStatus(): {
  apiConfigured: boolean;
  webhookConfigured: boolean;
  publicKeyConfigured: boolean;
  mode: "test" | "live" | "unknown" | "unconfigured";
  configError?: string;
} {
  const webhookSecret = normalizeConfiguredValue(process.env.RAZORPAY_WEBHOOK_SECRET);

  try {
    const creds = getRazorpayCredentials();
    return {
      apiConfigured: true,
      webhookConfigured: Boolean(webhookSecret),
      publicKeyConfigured: Boolean(getPublicRazorpayKeyId()),
      mode: creds.mode,
    };
  } catch (err) {
    let fallbackMode: "test" | "live" | "unknown" | "unconfigured" = "unconfigured";
    const keyId =
      normalizeConfiguredValue(process.env.RAZORPAY_KEY_ID) ??
      normalizeConfiguredValue(process.env.PAYMENT_GATEWAY_KEY_ID);
    if (keyId) {
      fallbackMode = detectRazorpayMode(keyId);
    }

    return {
      apiConfigured: false,
      webhookConfigured: Boolean(webhookSecret),
      publicKeyConfigured: Boolean(getPublicRazorpayKeyId()),
      mode: fallbackMode,
      configError: err instanceof Error ? err.message : "Razorpay configuration invalid",
    };
  }
}
