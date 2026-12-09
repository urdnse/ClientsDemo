import crypto from "node:crypto";
import { isIP } from "node:net";

const MAX_RETRY_AFTER_SECONDS = 86_400;
const BFF_IP_SIGNATURE_DOMAIN = "shrivi-bff-client-ip-v1";

/**
 * Extracts a client IP exclusively from Vercel-injected edge headers when running on Vercel.
 * Returns null outside Vercel or when verified edge headers are missing/invalid.
 *
 * Security contract:
 * - Never reads generic client-spoofable `X-Forwarded-For`, `Forwarded`, or `X-Client-IP`.
 * - Trusts `x-vercel-forwarded-for` (rightmost edge-observed IP) and `x-real-ip` ONLY when
 *   `process.env.VERCEL === "1"` guarantees Vercel's edge reverse proxy overwrites ingress headers.
 */
export function extractVercelVerifiedClientIp(request: Request): string | null {
  if (process.env.VERCEL !== "1") {
    return null;
  }

  const candidates = [
    request.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim(),
    request.headers.get("x-real-ip")?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate && isIP(candidate) !== 0) {
      return candidate.toLowerCase();
    }
  }

  return null;
}

/**
 * Resolves the shared secret used to sign BFF -> Backend client-IP assertions.
 * Never falls back to hardcoded defaults.
 */
export function getBffIpAssertionSecret(): string | null {
  const raw =
    process.env.ADMIN_BFF_SHARED_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    "";

  if (!raw) {
    return null;
  }

  const minLength = process.env.NODE_ENV === "production" ? 32 : 16;
  if (raw.length < minLength) {
    return null;
  }

  return raw;
}

export function buildBffClientIpSignaturePayload(params: {
  method: string;
  path: string;
  timestampSeconds: string;
  clientIp: string;
}): string {
  return [
    BFF_IP_SIGNATURE_DOMAIN,
    params.method.toUpperCase(),
    params.path,
    params.timestampSeconds,
    params.clientIp.toLowerCase(),
  ].join(":");
}

/**
 * Signs an extracted Vercel client IP with a short-lived HMAC-SHA256 assertion bound to the
 * target method, backend route path, and Unix epoch timestamp so external callers cannot spoof
 * rate-limit IPs and Vercel edge re-proxying between ShriviAdmin and Shrivi925 preserves it.
 */
export function createSignedBffClientIpHeaders(params: {
  request: Request;
  method: string;
  path: string;
  nowMs?: number;
}): Record<string, string> {
  const clientIp = extractVercelVerifiedClientIp(params.request);
  const secret = getBffIpAssertionSecret();

  if (!clientIp || !secret) {
    return {};
  }

  const timestampSeconds = String(Math.floor((params.nowMs ?? Date.now()) / 1000));
  const payload = buildBffClientIpSignaturePayload({
    method: params.method,
    path: params.path,
    timestampSeconds,
    clientIp,
  });

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  return {
    "X-Shrivi-Client-Ip": clientIp,
    "X-Shrivi-Client-Ip-Ts": timestampSeconds,
    "X-Shrivi-Client-Ip-Sig": signature,
  };
}

/**
 * Validates and normalizes `Retry-After` integer seconds from upstream 429 responses.
 */
export function parsePositiveRetryAfterSeconds(
  headerValue: string | null,
  fallbackBodyValue?: unknown
): number | null {
  const parseCandidate = (raw: unknown): number | null => {
    if (typeof raw === "number" && Number.isInteger(raw) && raw > 0 && raw <= MAX_RETRY_AFTER_SECONDS) {
      return raw;
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (/^\d{1,5}$/.test(trimmed)) {
        const parsed = Number.parseInt(trimmed, 10);
        if (parsed > 0 && parsed <= MAX_RETRY_AFTER_SECONDS) {
          return parsed;
        }
      }
    }
    return null;
  };

  return parseCandidate(headerValue) ?? parseCandidate(fallbackBodyValue);
}
