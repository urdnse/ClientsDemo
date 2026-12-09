/**
 * SHRIVI Google OAuth 2.0 / OpenID Connect Service
 *
 * Security invariants:
 * - Strictly enforces GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL.
 * - Never trusts Host headers or client query params for redirect_uri construction.
 * - Uses PKCE (S256) + signed CSRF state + cryptographic OIDC nonce stored in an
 *   HMAC-signed HTTP-only transaction cookie.
 * - Verifies Google ID tokens cryptographically server-side via Google JWKS (RS256),
 *   checking iss, aud, azp, exp, nbf, iat, nonce, sub, and email_verified === true.
 * - Keeps Admin/Staff authentication strictly isolated: Google login can never sign in
 *   to or elevate privileges for ADMIN/STAFF accounts.
 * - Never links prior unauthenticated guest orders to a newly authenticated Google account.
 */

import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "../db/prisma";
import { CUSTOMER_SESSION_TTL_SECONDS } from "./customerSessions";
import { generateCustomerToken } from "./tokens";
import { User } from "../types/api";

export const GOOGLE_OAUTH_COOKIE_NAME = "shrivi_google_oauth";
const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS_ENDPOINT = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const OAUTH_TX_TTL_SECONDS = 10 * 60;
const JWKS_DEFAULT_TTL_MS = 60 * 60 * 1000;

export class GoogleOAuthConfigError extends Error {
  public readonly status = 503;
  public readonly code = "GOOGLE_OAUTH_NOT_CONFIGURED";

  constructor(message: string) {
    super(message);
    this.name = "GoogleOAuthConfigError";
  }
}

export class GoogleOAuthError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "GoogleOAuthError";
    this.code = code;
    this.status = status;
  }
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export interface GoogleOAuthTransactionState {
  state: string;
  nonce: string;
  codeVerifier: string;
  redirectTo: string;
  iat: number;
  exp: number;
}

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

interface GoogleJwk extends crypto.JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

let cachedJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;

export function clearGoogleJwksCacheForTests(): void {
  cachedJwks = null;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecodeToBuffer(str: string): Buffer {
  let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) {
    b64 += "=";
  }
  return Buffer.from(b64, "base64");
}

function getOAuthStateSigningSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new GoogleOAuthConfigError(
        "CRITICAL: JWT_SECRET must be configured before using Google OAuth."
      );
    }
    return "dev_only_insecure_shrivi_jwt_secret_not_for_production_use_2026";
  }
  if (secret.length < 32 && process.env.NODE_ENV === "production") {
    throw new GoogleOAuthConfigError(
      "JWT_SECRET must be at least 32 characters long in production."
    );
  }
  return secret;
}

function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export function validateGoogleCallbackUrl(rawUrl?: string | null): string {
  const trimmed = rawUrl?.trim() || "";
  if (!trimmed) {
    throw new GoogleOAuthConfigError(
      "GOOGLE_CALLBACK_URL is not configured."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new GoogleOAuthConfigError("GOOGLE_CALLBACK_URL must be a valid URL.");
  }

  if (parsed.username || parsed.password || parsed.hash || parsed.search) {
    throw new GoogleOAuthConfigError(
      "GOOGLE_CALLBACK_URL must not contain credentials, query params, or fragments."
    );
  }

  const isLocalHttp =
    process.env.NODE_ENV !== "production" &&
    parsed.protocol === "http:" &&
    isLocalHostname(parsed.hostname);

  if (parsed.protocol !== "https:" && !isLocalHttp) {
    throw new GoogleOAuthConfigError(
      "GOOGLE_CALLBACK_URL must use https:// in production."
    );
  }

  if (parsed.pathname !== "/api/v1/auth/google/callback") {
    throw new GoogleOAuthConfigError(
      "GOOGLE_CALLBACK_URL pathname must be /api/v1/auth/google/callback."
    );
  }

  return parsed.toString();
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL?.trim() || "";

  if (!clientId || !clientSecret || !callbackUrl) {
    throw new GoogleOAuthConfigError(
      "Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_CALLBACK_URL."
    );
  }

  return {
    clientId,
    clientSecret,
    callbackUrl: validateGoogleCallbackUrl(callbackUrl),
  };
}

export function isGoogleOAuthConfigured(): boolean {
  try {
    getGoogleOAuthConfig();
    return true;
  } catch {
    return false;
  }
}

export function sanitizePostLoginRedirect(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "/account";
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.length > 256 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return "/account";
  }
  return trimmed;
}

export function createOAuthTransaction(redirectTo?: string | null): {
  payload: GoogleOAuthTransactionState;
  signedCookieValue: string;
  codeChallenge: string;
} {
  const now = Math.floor(Date.now() / 1000);
  const state = base64UrlEncode(crypto.randomBytes(32));
  const nonce = base64UrlEncode(crypto.randomBytes(32));
  const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
  const codeChallenge = base64UrlEncode(
    crypto.createHash("sha256").update(codeVerifier).digest()
  );

  const payload: GoogleOAuthTransactionState = {
    state,
    nonce,
    codeVerifier,
    redirectTo: sanitizePostLoginRedirect(redirectTo),
    iat: now,
    exp: now + OAUTH_TX_TTL_SECONDS,
  };

  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto
      .createHmac("sha256", getOAuthStateSigningSecret())
      .update(encoded)
      .digest()
  );

  return {
    payload,
    signedCookieValue: `${encoded}.${sig}`,
    codeChallenge,
  };
}

export function verifyOAuthTransactionCookie(
  rawCookie?: string | null
): GoogleOAuthTransactionState | null {
  if (!rawCookie || typeof rawCookie !== "string") return null;
  const parts = rawCookie.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const expectedSig = base64UrlEncode(
      crypto
        .createHmac("sha256", getOAuthStateSigningSecret())
        .update(encoded)
        .digest()
    );
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      base64UrlDecodeToBuffer(encoded).toString("utf-8")
    ) as Partial<GoogleOAuthTransactionState>;

    const now = Math.floor(Date.now() / 1000);
    if (
      !decoded ||
      typeof decoded.state !== "string" ||
      !decoded.state ||
      typeof decoded.nonce !== "string" ||
      !decoded.nonce ||
      typeof decoded.codeVerifier !== "string" ||
      !decoded.codeVerifier ||
      typeof decoded.exp !== "number" ||
      decoded.exp <= now
    ) {
      return null;
    }

    return {
      state: decoded.state,
      nonce: decoded.nonce,
      codeVerifier: decoded.codeVerifier,
      redirectTo: sanitizePostLoginRedirect(decoded.redirectTo),
      iat: typeof decoded.iat === "number" ? decoded.iat : now,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

export function timingSafeStringMatch(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length === 0 || aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function buildGoogleAuthorizationUrl(params: {
  config: GoogleOAuthConfig;
  state: string;
  nonce: string;
  codeChallenge: string;
}): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set("client_id", params.config.clientId);
  url.searchParams.set("redirect_uri", params.config.callbackUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.nonce);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

function isSecureCookieRequest(request?: Request): boolean {
  if (!request) return process.env.NODE_ENV === "production";
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  return request.url.startsWith("https://");
}

export function attachGoogleOAuthCookie(
  response: NextResponse,
  signedCookieValue: string,
  request?: Request
): NextResponse {
  response.cookies.set(GOOGLE_OAUTH_COOKIE_NAME, signedCookieValue, {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/v1/auth/google",
    secure: isSecureCookieRequest(request),
    maxAge: OAUTH_TX_TTL_SECONDS,
  });
  return response;
}

export function clearGoogleOAuthCookie(
  response: NextResponse,
  request?: Request
): NextResponse {
  response.cookies.set(GOOGLE_OAUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/v1/auth/google",
    secure: isSecureCookieRequest(request),
    maxAge: 0,
  });
  return response;
}

async function fetchGoogleJwks(
  fetchFn: typeof fetch,
  forceRefresh = false
): Promise<GoogleJwk[]> {
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAt > Date.now()) {
    return cachedJwks.keys;
  }

  const res = await fetchFn(GOOGLE_JWKS_ENDPOINT, {
    method: "GET",
    headers: { accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new GoogleOAuthError(
      "GOOGLE_JWKS_UNAVAILABLE",
      "Unable to verify Google identity keys right now.",
      502
    );
  }

  const json = (await res.json().catch(() => null)) as { keys?: GoogleJwk[] } | null;
  if (!json || !Array.isArray(json.keys) || json.keys.length === 0) {
    throw new GoogleOAuthError(
      "GOOGLE_JWKS_INVALID",
      "Invalid identity key set received from Google.",
      502
    );
  }

  let ttlMs = JWKS_DEFAULT_TTL_MS;
  const cc = res.headers.get("cache-control") || "";
  const match = /max-age=(\d+)/i.exec(cc);
  if (match) {
    const parsedSeconds = Number(match[1]);
    if (Number.isFinite(parsedSeconds) && parsedSeconds > 0) {
      ttlMs = Math.min(parsedSeconds * 1000, 24 * 60 * 60 * 1000);
    }
  }

  cachedJwks = {
    keys: json.keys,
    expiresAt: Date.now() + ttlMs,
  };
  return json.keys;
}

export async function verifyGoogleIdToken(params: {
  idToken: string;
  expectedClientId: string;
  expectedNonce: string;
  fetchFn?: typeof fetch;
  jwksOverride?: GoogleJwk[];
}): Promise<VerifiedGoogleIdentity> {
  const parts = params.idToken.split(".");
  if (parts.length !== 3) {
    throw new GoogleOAuthError("INVALID_ID_TOKEN", "Malformed Google ID token.", 401);
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  let header: { alg?: string; kid?: string; typ?: string };
  let claims: {
    iss?: string;
    aud?: string;
    azp?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
    nonce?: string;
    exp?: number;
    nbf?: number;
    iat?: number;
  };

  try {
    header = JSON.parse(base64UrlDecodeToBuffer(encodedHeader).toString("utf-8"));
    claims = JSON.parse(base64UrlDecodeToBuffer(encodedPayload).toString("utf-8"));
  } catch {
    throw new GoogleOAuthError("INVALID_ID_TOKEN", "Unable to parse Google ID token.", 401);
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new GoogleOAuthError(
      "INVALID_ID_TOKEN_ALG",
      "Unsupported Google ID token signing algorithm.",
      401
    );
  }

  const fetchImpl = params.fetchFn || fetch;
  let keys = params.jwksOverride || (await fetchGoogleJwks(fetchImpl, false));
  let matchingJwk = keys.find((k) => k.kid === header.kid);

  if (!matchingJwk && !params.jwksOverride) {
    keys = await fetchGoogleJwks(fetchImpl, true);
    matchingJwk = keys.find((k) => k.kid === header.kid);
  }

  if (!matchingJwk) {
    throw new GoogleOAuthError(
      "UNKNOWN_SIGNING_KEY",
      "Unable to verify Google ID token signature key.",
      401
    );
  }

  let publicKey: crypto.KeyObject;
  try {
    publicKey = crypto.createPublicKey({
      key: matchingJwk as crypto.JsonWebKey,
      format: "jwk",
    });
  } catch {
    throw new GoogleOAuthError(
      "INVALID_SIGNING_KEY",
      "Invalid Google verification public key.",
      401
    );
  }

  const signatureValid = crypto.verify(
    "RSA-SHA256",
    Buffer.from(`${encodedHeader}.${encodedPayload}`),
    publicKey,
    base64UrlDecodeToBuffer(encodedSignature)
  );

  if (!signatureValid) {
    throw new GoogleOAuthError(
      "INVALID_ID_TOKEN_SIGNATURE",
      "Google ID token cryptographic verification failed.",
      401
    );
  }

  const now = Math.floor(Date.now() / 1000);
  if (!claims.iss || !GOOGLE_ISSUERS.has(claims.iss)) {
    throw new GoogleOAuthError("INVALID_ISSUER", "Invalid token issuer.", 401);
  }

  if (claims.aud !== params.expectedClientId) {
    throw new GoogleOAuthError("INVALID_AUDIENCE", "Google token audience mismatch.", 401);
  }

  if (claims.azp && claims.azp !== params.expectedClientId) {
    throw new GoogleOAuthError("INVALID_AZP", "Google token authorized party mismatch.", 401);
  }

  if (typeof claims.exp !== "number" || claims.exp <= now) {
    throw new GoogleOAuthError("TOKEN_EXPIRED", "Google sign-in token expired.", 401);
  }

  if (typeof claims.nbf === "number" && claims.nbf > now + 60) {
    throw new GoogleOAuthError("TOKEN_NOT_YET_VALID", "Google token not yet valid.", 401);
  }

  if (typeof claims.iat === "number" && claims.iat > now + 300) {
    throw new GoogleOAuthError("TOKEN_FUTURE_IAT", "Google token issue timestamp invalid.", 401);
  }

  if (!claims.nonce || !timingSafeStringMatch(claims.nonce, params.expectedNonce)) {
    throw new GoogleOAuthError("NONCE_MISMATCH", "Google OAuth security nonce mismatch.", 401);
  }

  const sub = typeof claims.sub === "string" ? claims.sub.trim() : "";
  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";

  if (!sub || !email || claims.email_verified !== true) {
    throw new GoogleOAuthError(
      "GOOGLE_EMAIL_UNVERIFIED",
      "Your Google account must have a verified email address to sign in.",
      403
    );
  }

  const safePicture =
    typeof claims.picture === "string" && claims.picture.startsWith("https://")
      ? claims.picture.slice(0, 500)
      : undefined;

  const fallbackName = email.split("@")[0] || "SHRIVI Member";
  const safeName =
    typeof claims.name === "string" && claims.name.trim().length >= 2
      ? claims.name.trim().slice(0, 80)
      : fallbackName;

  return {
    sub,
    email,
    emailVerified: true,
    name: safeName,
    picture: safePicture,
  };
}

export async function exchangeGoogleAuthorizationCode(params: {
  code: string;
  codeVerifier: string;
  config: GoogleOAuthConfig;
  expectedNonce: string;
  fetchFn?: typeof fetch;
  jwksOverride?: GoogleJwk[];
}): Promise<VerifiedGoogleIdentity> {
  const fetchImpl = params.fetchFn || fetch;
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.config.clientId,
    client_secret: params.config.clientSecret,
    redirect_uri: params.config.callbackUrl,
    grant_type: "authorization_code",
    code_verifier: params.codeVerifier,
  });

  const tokenRes = await fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });

  const tokenJson = (await tokenRes.json().catch(() => null)) as
    | { id_token?: string; error?: string }
    | null;

  if (!tokenRes.ok || !tokenJson?.id_token) {
    throw new GoogleOAuthError(
      "GOOGLE_TOKEN_EXCHANGE_FAILED",
      "Unable to verify authorization code with Google.",
      401
    );
  }

  return verifyGoogleIdToken({
    idToken: tokenJson.id_token,
    expectedClientId: params.config.clientId,
    expectedNonce: params.expectedNonce,
    fetchFn: fetchImpl,
    jwksOverride: params.jwksOverride,
  });
}

export async function resolveOrCreateGoogleCustomerSession(
  identity: VerifiedGoogleIdentity
): Promise<{
  user: Omit<User, "passwordHash">;
  token: string;
  expiresIn: number;
  isNewCustomer: boolean;
}> {
  const now = new Date();
  const normalizedEmail = identity.email.toLowerCase().trim();

  const txResult = await prisma.$transaction(
    async (tx) => {
      // 1. Primary lookup by immutable Google sub
      let existingUser = await tx.user.findUnique({
        where: { googleSub: identity.sub },
      });

      if (!existingUser) {
        // 2. Secondary lookup by Google-verified email
        const byEmail = await tx.user.findUnique({
          where: { email: normalizedEmail },
        });
        if (byEmail) {
          if (byEmail.role !== "CUSTOMER") {
            throw new GoogleOAuthError(
              "NON_CUSTOMER_ACCOUNT",
              "Store administrators and staff must sign in through the Admin portal.",
              403
            );
          }
          if (byEmail.googleSub && byEmail.googleSub !== identity.sub) {
            throw new GoogleOAuthError(
              "GOOGLE_ACCOUNT_CONFLICT",
              "This email is already linked to a different Google account.",
              409
            );
          }
          existingUser = byEmail;
        }
      } else if (existingUser.role !== "CUSTOMER") {
        throw new GoogleOAuthError(
          "NON_CUSTOMER_ACCOUNT",
          "Store administrators and staff must sign in through the Admin portal.",
          403
        );
      }

      // Check if primary Google email changed on the same Google sub without conflicting
      let emailToPersist = existingUser?.email || normalizedEmail;
      if (existingUser && existingUser.email !== normalizedEmail) {
        const emailOwner = await tx.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true },
        });
        if (!emailOwner || emailOwner.id === existingUser.id) {
          emailToPersist = normalizedEmail;
        }
      }

      // 3. Resolve or create canonical Customer record without exposing guest orders
      let customerRecord = existingUser?.customerId
        ? await tx.customer.findUnique({ where: { id: existingUser.customerId } })
        : null;

      if (!customerRecord) {
        customerRecord = await tx.customer.findUnique({
          where: { googleSub: identity.sub },
        });
      }

      if (!customerRecord) {
        const byEmailCustomer = await tx.customer.findUnique({
          where: { email: normalizedEmail },
        });
        if (byEmailCustomer) {
          if (byEmailCustomer.googleSub && byEmailCustomer.googleSub !== identity.sub) {
            throw new GoogleOAuthError(
              "GOOGLE_ACCOUNT_CONFLICT",
              "This customer email is already linked to a different Google account.",
              409
            );
          }
          customerRecord = byEmailCustomer;
        }
      }

      if (customerRecord) {
        customerRecord = await tx.customer.update({
          where: { id: customerRecord.id },
          data: {
            googleSub: identity.sub,
            emailVerifiedAt: now,
            ...(identity.picture ? { avatar: identity.picture } : {}),
            ...(!customerRecord.name || customerRecord.name === "SHRIVI Member"
              ? { name: identity.name }
              : {}),
          },
        });
      } else {
        customerRecord = await tx.customer.create({
          data: {
            name: identity.name,
            email: normalizedEmail,
            phone: "",
            googleSub: identity.sub,
            emailVerifiedAt: now,
            avatar: identity.picture || null,
            totalOrders: 0,
            totalSpent: 0,
            status: "active",
          },
        });
      }

      // 4. Persist or update User linked strictly to Customer & role CUSTOMER
      let userRecord = existingUser;
      let isNewCustomer = false;

      if (userRecord) {
        userRecord = await tx.user.update({
          where: { id: userRecord.id },
          data: {
            googleSub: identity.sub,
            authProvider: "GOOGLE",
            email: emailToPersist,
            emailVerifiedAt: now,
            customerId: customerRecord.id,
            ...(identity.picture ? { avatar: identity.picture } : {}),
            ...(!userRecord.name ? { name: identity.name } : {}),
          },
        });
      } else {
        isNewCustomer = true;
        userRecord = await tx.user.create({
          data: {
            name: identity.name,
            email: normalizedEmail,
            role: "CUSTOMER",
            authProvider: "GOOGLE",
            googleSub: identity.sub,
            emailVerifiedAt: now,
            customerId: customerRecord.id,
            avatar: identity.picture || null,
            // Non-loginable random placeholder secret; password login is not permitted for OAuth users
            passwordHash: `google_oauth_${crypto.randomBytes(32).toString("hex")}`,
          },
        });
      }

      const sessionUser: User = {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        role: "customer",
        authProvider: "GOOGLE",
        customerId: customerRecord.id,
        phone: userRecord.phone || customerRecord.phone || undefined,
        avatar: userRecord.avatar || undefined,
        passwordHash: "",
        createdAt: userRecord.createdAt.toISOString(),
      };

      const { token, tokenId, expiresAt } = generateCustomerToken(
        sessionUser,
        CUSTOMER_SESSION_TTL_SECONDS
      );

      await tx.customerSession.create({
        data: {
          userId: userRecord.id,
          tokenId,
          expiresAt,
        },
      });

      const { passwordHash: _omitted, ...safeUser } = sessionUser;
      void _omitted;

      return {
        user: safeUser,
        token,
        expiresIn: CUSTOMER_SESSION_TTL_SECONDS,
        isNewCustomer,
      };
    },
    { maxWait: 10000, timeout: 20000 }
  );

  return txResult;
}
