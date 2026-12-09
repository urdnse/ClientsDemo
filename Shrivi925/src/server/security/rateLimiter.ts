/**
 * SHRIVI Production Security - Distributed PostgreSQL Rate Limiter & Trusted Client IP
 *
 * Uses atomic `INSERT ... ON CONFLICT DO UPDATE` against PostgreSQL `RateLimitBucket`
 * so brute-force, registration, checkout, and coupon throttles enforce consistently
 * across serverless instances with zero raw PII stored in rate-limit keys.
 */

import crypto from "crypto";
import { isIP } from "node:net";
import { prisma } from "../db/prisma";
import { jsonResponse } from "../middleware/cors";

const DEFAULT_CLEANUP_GRACE_MS = 5 * 60 * 1000;
const CLEANUP_THROTTLE_MS = 60 * 1000;
const BFF_IP_SIGNATURE_DOMAIN = "shrivi-bff-client-ip-v1";
const BFF_IP_MAX_CLOCK_SKEW_SECONDS = 60;
const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/;

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  unavailable?: boolean;
}

function getBffIpVerificationSecret(): string | null {
  const raw =
    process.env.ADMIN_BFF_SHARED_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    "";
  if (!raw) return null;
  const minLength = process.env.NODE_ENV === "production" ? 32 : 16;
  return raw.length >= minLength ? raw : null;
}

/**
 * Extracts a client IP address without trusting spoofable leftmost X-Forwarded-For values.
 * Prefers platform-verified single-client headers (`x-vercel-forwarded-for`, `x-real-ip`,
 * `cf-connecting-ip`) and otherwise uses the rightmost X-Forwarded-For hop appended by the trusted proxy.
 */
export function extractTrustedClientIp(request: Request): string {
  const candidates = [
    request.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim(),
    request.headers.get("x-real-ip")?.trim(),
    request.headers.get("cf-connecting-ip")?.trim(),
    request.headers.get("x-forwarded-for")?.split(",").pop()?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate && isIP(candidate) !== 0) {
      return candidate.toLowerCase();
    }
  }

  return "unknown";
}

/**
 * Verifies an HMAC-SHA256 signed client-IP assertion sent by the authenticated SHRIVI Admin BFF.
 * Only accepts assertions matching `X-Client-Type: shrivi-admin-bff`, a configured shared secret,
 * a valid IP address, an intact constant-time signature over `(method, path, ts, ip)`, and a
 * 60-second timestamp freshness window. Falls back cleanly to `extractTrustedClientIp` otherwise.
 */
export function extractVerifiedBffOrTrustedClientIp(
  request: Request,
  options: { method: string; path: string; nowMs?: number }
): string {
  if (request.headers.get("x-client-type")?.toLowerCase() !== "shrivi-admin-bff") {
    return extractTrustedClientIp(request);
  }

  const secret = getBffIpVerificationSecret();
  if (!secret) {
    return extractTrustedClientIp(request);
  }

  const claimedIp = request.headers.get("x-shrivi-client-ip")?.trim();
  const tsRaw = request.headers.get("x-shrivi-client-ip-ts")?.trim();
  const sigRaw = request.headers.get("x-shrivi-client-ip-sig")?.trim().toLowerCase();

  if (!claimedIp || !tsRaw || !sigRaw) {
    return extractTrustedClientIp(request);
  }

  if (isIP(claimedIp) === 0 || !/^\d{10,13}$/.test(tsRaw) || !HEX_SHA256_REGEX.test(sigRaw)) {
    return extractTrustedClientIp(request);
  }

  const nowSeconds = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const tsSeconds = Number.parseInt(tsRaw, 10);
  if (!Number.isFinite(tsSeconds) || Math.abs(nowSeconds - tsSeconds) > BFF_IP_MAX_CLOCK_SKEW_SECONDS) {
    return extractTrustedClientIp(request);
  }

  const normalizedIp = claimedIp.toLowerCase();
  const payload = [
    BFF_IP_SIGNATURE_DOMAIN,
    options.method.toUpperCase(),
    options.path,
    tsRaw,
    normalizedIp,
  ].join(":");

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const actualBuf = Buffer.from(sigRaw, "hex");
  const expectedBuf = Buffer.from(expectedSig, "hex");
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return extractTrustedClientIp(request);
  }

  return normalizedIp;
}

/**
 * Produces a deterministic, non-reversible identifier digest so raw emails, phones,
 * or client IPs are never written into `RateLimitBucket.key`.
 */
export function hashRateLimitIdentifier(namespace: string, rawValue: string): string {
  const normalized = rawValue.trim().toLowerCase();
  return crypto
    .createHash("sha256")
    .update(`shrivi-rl-v1:${namespace}:${normalized}`)
    .digest("hex")
    .slice(0, 32);
}

export function buildScopedRateLimitKey(
  scope: string,
  ...subjects: Array<[namespace: string, value: string]>
): string {
  const hashedParts = subjects.map(
    ([ns, val]) => `${ns}_${hashRateLimitIdentifier(ns, val)}`
  );
  return `${scope}:${hashedParts.join(":")}`;
}

/**
 * Deletes bounded batches of rate-limit buckets that expired strictly before
 * `NOW() - graceMs`, leaving active or boundary-resetting windows untouched.
 */
export async function cleanupExpiredRateLimitBuckets(
  graceMs = DEFAULT_CLEANUP_GRACE_MS,
  batchSize = 200
): Promise<number> {
  const safeGraceMs = Math.max(0, Math.floor(graceMs));
  const safeBatchSize = Math.max(1, Math.min(1000, Math.floor(batchSize)));
  const deleted = await prisma.$queryRaw<Array<{ key: string }>>`
    DELETE FROM "RateLimitBucket"
    WHERE "key" IN (
      SELECT "key"
      FROM "RateLimitBucket"
      WHERE "resetAt" < (NOW() AT TIME ZONE 'UTC') - (${safeGraceMs} * INTERVAL '1 millisecond')
        AND "key" <> 'geocoder:nominatim:global-slot'
      ORDER BY "resetAt" ASC
      LIMIT ${safeBatchSize}
    )
    RETURNING "key"
  `;
  return deleted.length;
}

export class PersistentRateLimiter {
  private lastCleanupAtMs = 0;

  private triggerThrottledCleanup(): void {
    const now = Date.now();
    if (now - this.lastCleanupAtMs < CLEANUP_THROTTLE_MS) return;
    this.lastCleanupAtMs = now;
    void cleanupExpiredRateLimitBuckets(DEFAULT_CLEANUP_GRACE_MS, 200).catch(() => {});
  }

  /**
   * Atomically creates or updates a PostgreSQL rate-limit bucket for `key`.
   * Fails closed (`allowed: false, unavailable: true`) if PostgreSQL cannot be reached.
   */
  public async check(
    key: string,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000
  ): Promise<RateLimitCheckResult> {
    const safeMax = Math.max(1, Math.floor(maxAttempts));
    const safeWindowMs = Math.max(1000, Math.floor(windowMs));

    try {
      const rows = await prisma.$queryRaw<
        Array<{ count: number; resetAtEpoch: number | string; nowEpoch: number | string }>
      >`
        INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
        VALUES (${key}, 1, (NOW() AT TIME ZONE 'UTC') + (${safeWindowMs} * INTERVAL '1 millisecond'), (NOW() AT TIME ZONE 'UTC'))
        ON CONFLICT ("key") DO UPDATE
        SET
          "count" = CASE
            WHEN "RateLimitBucket"."resetAt" <= (NOW() AT TIME ZONE 'UTC') THEN 1
            ELSE "RateLimitBucket"."count" + 1
          END,
          "resetAt" = CASE
            WHEN "RateLimitBucket"."resetAt" <= (NOW() AT TIME ZONE 'UTC') THEN (NOW() AT TIME ZONE 'UTC') + (${safeWindowMs} * INTERVAL '1 millisecond')
            ELSE "RateLimitBucket"."resetAt"
          END,
          "updatedAt" = (NOW() AT TIME ZONE 'UTC')
        RETURNING
          "count",
          EXTRACT(EPOCH FROM "resetAt") AS "resetAtEpoch",
          EXTRACT(EPOCH FROM (NOW() AT TIME ZONE 'UTC')) AS "nowEpoch"
      `;

      this.triggerThrottledCleanup();

      const row = rows[0];
      if (!row) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: 60,
          unavailable: true,
        };
      }

      const count = Number(row.count);
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(Number(row.resetAtEpoch) - Number(row.nowEpoch))
      );

      if (count > safeMax) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds,
        };
      }

      return {
        allowed: true,
        remaining: Math.max(0, safeMax - count),
        retryAfterSeconds: 0,
      };
    } catch (error) {
      console.error("[RATE_LIMIT_FAIL_CLOSED]", {
        scope: key.split(":")[0] || "unknown",
        message: error instanceof Error ? error.message : "Database unavailable",
      });
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: 60,
        unavailable: true,
      };
    }
  }

  public async reset(key: string): Promise<void> {
    try {
      await prisma.rateLimitBucket.deleteMany({ where: { key } });
    } catch (error) {
      console.warn("[RATE_LIMIT_RESET_WARN]", {
        scope: key.split(":")[0] || "unknown",
        message: error instanceof Error ? error.message : "Reset skipped",
      });
    }
  }
}

export function buildRateLimitErrorResponse(
  result: RateLimitCheckResult,
  rateLimitMessage: string,
  request: Request
) {
  if (result.unavailable) {
    return jsonResponse(
      {
        success: false,
        error: "Security verification is temporarily unavailable. Please try again shortly.",
      },
      503,
      request
    );
  }

  const res = jsonResponse(
    {
      success: false,
      error: rateLimitMessage,
      retryAfter: result.retryAfterSeconds,
    },
    429,
    request
  );
  res.headers.set("Retry-After", String(result.retryAfterSeconds));
  return res;
}

export const authRateLimiter = new PersistentRateLimiter();
export const checkoutRateLimiter = new PersistentRateLimiter();
export const couponRateLimiter = new PersistentRateLimiter();
