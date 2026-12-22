import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  generateAdminToken,
  generateCustomerToken,
  generateOrderReceiptToken,
  revokeToken,
  verifyAdminToken,
  verifyOrderReceiptToken,
  verifyToken,
} from "../src/server/auth/tokens";
import type { User } from "../src/server/types/api";

const TEST_SECRET = "test_only_shrivi925_jwt_secret_minimum_32_characters_long";

function b64url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signTestJwt(
  payload: Record<string, unknown>,
  secret: string = TEST_SECRET,
  header: Record<string, unknown> = { alg: "HS256", typ: "JWT" }
): string {
  const encodedHeader = b64url(JSON.stringify(header));
  const encodedPayload = b64url(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(signingInput)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${signingInput}.${sig}`;
}

function withEnv(
  env: { NODE_ENV?: string; JWT_SECRET?: string },
  fn: () => void
): void {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevSecret = process.env.JWT_SECRET;
  try {
    if (env.NODE_ENV === undefined) delete (process.env as Record<string, string | undefined>).NODE_ENV;
    else (process.env as Record<string, string | undefined>).NODE_ENV = env.NODE_ENV;
    if (env.JWT_SECRET === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = env.JWT_SECRET;
    fn();
  } finally {
    if (prevNodeEnv === undefined) delete (process.env as Record<string, string | undefined>).NODE_ENV;
    else (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    if (prevSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevSecret;
  }
}

const sampleCustomer: User = {
  id: "usr_cust_1",
  name: "Test Customer",
  email: "customer@example.test",
  role: "customer",
  passwordHash: "",
  createdAt: new Date().toISOString(),
};

const sampleAdmin: User = {
  id: "usr_admin_1",
  name: "Test Admin",
  email: "admin@example.test",
  role: "admin",
  passwordHash: "",
  createdAt: new Date().toISOString(),
};

describe("Shrivi925 JWT Token Verification Hardening", () => {
  it("validates genuine customer and admin tokens and enforces strict isolation", () => {
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      const { token: customerToken } = generateCustomerToken(sampleCustomer);
      const { token: adminToken } = generateAdminToken(sampleAdmin);

      assert.equal(verifyToken(customerToken)?.sub, sampleCustomer.id);
      assert.equal(verifyAdminToken(customerToken), null);

      assert.equal(verifyAdminToken(adminToken)?.sub, sampleAdmin.id);
      assert.equal(verifyToken(adminToken), null);
    });
  });

  it("fails closed in production when JWT_SECRET is missing or empty", () => {
    let customerToken = "";
    let adminToken = "";
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      customerToken = generateCustomerToken(sampleCustomer).token;
      adminToken = generateAdminToken(sampleAdmin).token;
    });

    withEnv({ NODE_ENV: "production", JWT_SECRET: undefined }, () => {
      assert.equal(verifyToken(customerToken), null);
      assert.equal(verifyAdminToken(adminToken), null);
    });

    withEnv({ NODE_ENV: "production", JWT_SECRET: "   " }, () => {
      assert.equal(verifyToken(customerToken), null);
      assert.equal(verifyAdminToken(adminToken), null);
    });
  });

  it("rejects invalid HMAC signatures", () => {
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      const now = Math.floor(Date.now() / 1000);
      const badCustomer = signTestJwt(
        { typ: "customer_access", sub: "u1", email: "a@b.test", name: "A", role: "customer", jti: "j1", iat: now, exp: now + 3600 },
        "wrong_secret_over_32_characters_long_abc"
      );
      const badAdmin = signTestJwt(
        { typ: "admin_access", sub: "u2", email: "a@b.test", name: "A", role: "admin", jti: "j2", iat: now, exp: now + 3600 },
        "wrong_secret_over_32_characters_long_abc"
      );

      assert.equal(verifyToken(badCustomer), null);
      assert.equal(verifyAdminToken(badAdmin), null);
    });
  });

  it("rejects missing and incorrect token types on both verifiers", () => {
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      const now = Math.floor(Date.now() / 1000);
      const customerNoType = signTestJwt({
        sub: "u1",
        email: "c@b.test",
        name: "C",
        role: "customer",
        jti: "j1",
        iat: now,
        exp: now + 3600,
      });
      const customerWrongType = signTestJwt({
        typ: "other_token",
        sub: "u1",
        email: "c@b.test",
        name: "C",
        role: "customer",
        jti: "j2",
        iat: now,
        exp: now + 3600,
      });
      const adminNoType = signTestJwt({
        sub: "u2",
        email: "a@b.test",
        name: "A",
        role: "admin",
        jti: "j3",
        iat: now,
        exp: now + 3600,
      });
      const receiptToken = generateOrderReceiptToken("ORD-123", "c@b.test");

      assert.equal(verifyToken(customerNoType), null);
      assert.equal(verifyToken(customerWrongType), null);
      assert.equal(verifyToken(receiptToken), null);
      assert.equal(verifyAdminToken(adminNoType), null);
      assert.equal(verifyAdminToken(receiptToken), null);
      assert.deepEqual(verifyOrderReceiptToken(receiptToken, "ORD-123"), { email: "c@b.test" });
    });
  });

  it("rejects non-HS256 and missing header algorithms before signature verification", () => {
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      const now = Math.floor(Date.now() / 1000);
      const custPayload = {
        typ: "customer_access",
        sub: "u1",
        email: "c@b.test",
        name: "C",
        role: "customer",
        jti: "j1",
        iat: now,
        exp: now + 3600,
      };
      const adminPayload = {
        typ: "admin_access",
        sub: "u2",
        email: "a@b.test",
        name: "A",
        role: "admin",
        jti: "j2",
        iat: now,
        exp: now + 3600,
      };
      const receiptPayload = {
        typ: "order_receipt",
        orderId: "ORD-123",
        email: "c@b.test",
        iat: now,
        exp: now + 3600,
      };

      for (const badHeader of [
        { alg: "none", typ: "JWT" },
        { alg: "RS256", typ: "JWT" },
        { alg: "HS512", typ: "JWT" },
        { typ: "JWT" },
      ]) {
        assert.equal(verifyToken(signTestJwt(custPayload, TEST_SECRET, badHeader)), null);
        assert.equal(verifyAdminToken(signTestJwt(adminPayload, TEST_SECRET, badHeader)), null);
        assert.equal(
          verifyOrderReceiptToken(signTestJwt(receiptPayload, TEST_SECRET, badHeader), "ORD-123"),
          null
        );
      }
    });
  });

  it("rejects expired tokens and preserves customer token revocation", () => {
    withEnv({ NODE_ENV: "test", JWT_SECRET: TEST_SECRET }, () => {
      const { token: expiredCustomer } = generateCustomerToken(sampleCustomer, -10);
      const { token: expiredAdmin } = generateAdminToken(sampleAdmin, -10);

      assert.equal(verifyToken(expiredCustomer), null);
      assert.equal(verifyAdminToken(expiredAdmin), null);

      const { token: liveCustomer } = generateCustomerToken(sampleCustomer, 3600);
      assert.ok(verifyToken(liveCustomer));
      assert.equal(revokeToken(liveCustomer), true);
      assert.equal(verifyToken(liveCustomer), null);
    });
  });
});
