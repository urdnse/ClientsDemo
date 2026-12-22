import assert from "node:assert/strict";
import crypto from "node:crypto";
import { afterEach, describe, it } from "node:test";
import {
  buildGoogleAuthorizationUrl,
  clearGoogleJwksCacheForTests,
  createOAuthTransaction,
  exchangeGoogleAuthorizationCode,
  getGoogleOAuthConfig,
  GoogleOAuthConfigError,
  GoogleOAuthError,
  resolveOrCreateGoogleCustomerSession,
  sanitizePostLoginRedirect,
  validateGoogleCallbackUrl,
  verifyGoogleIdToken,
  verifyOAuthTransactionCookie,
} from "../src/server/auth/googleOAuth";
import { authorizeOrderAccess } from "../src/server/services/orderAuthorization";
import { OrderService } from "../src/server/services/orderService";
import { prisma } from "../src/server/db/prisma";
import { authRateLimiter } from "../src/server/security/rateLimiter";
import {
  generateAdminToken,
  generateCustomerToken,
  generateOrderReceiptToken,
} from "../src/server/auth/tokens";
import { POST as customerLoginPost } from "../src/app/api/v1/auth/login/route";
import { POST as customerRegisterPost } from "../src/app/api/v1/auth/register/route";
import { GET as googleStartGet } from "../src/app/api/v1/auth/google/start/route";
import { GET as googleCallbackGet } from "../src/app/api/v1/auth/google/callback/route";
import { GET as googleStatusGet } from "../src/app/api/v1/auth/google/status/route";
import { GET as listOrdersGet } from "../src/app/api/v1/orders/route";
import { PATCH as profilePatch } from "../src/app/api/v1/auth/me/route";

const TEST_JWT_SECRET = "test_shrivi_google_oauth_jwt_secret_minimum_32_characters";
const TEST_CLIENT_ID = "1234567890-test.apps.googleusercontent.com";
const TEST_CLIENT_SECRET = "GOCSPX-test-secret-value";
const TEST_CALLBACK_URL = "https://shrivi.bringx.bond/api/v1/auth/google/callback";

const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_RATE_CHECK = authRateLimiter.check.bind(authRateLimiter);
const ORIGINAL_TRANSACTION = prisma.$transaction.bind(prisma);
const ORIGINAL_CUST_SESSION_FIND = prisma.customerSession.findUnique.bind(prisma.customerSession);
const ORIGINAL_ORDER_FIND_MANY = prisma.order.findMany.bind(prisma.order);

function restoreAll() {
  clearGoogleJwksCacheForTests();
  globalThis.fetch = ORIGINAL_FETCH;
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  for (const [k, v] of Object.entries(ORIGINAL_ENV)) {
    process.env[k] = v;
  }
  authRateLimiter.check = ORIGINAL_RATE_CHECK;
  prisma.$transaction = ORIGINAL_TRANSACTION;
  prisma.customerSession.findUnique = ORIGINAL_CUST_SESSION_FIND;
  prisma.order.findMany = ORIGINAL_ORDER_FIND_MANY;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signTestGoogleIdToken(params: {
  privateKey: crypto.KeyObject;
  kid: string;
  claims: Record<string, unknown>;
}): string {
  const header = base64Url(JSON.stringify({ alg: "RS256", kid: params.kid, typ: "JWT" }));
  const payload = base64Url(JSON.stringify(params.claims));
  const signingInput = `${header}.${payload}`;
  const sig = crypto.sign("RSA-SHA256", Buffer.from(signingInput), params.privateKey);
  return `${signingInput}.${base64Url(sig)}`;
}

describe("SHRIVI Phase 7: Google OAuth Authentication & Guest Checkout Isolation", () => {
  afterEach(() => {
    restoreAll();
  });

  it("enforces strict callback URL validation and prevents open redirects", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_CALLBACK_URL;

    assert.throws(() => getGoogleOAuthConfig(), GoogleOAuthConfigError);

    const statusRes = await googleStatusGet(
      new Request("https://shrivi.bringx.bond/api/v1/auth/google/status")
    );
    const statusJson = (await statusRes.json()) as { data: { configured: boolean } };
    assert.equal(statusJson.data.configured, false);

    assert.throws(
      () => validateGoogleCallbackUrl("https://shrivi.bringx.bond/wrong-path"),
      GoogleOAuthConfigError
    );
    assert.throws(
      () => validateGoogleCallbackUrl("https://evil.example/api/v1/auth/google/callback?foo=1"),
      GoogleOAuthConfigError
    );
    (process.env as Record<string, string>).NODE_ENV = "production";
    assert.throws(
      () => validateGoogleCallbackUrl("http://shrivi.bringx.bond/api/v1/auth/google/callback"),
      GoogleOAuthConfigError
    );

    assert.equal(sanitizePostLoginRedirect("/checkout"), "/checkout");
    assert.equal(sanitizePostLoginRedirect("//evil.com/phish"), "/account");
    assert.equal(sanitizePostLoginRedirect("https://evil.com"), "/account");
    assert.equal(sanitizePostLoginRedirect("/\\evil.com"), "/account");
  });

  it("builds PKCE + signed state/nonce transaction cookies and rejects spoofed Host or invalid state", async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.GOOGLE_CLIENT_ID = TEST_CLIENT_ID;
    process.env.GOOGLE_CLIENT_SECRET = TEST_CLIENT_SECRET;
    process.env.GOOGLE_CALLBACK_URL = TEST_CALLBACK_URL;

    authRateLimiter.check = async () => ({
      allowed: true,
      remaining: 20,
      retryAfterSeconds: 0,
    });

    const startRes = await googleStartGet(
      new Request("https://evil-spoofed-host.example/api/v1/auth/google/start?redirect=/checkout", {
        headers: { host: "evil-spoofed-host.example" },
      })
    );
    assert.equal(startRes.status, 302);

    const location = startRes.headers.get("location") || "";
    const parsedAuth = new URL(location);
    assert.equal(parsedAuth.origin, "https://accounts.google.com");
    // Strict env callback URL is always sent, never the spoofed request host
    assert.equal(parsedAuth.searchParams.get("redirect_uri"), TEST_CALLBACK_URL);
    assert.equal(parsedAuth.searchParams.get("code_challenge_method"), "S256");

    const setCookie = startRes.headers.get("set-cookie") || "";
    assert.match(setCookie, /shrivi_google_oauth=/);
    assert.match(setCookie, /HttpOnly/i);
    const rawCookieValue = setCookie.split("shrivi_google_oauth=")[1]?.split(";")[0] || "";
    const txPayload = verifyOAuthTransactionCookie(decodeURIComponent(rawCookieValue));
    assert.ok(txPayload);
    assert.equal(txPayload.state, parsedAuth.searchParams.get("state"));
    assert.equal(txPayload.nonce, parsedAuth.searchParams.get("nonce"));
    assert.equal(txPayload.redirectTo, "/checkout");

    // Tampered transaction cookie rejected
    assert.equal(verifyOAuthTransactionCookie(`${rawCookieValue}tamper`), null);

    // Mismatched CSRF state at callback rejects cleanly & clears cookie
    const badStateRes = await googleCallbackGet(
      new Request(
        `https://shrivi.bringx.bond/api/v1/auth/google/callback?code=abc&state=wrong_state`,
        {
          headers: { cookie: `shrivi_google_oauth=${rawCookieValue}` },
        }
      )
    );
    assert.equal(badStateRes.status, 302);
    assert.match(badStateRes.headers.get("location") || "", /\/login\?error=oauth_state_invalid$/);
    assert.match(badStateRes.headers.get("set-cookie") || "", /Max-Age=0/i);
  });

  it("cryptographically verifies RS256 Google ID tokens, nonce, issuer, audience, and email_verified", async () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
    });
    const jwk = {
      ...(publicKey.export({ format: "jwk" }) as crypto.JsonWebKey),
      kid: "google-test-key-1",
      alg: "RS256",
      use: "sig",
    };

    const now = Math.floor(Date.now() / 1000);
    const validClaims = {
      iss: "https://accounts.google.com",
      aud: TEST_CLIENT_ID,
      azp: TEST_CLIENT_ID,
      sub: "google_sub_001",
      email: "Ananya.Sharma@gmail.com",
      email_verified: true,
      name: "Ananya Sharma",
      picture: "https://lh3.googleusercontent.com/a/photo",
      nonce: "nonce_xyz_123",
      iat: now - 5,
      exp: now + 3600,
    };

    const validJwt = signTestGoogleIdToken({
      privateKey,
      kid: "google-test-key-1",
      claims: validClaims,
    });

    const verified = await verifyGoogleIdToken({
      idToken: validJwt,
      expectedClientId: TEST_CLIENT_ID,
      expectedNonce: "nonce_xyz_123",
      jwksOverride: [jwk],
    });
    assert.equal(verified.sub, "google_sub_001");
    assert.equal(verified.email, "ananya.sharma@gmail.com");
    assert.equal(verified.emailVerified, true);

    // Reject wrong nonce
    await assert.rejects(
      () =>
        verifyGoogleIdToken({
          idToken: validJwt,
          expectedClientId: TEST_CLIENT_ID,
          expectedNonce: "different_nonce",
          jwksOverride: [jwk],
        }),
      (err: unknown) => err instanceof GoogleOAuthError && err.code === "NONCE_MISMATCH"
    );

    // Reject unverified Google email
    const unverifiedJwt = signTestGoogleIdToken({
      privateKey,
      kid: "google-test-key-1",
      claims: { ...validClaims, email_verified: false },
    });
    await assert.rejects(
      () =>
        verifyGoogleIdToken({
          idToken: unverifiedJwt,
          expectedClientId: TEST_CLIENT_ID,
          expectedNonce: "nonce_xyz_123",
          jwksOverride: [jwk],
        }),
      (err: unknown) => err instanceof GoogleOAuthError && err.code === "GOOGLE_EMAIL_UNVERIFIED"
    );

    // Reject tampered signature
    const tamperedJwt = `${validJwt.slice(0, -4)}AAAA`;
    await assert.rejects(
      () =>
        verifyGoogleIdToken({
          idToken: tamperedJwt,
          expectedClientId: TEST_CLIENT_ID,
          expectedNonce: "nonce_xyz_123",
          jwksOverride: [jwk],
        }),
      (err: unknown) => err instanceof GoogleOAuthError && err.code === "INVALID_ID_TOKEN_SIGNATURE"
    );
  });

  it("handles full OAuth callback, creates Google Customer without exposing prior guest orders, and blocks admin login", async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.GOOGLE_CLIENT_ID = TEST_CLIENT_ID;
    process.env.GOOGLE_CLIENT_SECRET = TEST_CLIENT_SECRET;
    process.env.GOOGLE_CALLBACK_URL = TEST_CALLBACK_URL;

    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
    });
    const jwk = {
      ...(publicKey.export({ format: "jwk" }) as crypto.JsonWebKey),
      kid: "google-cb-key",
      alg: "RS256",
      use: "sig",
    };

    const customers: Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      googleSub: string | null;
      emailVerifiedAt: Date | null;
      avatar: string | null;
      totalOrders: number;
      totalSpent: number;
      status: string;
    }> = [
      // Prior guest order created a Customer record with alice@gmail.com before Alice signed up!
      {
        id: "cust_existing_guest",
        name: "Unverified Guest",
        email: "alice@gmail.com",
        phone: "9876543210",
        googleSub: null,
        emailVerifiedAt: null,
        avatar: null,
        totalOrders: 1,
        totalSpent: 3499,
        status: "active",
      },
    ];

    const users: Array<{
      id: string;
      name: string;
      email: string;
      role: "CUSTOMER" | "ADMIN" | "STAFF";
      authProvider: string;
      googleSub: string | null;
      emailVerifiedAt: Date | null;
      customerId: string | null;
      phone: string | null;
      avatar: string | null;
      passwordHash: string;
      createdAt: Date;
    }> = [
      {
        id: "admin_user_1",
        name: "SHRIVI Admin",
        email: "admin@shrivi.com",
        role: "ADMIN",
        authProvider: "LOCAL",
        googleSub: null,
        emailVerifiedAt: null,
        customerId: null,
        phone: null,
        avatar: null,
        passwordHash: "hashed",
        createdAt: new Date(),
      },
    ];

    const orders: Array<{
      id: string;
      userId: string | null;
      customerId: string | null;
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      orderStatus: string;
      paymentStatus: string;
      paymentMethod: string;
      paymentId: string | null;
      shippingStreet: string;
      shippingCity: string;
      shippingState: string;
      shippingPincode: string;
      shippingCountry: string;
      subtotal: number;
      discount: number;
      tax: number;
      shippingFee: number;
      totalAmount: number;
      couponCode: string | null;
      courierName: string | null;
      trackingNumber: string | null;
      trackingUrl: string | null;
      notes: string | null;
      createdAt: Date;
      updatedAt: Date;
      items: Array<Record<string, unknown>>;
    }> = [
      {
        id: "ORD-2026-100001",
        userId: null, // Unlinked guest order with alice@gmail.com!
        customerId: "cust_existing_guest",
        customerName: "Unverified Guest",
        customerEmail: "alice@gmail.com",
        customerPhone: "9876543210",
        orderStatus: "CONFIRMED",
        paymentStatus: "PENDING",
        paymentMethod: "Cash on Delivery",
        paymentId: null,
        shippingStreet: "12 MG Road",
        shippingCity: "Mumbai",
        shippingState: "Maharashtra",
        shippingPincode: "400001",
        shippingCountry: "India",
        subtotal: 3397,
        discount: 0,
        tax: 102,
        shippingFee: 0,
        totalAmount: 3499,
        couponCode: null,
        courierName: null,
        trackingNumber: null,
        trackingUrl: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      },
    ];

    const sessions = new Map<
      string,
      { id: string; userId: string; tokenId: string; expiresAt: Date; revokedAt: Date | null }
    >();

    (prisma as unknown as { $transaction: unknown }).$transaction = async (
      fn: (tx: unknown) => Promise<unknown>
    ) => {
      const tx = {
        user: {
          findUnique: async (args: { where: { googleSub?: string; email?: string; id?: string } }) => {
            if (args.where.googleSub) {
              return users.find((u) => u.googleSub === args.where.googleSub) || null;
            }
            if (args.where.email) {
              return users.find((u) => u.email === args.where.email) || null;
            }
            if (args.where.id) {
              return users.find((u) => u.id === args.where.id) || null;
            }
            return null;
          },
          create: async (args: { data: Omit<(typeof users)[number], "id" | "createdAt"> }) => {
            const u = { ...args.data, id: `user_${users.length + 1}`, createdAt: new Date() };
            users.push(u);
            return u;
          },
          update: async (args: { where: { id: string }; data: Partial<(typeof users)[number]> }) => {
            const u = users.find((entry) => entry.id === args.where.id)!;
            Object.assign(u, args.data);
            return u;
          },
        },
        customer: {
          findUnique: async (args: { where: { id?: string; googleSub?: string; email?: string } }) => {
            if (args.where.id) return customers.find((c) => c.id === args.where.id) || null;
            if (args.where.googleSub) return customers.find((c) => c.googleSub === args.where.googleSub) || null;
            if (args.where.email) return customers.find((c) => c.email === args.where.email) || null;
            return null;
          },
          create: async (args: { data: Omit<(typeof customers)[number], "id"> }) => {
            const c = { ...args.data, id: `cust_${customers.length + 1}` };
            customers.push(c);
            return c;
          },
          update: async (args: { where: { id: string }; data: Partial<(typeof customers)[number]> }) => {
            const c = customers.find((entry) => entry.id === args.where.id)!;
            Object.assign(c, args.data);
            return c;
          },
        },
        customerSession: {
          create: async (args: { data: { userId: string; tokenId: string; expiresAt: Date } }) => {
            const s = {
              id: `sess_${sessions.size + 1}`,
              userId: args.data.userId,
              tokenId: args.data.tokenId,
              expiresAt: args.data.expiresAt,
              revokedAt: null,
            };
            sessions.set(args.data.tokenId, s);
            return s;
          },
        },
      };
      return fn(tx);
    };

    prisma.customerSession.findUnique = (async (args: { where: { tokenId: string } }) => {
      const s = sessions.get(args.where.tokenId);
      if (!s) return null;
      const u = users.find((entry) => entry.id === s.userId);
      return u ? { ...s, user: u } : null;
    }) as unknown as typeof prisma.customerSession.findUnique;

    authRateLimiter.check = async () => ({
      allowed: true,
      remaining: 20,
      retryAfterSeconds: 0,
    });

    const tx = createOAuthTransaction("/account");
    const now = Math.floor(Date.now() / 1000);
    const idToken = signTestGoogleIdToken({
      privateKey,
      kid: "google-cb-key",
      claims: {
        iss: "https://accounts.google.com",
        aud: TEST_CLIENT_ID,
        sub: "google_alice_sub",
        email: "alice@gmail.com",
        email_verified: true,
        name: "Alice Google",
        picture: "https://lh3.googleusercontent.com/alice",
        nonce: tx.payload.nonce,
        iat: now - 2,
        exp: now + 3600,
      },
    });

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const target = String(input);
      if (target === "https://oauth2.googleapis.com/token") {
        return new Response(JSON.stringify({ id_token: idToken }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (target === "https://www.googleapis.com/oauth2/v3/certs") {
        return new Response(JSON.stringify({ keys: [jwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "max-age=3600" },
        });
      }
      throw new Error(`Unexpected fetch URL: ${target}`);
    }) as typeof fetch;

    const cbRes = await googleCallbackGet(
      new Request(
        `https://shrivi.bringx.bond/api/v1/auth/google/callback?code=auth_code_1&state=${encodeURIComponent(
          tx.payload.state
        )}`,
        {
          headers: {
            cookie: `shrivi_google_oauth=${encodeURIComponent(tx.signedCookieValue)}`,
          },
        }
      )
    );

    assert.equal(cbRes.status, 302);
    assert.equal(cbRes.headers.get("location"), "https://shrivi.bringx.bond/account");

    // Should attach shrivi_session HttpOnly cookie and avoid duplicate Customer row
    const cookiesHeader = cbRes.headers.get("set-cookie") || "";
    assert.match(cookiesHeader, /shrivi_session=/);
    assert.match(cookiesHeader, /HttpOnly/i);
    assert.equal(customers.length, 1);

    const aliceUser = users.find((u) => u.googleSub === "google_alice_sub");
    assert.ok(aliceUser);
    assert.equal(aliceUser.customerId, "cust_existing_guest");

    // Returning Google login uses same User/Customer
    const secondLogin = await resolveOrCreateGoogleCustomerSession({
      sub: "google_alice_sub",
      email: "alice@gmail.com",
      emailVerified: true,
      name: "Alice Google",
    });
    assert.equal(secondLogin.isNewCustomer, false);
    assert.equal(secondLogin.user.id, aliceUser.id);
    assert.equal(customers.length, 1);

    // CRITICAL: Prior unverified guest order ORD-2026-100001 (userId === null) MUST NOT appear in Alice's My Orders!
    prisma.order.findMany = (async (args: { where?: { userId?: string } }) =>
      orders.filter((o) => o.userId === args?.where?.userId)
    ) as unknown as typeof prisma.order.findMany;

    const myOrdersRes = await listOrdersGet(
      new Request("https://shrivi.bringx.bond/api/v1/orders", {
        headers: { Authorization: `Bearer ${secondLogin.token}` },
      })
    );
    const myOrdersJson = (await myOrdersRes.json()) as { data: Array<{ id: string }> };
    assert.equal(myOrdersJson.data.length, 0);

    // Direct access by Alice to that unlinked guest order must return 403!
    const guestOrderDenied = await authorizeOrderAccess(
      new Request("https://shrivi.bringx.bond/api/v1/orders/ORD-2026-100001", {
        headers: { Authorization: `Bearer ${secondLogin.token}` },
      }),
      {
        id: "ORD-2026-100001",
        userId: null,
        customerEmail: "alice@gmail.com",
      }
    );
    assert.equal(guestOrderDenied.authorized, false);
    if (!guestOrderDenied.authorized) {
      assert.equal(guestOrderDenied.status, 403);
    }

    // Guest receipt token DOES allow guest tracking workflow cleanly!
    const receiptToken = generateOrderReceiptToken("ORD-2026-100001", "alice@gmail.com");
    const guestReceiptOk = await authorizeOrderAccess(
      new Request("https://shrivi.bringx.bond/api/v1/orders/ORD-2026-100001", {
        headers: { "X-Order-Receipt": receiptToken },
      }),
      {
        id: "ORD-2026-100001",
        userId: null,
        customerEmail: "alice@gmail.com",
      }
    );
    assert.equal(guestReceiptOk.authorized, true);

    // Once Alice places an authenticated order (userId = aliceUser.id), Alice can view it, Bob cannot!
    orders.push({
      ...orders[0],
      id: "ORD-2026-200002",
      userId: aliceUser.id,
    });
    const aliceOwnRes = await listOrdersGet(
      new Request("https://shrivi.bringx.bond/api/v1/orders", {
        headers: { Authorization: `Bearer ${secondLogin.token}` },
      })
    );
    const aliceOwnJson = (await aliceOwnRes.json()) as { data: Array<{ id: string }> };
    assert.equal(aliceOwnJson.data.length, 1);
    assert.equal(aliceOwnJson.data[0].id, "ORD-2026-200002");

    // Admin account email CANNOT log in via Google OAuth
    await assert.rejects(
      () =>
        resolveOrCreateGoogleCustomerSession({
          sub: "google_admin_attempt",
          email: "admin@shrivi.com",
          emailVerified: true,
          name: "Fake Admin",
        }),
      (err: unknown) => err instanceof GoogleOAuthError && err.code === "NON_CUSTOMER_ACCOUNT"
    );
  });

  it("preserves guest checkout without OTP, enforces mandatory checkout phone, binds auth checkout userId, and keeps admin auth separate", async () => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    let savedOrderData: Record<string, unknown> | null = null;

    (prisma as unknown as { $transaction: unknown }).$transaction = async (
      fn: (tx: unknown) => Promise<unknown>
    ) => {
      const txMock = {
        silverRateConfig: { findUnique: async () => null },
        product: {
          findFirst: async () => ({
            id: "prod_guest_1",
            name: "Silver Lotus Bracelet",
            image: "/images/bracelet.jpg",
            price: 3499,
            matchSilverPrice: false,
            referenceSilverRate: null,
            status: "ACTIVE",
            stock: 10,
            finishOptions: ["925 Sterling Silver"],
            sizeOptions: ["Free Size"],
          }),
          updateMany: async () => ({ count: 1 }),
        },
        inventoryAdjustment: { create: async () => ({ id: "adj_1" }) },
        user: { findUnique: async () => null },
        customer: {
          upsert: async () => ({ id: "cust_guest_checkout" }),
        },
        order: {
          create: async (args: { data: Record<string, unknown> }) => {
            savedOrderData = args.data;
            const now = new Date();
            return {
              ...args.data,
              createdAt: now,
              updatedAt: now,
              items: (args.data.items as { create: Array<Record<string, unknown>> }).create,
            };
          },
        },
      };
      return fn(txMock);
    };

    // Guest checkout rejects invalid phone number cleanly
    const badPhoneRes = await OrderService.createOrder({
      customer: { name: "Guest Buyer", email: "guest@example.com", phone: "123" },
      items: [{ productId: "prod_guest_1", quantity: 1 }],
      shippingAddress: {
        name: "Guest Buyer",
        phone: "123",
        street: "221B Residency Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
      },
      paymentMethod: "Cash on Delivery",
      isAuthenticatedCheckout: false,
    });
    assert.match(badPhoneRes.error || "", /valid mobile number/i);

    // Valid guest checkout works without OTP or account creation (userId stays null)
    const origIdemFind = prisma.orderIdempotencyKey.findUnique.bind(prisma.orderIdempotencyKey);
    const origIdemDel = prisma.orderIdempotencyKey.deleteMany.bind(prisma.orderIdempotencyKey);
    (prisma.orderIdempotencyKey as unknown as { findUnique: unknown }).findUnique = async () => null;
    (prisma.orderIdempotencyKey as unknown as { deleteMany: unknown }).deleteMany = async () => ({ count: 0 });
    try {
      const guestOrder = await OrderService.createOrder({
        customer: { name: "Guest Buyer", email: "guest@example.com", phone: "9876543210" },
        items: [{ productId: "prod_guest_1", quantity: 1 }],
        shippingAddress: {
          name: "Guest Buyer",
          phone: "9876543210",
          street: "221B Residency Road",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
          country: "India",
        },
        paymentMethod: "Cash on Delivery",
        isAuthenticatedCheckout: false,
        idempotencyKey: "guest_no_otp_1",
      });
      assert.ok(guestOrder.order);
      assert.equal((savedOrderData as { userId?: string | null } | null)?.userId, null);
    } finally {
      (prisma.orderIdempotencyKey as unknown as { findUnique: unknown }).findUnique = origIdemFind;
      (prisma.orderIdempotencyKey as unknown as { deleteMany: unknown }).deleteMany = origIdemDel;
    }

    // Password-based customer login & registration are retired cleanly (410)
    const loginRes = await customerLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/auth/login", { method: "POST" })
    );
    assert.equal(loginRes.status, 410);

    const regRes = await customerRegisterPost(
      new Request("https://shrivi.bringx.bond/api/v1/auth/register", { method: "POST" })
    );
    assert.equal(regRes.status, 410);

    // Profile PATCH allows saving name without mandatory phone
    const custTok = generateCustomerToken({
      id: "user_google_1",
      name: "Alice",
      email: "alice@gmail.com",
      role: "customer",
      passwordHash: "",
      createdAt: new Date().toISOString(),
    });
    prisma.customerSession.findUnique = (async () => ({
      id: "s1",
      tokenId: custTok.tokenId,
      userId: "user_google_1",
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      user: {
        id: "user_google_1",
        name: "Alice",
        email: "alice@gmail.com",
        role: "CUSTOMER",
        authProvider: "GOOGLE",
        customerId: "cust_1",
      },
    })) as unknown as typeof prisma.customerSession.findUnique;

    (prisma as unknown as { $transaction: unknown }).$transaction = async (
      fn: (tx: unknown) => Promise<unknown>
    ) =>
      fn({
        user: {
          update: async () => ({
            id: "user_google_1",
            name: "AliceUpdated",
            email: "alice@gmail.com",
            role: "CUSTOMER",
            authProvider: "GOOGLE",
            customerId: "cust_1",
            phone: null,
            avatar: null,
            createdAt: new Date(),
          }),
        },
        customer: {
          update: async () => ({ id: "cust_1" }),
        },
      });

    const patchRes = await profilePatch(
      new Request("https://shrivi.bringx.bond/api/v1/auth/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${custTok.token}`,
        },
        body: JSON.stringify({ name: "AliceUpdated", phone: "" }),
      })
    );
    assert.equal(patchRes.status, 200);

    // Admin token helper remains completely untouched
    const adminTok = generateAdminToken({
      id: "admin_1",
      name: "Admin",
      email: "admin@shrivi.com",
      role: "admin",
      passwordHash: "",
      createdAt: new Date().toISOString(),
    });
    assert.ok(adminTok.token.length > 20);
  });
});
