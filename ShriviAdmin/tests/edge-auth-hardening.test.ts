import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import { verifyEdgeAdminToken } from "../src/middleware";

const TEST_SECRET = "test_only_shrivi_admin_jwt_secret_minimum_32_characters_long";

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

function baseAdminPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000);
  return {
    typ: "admin_access",
    sub: "usr_admin_test_1",
    jti: "jti_admin_test_1",
    role: "admin",
    iat: now,
    exp: now + 3600,
    ...overrides,
  };
}

describe("ShriviAdmin Edge Middleware JWT Hardening", () => {
  it("accepts a valid admin_access HS256 token for admin and staff roles", async () => {
    const adminToken = signTestJwt(baseAdminPayload({ role: "admin" }));
    const staffToken = signTestJwt(baseAdminPayload({ role: "staff" }));

    const adminRes = await verifyEdgeAdminToken(adminToken, TEST_SECRET);
    assert.equal(adminRes.valid, true);
    assert.equal(adminRes.payload?.role, "admin");
    assert.equal(adminRes.payload?.typ, "admin_access");

    const staffRes = await verifyEdgeAdminToken(staffToken, TEST_SECRET);
    assert.equal(staffRes.valid, true);
    assert.equal(staffRes.payload?.role, "staff");
  });

  it("fails closed when JWT_SECRET is missing in production", async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.JWT_SECRET;

      const token = signTestJwt(baseAdminPayload());
      const res = await verifyEdgeAdminToken(token);
      assert.equal(res.valid, false);
      assert.equal(res.payload, null);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("fails closed when JWT_SECRET is empty or whitespace in production", async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      const token = signTestJwt(baseAdminPayload());

      process.env.JWT_SECRET = "";
      assert.equal((await verifyEdgeAdminToken(token)).valid, false);

      process.env.JWT_SECRET = "   ";
      assert.equal((await verifyEdgeAdminToken(token)).valid, false);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("rejects tokens with an invalid HMAC signature", async () => {
    const forged = signTestJwt(baseAdminPayload(), "wrong_secret_value_that_is_over_32_characters");
    const res = await verifyEdgeAdminToken(forged, TEST_SECRET);
    assert.equal(res.valid, false);
    assert.equal(res.payload, null);
  });

  it("rejects incorrect token types and missing token type", async () => {
    const customerToken = signTestJwt(baseAdminPayload({ typ: "customer_access", role: "admin" }));
    const receiptToken = signTestJwt(baseAdminPayload({ typ: "order_receipt" }));
    const unknownTypeToken = signTestJwt(baseAdminPayload({ typ: "custom_token" }));
    const missingTypePayload = baseAdminPayload();
    delete missingTypePayload.typ;
    const missingTypeToken = signTestJwt(missingTypePayload);

    for (const token of [customerToken, receiptToken, unknownTypeToken, missingTypeToken]) {
      const res = await verifyEdgeAdminToken(token, TEST_SECRET);
      assert.equal(res.valid, false);
      assert.equal(res.payload, null);
    }
  });

  it("rejects incorrect or missing JWT header algorithms", async () => {
    const noneAlg = signTestJwt(baseAdminPayload(), TEST_SECRET, { alg: "none", typ: "JWT" });
    const rs256Alg = signTestJwt(baseAdminPayload(), TEST_SECRET, { alg: "RS256", typ: "JWT" });
    const hs512Alg = signTestJwt(baseAdminPayload(), TEST_SECRET, { alg: "HS512", typ: "JWT" });
    const missingAlg = signTestJwt(baseAdminPayload(), TEST_SECRET, { typ: "JWT" });

    for (const token of [noneAlg, rs256Alg, hs512Alg, missingAlg]) {
      const res = await verifyEdgeAdminToken(token, TEST_SECRET);
      assert.equal(res.valid, false);
      assert.equal(res.payload, null);
    }
  });

  it("rejects expired tokens and customer roles", async () => {
    const now = Math.floor(Date.now() / 1000);
    const expired = signTestJwt(baseAdminPayload({ exp: now - 10 }));
    const customerRole = signTestJwt(baseAdminPayload({ role: "customer" }));

    assert.equal((await verifyEdgeAdminToken(expired, TEST_SECRET)).valid, false);
    assert.equal((await verifyEdgeAdminToken(customerRole, TEST_SECRET)).valid, false);
  });
});
