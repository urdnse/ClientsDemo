import assert from "node:assert/strict";
import crypto from "node:crypto";
import { afterEach, describe, it } from "node:test";
import { prisma } from "../src/server/db/prisma";
import { serverDb } from "../src/server/db/database";
import { POST as backendAdminLoginPost } from "../src/app/api/v1/admin/auth/login/route";
import { hashPassword } from "../src/server/security/passwords";
import {
  extractTrustedClientIp,
  extractVerifiedBffOrTrustedClientIp,
} from "../src/server/security/rateLimiter";

const TEST_SECRET = "test_shrivi_bff_shared_secret_minimum_32_characters_long";
const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_QUERY_RAW = prisma.$queryRaw.bind(prisma);
const ORIGINAL_RATE_DELETE_MANY = prisma.rateLimitBucket.deleteMany.bind(prisma.rateLimitBucket);
const ORIGINAL_ADMIN_SESSION_CREATE = prisma.adminSession.create.bind(prisma.adminSession);
const ORIGINAL_GET_USER_BY_EMAIL = serverDb.getUserByEmail.bind(serverDb);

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

function signBffClientIpHeaders(params: {
  ip: string;
  ts?: number;
  method?: string;
  path?: string;
  secret?: string;
}): Record<string, string> {
  const ts = String(params.ts ?? Math.floor(Date.now() / 1000));
  const method = (params.method ?? "POST").toUpperCase();
  const routePath = params.path ?? "/api/v1/admin/auth/login";
  const secret = params.secret ?? TEST_SECRET;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`shrivi-bff-client-ip-v1:${method}:${routePath}:${ts}:${params.ip.toLowerCase()}`)
    .digest("hex");

  return {
    "X-Client-Type": "shrivi-admin-bff",
    "X-Shrivi-Client-Ip": params.ip,
    "X-Shrivi-Client-Ip-Ts": ts,
    "X-Shrivi-Client-Ip-Sig": sig,
  };
}

function createInMemoryBucketQueryRaw() {
  const buckets = new Map<string, { count: number; resetAtMs: number }>();

  const queryRawMock = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sql = strings.join("?");
    if (sql.includes('INSERT INTO "RateLimitBucket"')) {
      const key = String(values[0]);
      const windowMs = Number(values[1]);
      const nowMs = Date.now();
      const existing = buckets.get(key);
      if (!existing || existing.resetAtMs <= nowMs) {
        const next = { count: 1, resetAtMs: nowMs + windowMs };
        buckets.set(key, next);
        return [{ count: 1, resetAtEpoch: next.resetAtMs / 1000, nowEpoch: nowMs / 1000 }];
      }
      existing.count += 1;
      return [{ count: existing.count, resetAtEpoch: existing.resetAtMs / 1000, nowEpoch: nowMs / 1000 }];
    }
    return [];
  };

  return { buckets, queryRawMock };
}

afterEach(() => {
  restoreEnv();
  (prisma as unknown as { $queryRaw: typeof prisma.$queryRaw }).$queryRaw = ORIGINAL_QUERY_RAW;
  (prisma.rateLimitBucket as unknown as { deleteMany: typeof prisma.rateLimitBucket.deleteMany }).deleteMany =
    ORIGINAL_RATE_DELETE_MANY;
  (prisma.adminSession as unknown as { create: typeof prisma.adminSession.create }).create =
    ORIGINAL_ADMIN_SESSION_CREATE;
  serverDb.getUserByEmail = ORIGINAL_GET_USER_BY_EMAIL;
});

describe("Shrivi925 trusted IP & BFF HMAC assertion verification", () => {
  it("accepts verified HMAC-signed BFF client IP even behind Vercel proxy headers", () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const nowMs = 1_796_000_000_000;
    const headers = signBffClientIpHeaders({
      ip: "203.0.113.75",
      ts: Math.floor(nowMs / 1000),
    });

    const req = new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
      method: "POST",
      headers: {
        ...headers,
        "x-vercel-forwarded-for": "76.76.21.99",
        "x-forwarded-for": "1.2.3.4",
      },
    });

    assert.equal(
      extractVerifiedBffOrTrustedClientIp(req, {
        method: "POST",
        path: "/api/v1/admin/auth/login",
        nowMs,
      }),
      "203.0.113.75"
    );
  });

  it("rejects spoofed X-Shrivi-Client-Ip, bad signatures, stale timestamps, and spoofed X-Forwarded-For", () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const nowMs = 1_796_000_000_000;
    const validHeaders = signBffClientIpHeaders({
      ip: "203.0.113.75",
      ts: Math.floor(nowMs / 1000),
    });

    // 1. Tampered IP with original signature
    const tamperedIpReq = new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
      method: "POST",
      headers: {
        ...validHeaders,
        "X-Shrivi-Client-Ip": "198.51.100.250",
        "x-vercel-forwarded-for": "76.76.21.99",
      },
    });
    assert.equal(
      extractVerifiedBffOrTrustedClientIp(tamperedIpReq, {
        method: "POST",
        path: "/api/v1/admin/auth/login",
        nowMs,
      }),
      "76.76.21.99"
    );

    // 2. Expired timestamp (> 60s skew)
    const staleHeaders = signBffClientIpHeaders({
      ip: "203.0.113.75",
      ts: Math.floor(nowMs / 1000) - 120,
    });
    const staleReq = new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
      method: "POST",
      headers: {
        ...staleHeaders,
        "x-vercel-forwarded-for": "76.76.21.99",
      },
    });
    assert.equal(
      extractVerifiedBffOrTrustedClientIp(staleReq, {
        method: "POST",
        path: "/api/v1/admin/auth/login",
        nowMs,
      }),
      "76.76.21.99"
    );

    // 3. Spoofed leftmost X-Forwarded-For and invalid IPs in extractTrustedClientIp
    const spoofedXffReq = new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
      method: "POST",
      headers: {
        "cf-connecting-ip": "9.9.9.9",
        "x-real-ip": "invalid-ip",
        "x-forwarded-for": "8.8.8.8, 198.51.100.12",
      },
    });
    assert.equal(extractTrustedClientIp(spoofedXffReq), "9.9.9.9");

    const xffOnlyReq = new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
      method: "POST",
      headers: {
        "x-forwarded-for": "8.8.8.8, 198.51.100.12",
      },
    });
    assert.equal(extractTrustedClientIp(xffOnlyReq), "198.51.100.12");
  });
});

describe("Shrivi925 POST /api/v1/admin/auth/login rate limiting & fail-closed guarantees", () => {
  it("isolates distinct verified client IPs behind BFF and still enforces per-account cap", async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const { queryRawMock } = createInMemoryBucketQueryRaw();
    (prisma as unknown as { $queryRaw: typeof queryRawMock }).$queryRaw = queryRawMock;
    serverDb.getUserByEmail = async (email: string) => ({
      id: `usr_${email}`,
      name: "Admin",
      email,
      role: "admin",
      passwordHash: await hashPassword("CorrectHorseBatteryStaple1!"),
      createdAt: new Date().toISOString(),
    });

    // Alice triggers 5 failed attempts from 198.51.100.1 -> blocked on 6th with 429 + Retry-After
    for (let i = 0; i < 5; i += 1) {
      const res = await backendAdminLoginPost(
        new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-vercel-forwarded-for": "76.76.21.99",
            ...signBffClientIpHeaders({ ip: "198.51.100.1" }),
          },
          body: JSON.stringify({ email: "alice@shrivi.com", password: "wrong" }),
        })
      );
      assert.equal(res.status, 401);
    }

    const aliceBlocked = await backendAdminLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "76.76.21.99",
          ...signBffClientIpHeaders({ ip: "198.51.100.1" }),
        },
        body: JSON.stringify({ email: "alice@shrivi.com", password: "wrong" }),
      })
    );
    assert.equal(aliceBlocked.status, 429);
    assert.match(aliceBlocked.headers.get("retry-after") || "", /^\d+$/);

    // Bob from 198.51.100.2 sharing the same BFF proxy egress IP is NOT blocked
    const bobRes = await backendAdminLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "76.76.21.99",
          ...signBffClientIpHeaders({ ip: "198.51.100.2" }),
        },
        body: JSON.stringify({ email: "bob@shrivi.com", password: "wrong" }),
      })
    );
    assert.equal(bobRes.status, 401);

    // Attacking target@shrivi.com from 11 distinct verified IPs still trips admin_login:acct (limit 10)
    for (let i = 1; i <= 10; i += 1) {
      const res = await backendAdminLoginPost(
        new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-vercel-forwarded-for": "76.76.21.99",
            ...signBffClientIpHeaders({ ip: `203.0.113.${i}` }),
          },
          body: JSON.stringify({ email: "target@shrivi.com", password: "wrong" }),
        })
      );
      assert.equal(res.status, 401);
    }

    const acctBlocked = await backendAdminLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "76.76.21.99",
          ...signBffClientIpHeaders({ ip: "203.0.113.99" }),
        },
        body: JSON.stringify({ email: "target@shrivi.com", password: "wrong" }),
      })
    );
    assert.equal(acctBlocked.status, 429);
    const blockedJson = await acctBlocked.json();
    assert.ok(!JSON.stringify(blockedJson).includes("203.0.113.99"));
    assert.ok(!JSON.stringify(blockedJson).includes("admin_login:"));
  });

  it("fails closed with 503 during rate-limiter database outage and never leaks IPs", async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    (prisma as unknown as { $queryRaw: () => Promise<never> }).$queryRaw = async () => {
      throw new Error("ECONNREFUSED 127.0.0.1:5432");
    };

    const res = await backendAdminLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-vercel-forwarded-for": "198.51.100.55",
          ...signBffClientIpHeaders({ ip: "203.0.113.44" }),
        },
        body: JSON.stringify({ email: "admin@shrivi.com", password: "ValidPassword123!" }),
      })
    );

    assert.equal(res.status, 503);
    assert.equal(res.headers.get("set-cookie"), null);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(!JSON.stringify(json).includes("203.0.113.44"));
    assert.ok(!JSON.stringify(json).includes("127.0.0.1"));
    assert.ok(!JSON.stringify(json).includes("shrivi-rl-v1"));
  });

  it("fails closed if AdminSession persistence throws on valid credentials", async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    const { queryRawMock } = createInMemoryBucketQueryRaw();
    (prisma as unknown as { $queryRaw: typeof queryRawMock }).$queryRaw = queryRawMock;
    (prisma.rateLimitBucket as unknown as { deleteMany: () => Promise<{ count: number }> }).deleteMany =
      async () => ({ count: 0 });
    (prisma.adminSession as unknown as { create: () => Promise<never> }).create = async () => {
      throw new Error("DB write failure");
    };

    const validHash = await hashPassword("ValidAdminPassword123!");
    serverDb.getUserByEmail = async () => ({
      id: "usr_admin_1",
      name: "Admin",
      email: "admin@shrivi.com",
      role: "admin",
      passwordHash: validHash,
      createdAt: new Date().toISOString(),
    });

    const res = await backendAdminLoginPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@shrivi.com", password: "ValidAdminPassword123!" }),
      })
    );

    assert.equal(res.status, 500);
    assert.equal(res.headers.get("set-cookie"), null);
  });
});
