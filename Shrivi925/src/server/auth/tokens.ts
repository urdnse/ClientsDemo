/**
 * SHRIVI Server-Side Authentication & Role-Based Authorization
 *
 * Implements HMAC SHA-256 signed stateless JWT-style tokens using Node's native crypto module.
 * No external dependencies required.
 * Strictly verifies JWT_SECRET in production.
 */

import crypto from "crypto";
import { User, UserRole } from "../types/api";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim() === "") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "CRITICAL SECURITY CONFIGURATION ERROR: 'JWT_SECRET' environment variable is missing. " +
        "A secure, random secret key (minimum 32 characters) must be configured in production."
      );
    }
    return "dev_only_insecure_shrivi_jwt_secret_not_for_production_use_2026";
  }

  if (secret.length < 32 && process.env.NODE_ENV === "production") {
    throw new Error(
      "INSECURE_SECRET: 'JWT_SECRET' must be at least 32 characters long in production."
    );
  }

  return secret;
}

export interface TokenPayload {
  typ?: "customer_access" | "admin_access" | "order_receipt";
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  jti?: string;
  iat: number;
  exp: number;
}

export interface AdminTokenPayload extends TokenPayload {
  jti: string;
}

const MAX_REVOKED_JTIS = 10_000;
const revokedTokenJtis = new Map<string, number>();

function pruneRevokedTokens(nowSeconds: number): void {
  for (const [jti, exp] of revokedTokenJtis.entries()) {
    if (exp <= nowSeconds) {
      revokedTokenJtis.delete(jti);
    }
  }
  while (revokedTokenJtis.size >= MAX_REVOKED_JTIS) {
    const oldestKey = revokedTokenJtis.keys().next().value;
    if (!oldestKey) break;
    revokedTokenJtis.delete(oldestKey);
  }
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64").toString("utf-8");
}

export function assertJwtConfigured(): void {
  getJwtSecret();
}

interface ReceiptTokenPayload {
  typ: "order_receipt";
  orderId: string;
  email: string;
  iat: number;
  exp: number;
}

function signTokenPayload(payload: object): string {
  const secret = getJwtSecret();
  const header = { alg: "HS256", typ: "JWT" };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signatureInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto
    .createHmac("sha256", secret)
    .update(signatureInput)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${signatureInput}.${signature}`;
}

function hasValidHs256Header(encodedHeader: string): boolean {
  try {
    const header = JSON.parse(base64UrlDecode(encodedHeader)) as { alg?: unknown } | null;
    return Boolean(
      header &&
        typeof header === "object" &&
        !Array.isArray(header) &&
        header.alg === "HS256"
    );
  } catch {
    return false;
  }
}

function verifySignedPayload<T>(token: string): T | null {
  try {
    const secret = getJwtSecret();
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, signature] = parts;
    if (!hasValidHs256Header(encodedHeader)) return null;
    const signatureInput = `${encodedHeader}.${encodedPayload}`;

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(signatureInput)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as T & {
      exp?: number;
      jti?: string;
    };
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) {
      return null;
    }

    if (payload.jti) {
      pruneRevokedTokens(now);
      if (revokedTokenJtis.has(payload.jti)) {
        return null;
      }
    }

    return payload;
  } catch {
    return null;
  }
}

export function generateCustomerToken(
  user: User,
  expiresInSeconds = 86400 * 7
): { token: string; tokenId: string; expiresAt: Date } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;
  const tokenId = crypto.randomBytes(16).toString("hex");
  const payload: TokenPayload = {
    typ: "customer_access",
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    jti: tokenId,
    iat: now,
    exp,
  };
  return {
    token: signTokenPayload(payload),
    tokenId,
    expiresAt: new Date(exp * 1000),
  };
}

export function generateToken(user: User, expiresInSeconds = 86400 * 7): string {
  return generateCustomerToken(user, expiresInSeconds).token;
}

export function generateAdminToken(
  user: User,
  expiresInSeconds = 8 * 60 * 60
): { token: string; tokenId: string; expiresAt: Date } {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;
  const tokenId = crypto.randomBytes(16).toString("hex");
  const payload: AdminTokenPayload = {
    typ: "admin_access",
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    jti: tokenId,
    iat: now,
    exp,
  };
  return {
    token: signTokenPayload(payload),
    tokenId,
    expiresAt: new Date(exp * 1000),
  };
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  try {
    const secret = getJwtSecret();
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, signature] = parts;
    if (!hasValidHs256Header(encodedHeader)) return null;
    const signatureInput = `${encodedHeader}.${encodedPayload}`;
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(signatureInput)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as AdminTokenPayload & {
      typ?: string;
    };
    const now = Math.floor(Date.now() / 1000);
    if (
      !payload ||
      payload.typ !== "admin_access" ||
      !payload.sub ||
      !payload.role ||
      typeof payload.jti !== "string" ||
      !payload.jti.trim() ||
      typeof payload.exp !== "number" ||
      payload.exp <= now
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function revokeToken(token: string): boolean {
  const payload = verifyToken(token);
  if (!payload) return false;
  const key = payload.jti || crypto.createHash("sha256").update(token).digest("hex");
  const now = Math.floor(Date.now() / 1000);
  pruneRevokedTokens(now);
  revokedTokenJtis.set(key, payload.exp);
  return true;
}

export function verifyToken(token: string): (TokenPayload & { jti: string }) | null {
  const payload = verifySignedPayload<TokenPayload & { typ?: string }>(token);
  if (
    !payload ||
    payload.typ !== "customer_access" ||
    !payload.sub ||
    typeof payload.jti !== "string" ||
    !payload.jti.trim() ||
    payload.role !== "customer"
  ) {
    return null;
  }
  const tokenKey = payload.jti || crypto.createHash("sha256").update(token).digest("hex");
  if (revokedTokenJtis.has(tokenKey)) {
    return null;
  }
  return payload as TokenPayload & { jti: string };
}

export function generateOrderReceiptToken(
  orderId: string,
  email: string,
  expiresInSeconds = 86400 * 7
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: ReceiptTokenPayload = {
    typ: "order_receipt",
    orderId,
    email: email.toLowerCase().trim(),
    iat: now,
    exp: now + expiresInSeconds,
  };
  return signTokenPayload(payload);
}

export function verifyOrderReceiptToken(
  token: string,
  expectedOrderId: string
): { email: string } | null {
  const payload = verifySignedPayload<ReceiptTokenPayload>(token);
  if (
    !payload ||
    payload.typ !== "order_receipt" ||
    !payload.orderId ||
    !payload.email ||
    payload.orderId !== expectedOrderId
  ) {
    return null;
  }
  return { email: payload.email.toLowerCase().trim() };
}
