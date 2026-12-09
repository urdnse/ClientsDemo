import assert from "node:assert/strict";
import crypto from "node:crypto";
import Module from "node:module";
import { afterEach, describe, it } from "node:test";
import {
  buildBffClientIpSignaturePayload,
  createSignedBffClientIpHeaders,
  extractVercelVerifiedClientIp,
  parsePositiveRetryAfterSeconds,
} from "../src/lib/client-ip";
import { POST as adminLoginPost } from "../src/app/api/admin/auth/login/route";

const TEST_SECRET = "test_shrivi_bff_shared_secret_minimum_32_characters_long";
const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_FETCH = globalThis.fetch;

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) {
      delete process.env[key];
    }
  }
  for (const [key, val] of Object.entries(ORIGINAL_ENV)) {
    process.env[key] = val;
  }
}

afterEach(() => {
  restoreEnv();
  globalThis.fetch = ORIGINAL_FETCH;
});

describe("ShriviAdmin client IP extraction & signing", () => {
  it("extracts x-vercel-forwarded-for only when running on Vercel", () => {
    process.env.VERCEL = "1";
    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: {
        "x-vercel-forwarded-for": "198.51.100.42",
        "x-forwarded-for": "203.0.113.99, 10.0.0.1",
      },
    });
    assert.equal(extractVercelVerifiedClientIp(req), "198.51.100.42");
  });

  it("ignores spoofed x-forwarded-for when verified Vercel header is present", () => {
    process.env.VERCEL = "1";
    process.env.JWT_SECRET = TEST_SECRET;
    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: {
        "x-vercel-forwarded-for": "198.51.100.77",
        "x-forwarded-for": "1.2.3.4",
      },
    });

    const headers = createSignedBffClientIpHeaders({
      request: req,
      method: "POST",
      path: "/api/v1/admin/auth/login",
      nowMs: 1_796_000_000_000,
    });

    assert.equal(headers["X-Shrivi-Client-Ip"], "198.51.100.77");
    assert.equal(headers["X-Shrivi-Client-Ip-Ts"], "1796000000");

    const expectedSig = crypto
      .createHmac("sha256", TEST_SECRET)
      .update(
        buildBffClientIpSignaturePayload({
          method: "POST",
          path: "/api/v1/admin/auth/login",
          timestampSeconds: "1796000000",
          clientIp: "198.51.100.77",
        })
      )
      .digest("hex");
    assert.equal(headers["X-Shrivi-Client-Ip-Sig"], expectedSig);
  });

  it("refuses to trust any forwarding headers outside Vercel runtime", () => {
    delete process.env.VERCEL;
    process.env.JWT_SECRET = TEST_SECRET;

    const req = new Request("http://localhost:3001/api/admin/auth/login", {
      method: "POST",
      headers: {
        "x-vercel-forwarded-for": "198.51.100.42",
        "x-real-ip": "198.51.100.42",
        "x-forwarded-for": "198.51.100.42",
      },
    });

    assert.equal(extractVercelVerifiedClientIp(req), null);
    assert.deepEqual(
      createSignedBffClientIpHeaders({
        request: req,
        method: "POST",
        path: "/api/v1/admin/auth/login",
      }),
      {}
    );
  });

  it("never signs client IP assertions when shared secret is absent or weak", () => {
    process.env.VERCEL = "1";
    delete process.env.ADMIN_BFF_SHARED_SECRET;
    process.env.JWT_SECRET = "too-short";

    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: { "x-vercel-forwarded-for": "198.51.100.10" },
    });

    assert.deepEqual(
      createSignedBffClientIpHeaders({
        request: req,
        method: "POST",
        path: "/api/v1/admin/auth/login",
      }),
      {}
    );
  });

  it("rejects malformed or out-of-range Retry-After values", () => {
    assert.equal(parsePositiveRetryAfterSeconds("120"), 120);
    assert.equal(parsePositiveRetryAfterSeconds("0", 45), 45);
    assert.equal(parsePositiveRetryAfterSeconds("abc", 30), 30);
    assert.equal(parsePositiveRetryAfterSeconds("-5", "9999999"), null);
  });
});

describe("ShriviAdmin POST /api/admin/auth/login BFF route", () => {
  it("forwards signed Vercel client IP headers without sending spoofed X-Forwarded-For", async () => {
    process.env.VERCEL = "1";
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.SHRIVI_API_URL = "https://shrivi.bringx.bond/api/v1";

    let capturedHeaders: Record<string, string> = {};
    globalThis.fetch = async (_input, init) => {
      capturedHeaders = Object.fromEntries(new Headers(init?.headers).entries());
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            token: "header.payload.sig",
            expiresIn: 3600,
            user: {
              id: "usr_admin",
              name: "Riddhi Admin",
              email: "admin@shrivi.com",
              role: "admin",
            },
            permissions: ["orders:read"],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vercel-forwarded-for": "203.0.113.55",
        "x-forwarded-for": "1.2.3.4",
      },
      body: JSON.stringify({ email: "admin@shrivi.com", password: "ValidPassword123!" }),
    });

    const res = await adminLoginPost(req);
    assert.equal(res.status, 200);
    assert.equal(capturedHeaders["x-client-type"], "shrivi-admin-bff");
    assert.equal(capturedHeaders["x-shrivi-client-ip"], "203.0.113.55");
    assert.match(capturedHeaders["x-shrivi-client-ip-sig"], /^[a-f0-9]{64}$/);
    assert.equal(capturedHeaders["x-forwarded-for"], undefined);
    assert.equal(capturedHeaders["x-real-ip"], undefined);
  });

  it("forwards HTTP 429 and Retry-After header without exposing IPs or bucket keys", async () => {
    process.env.VERCEL = "1";
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.SHRIVI_API_URL = "https://shrivi.bringx.bond/api/v1";

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: "Too many failed login attempts. Please try again in 420 seconds.",
          retryAfter: 420,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "420",
          },
        }
      );

    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vercel-forwarded-for": "198.51.100.88",
      },
      body: JSON.stringify({ email: "admin@shrivi.com", password: "wrong" }),
    });

    const res = await adminLoginPost(req);
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "420");
    assert.equal(res.headers.get("set-cookie"), null);

    const json = await res.json();
    assert.equal(json.success, false);
    assert.equal(json.retryAfter, 420);
    assert.ok(!JSON.stringify(json).includes("198.51.100.88"));
    assert.ok(!JSON.stringify(json).includes("admin_login:"));
  });

  it("preserves fail-closed 503 status when backend database rate limiter is unavailable", async () => {
    process.env.SHRIVI_API_URL = "https://shrivi.bringx.bond/api/v1";

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: "Security verification is temporarily unavailable. Please try again shortly.",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );

    const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@shrivi.com", password: "ValidPassword123!" }),
    });

    const res = await adminLoginPost(req);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get("set-cookie"), null);
    const json = await res.json();
    assert.equal(json.success, false);
  });

  it("forwards Retry-After from proxyAdminRequest when an upstream BFF route returns 429", async () => {
    process.env.SHRIVI_API_URL = "https://shrivi.bringx.bond/api/v1";

    type ModuleLoader = {
      _load: (request: string, parent: NodeModule | null, isMain: boolean) => unknown;
    };
    const internalModule = Module as unknown as ModuleLoader;
    const origLoad = internalModule._load;
    internalModule._load = function mockedLoad(request: string, parent: NodeModule | null, isMain: boolean) {
      if (request === "next/headers") {
        return {
          cookies: async () => ({
            get: (name: string) =>
              name === "shrivi_admin_session" ? { value: "admin.jwt.token" } : undefined,
          }),
        };
      }
      return origLoad.call(this, request, parent, isMain);
    };

    try {
      const { proxyAdminRequest } = await import("../src/lib/bff-proxy");
      globalThis.fetch = async () =>
        new Response(
          JSON.stringify({
            success: false,
            error: "Too many password change attempts. Please try again in 90 seconds.",
            retryAfter: 90,
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": "90",
            },
          }
        );

      const req = new Request("https://admin.shrivi.bringx.bond/api/admin/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: "a", newPassword: "b", confirmPassword: "b" }),
      });

      const res = await proxyAdminRequest(req, "auth/change-password");
      assert.equal(res.status, 429);
      assert.equal(res.headers.get("retry-after"), "90");
    } finally {
      internalModule._load = origLoad;
    }
  });
});
