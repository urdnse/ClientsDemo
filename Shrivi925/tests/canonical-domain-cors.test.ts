import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  getAllowedOrigins,
  getCorsHeaders,
  handleOptions,
  resolveAllowedOrigin,
} from "../src/server/middleware/cors";
import {
  generateAdminToken,
  generateCustomerToken,
  verifyAdminToken,
  verifyToken,
} from "../src/server/auth/tokens";
import type { User } from "../src/server/types/api";

function withEnv(
  updates: Record<string, string | undefined>,
  fn: () => void
): void {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(updates)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

describe("Canonical Storefront Domain (www.shrivi.shop) CORS & Same-Origin Controls", () => {
  it("allows www.shrivi.shop, shrivi.shop, legacy shrivi.bringx.bond, and configured ADMIN_ORIGIN in production", () => {
    withEnv(
      {
        NODE_ENV: "production",
        ADMIN_ORIGIN: "https://admin.shrivi.bringx.bond",
        STOREFRONT_ORIGIN: undefined,
      },
      () => {
        const allowed = getAllowedOrigins();
        assert.ok(allowed.includes("https://www.shrivi.shop"));
        assert.ok(allowed.includes("https://shrivi.shop"));
        assert.ok(allowed.includes("https://shrivi.bringx.bond"));
        assert.ok(allowed.includes("https://admin.shrivi.bringx.bond"));
        assert.ok(!allowed.includes("*"));
        assert.ok(!allowed.includes("http://localhost:3000"));
      }
    );
  });

  it("rejects unapproved, spoofed, wildcard, and null origins with HTTP 403", () => {
    withEnv(
      {
        NODE_ENV: "production",
        ADMIN_ORIGIN: "https://admin.shrivi.bringx.bond",
      },
      () => {
        for (const badOrigin of [
          "https://evil.example.com",
          "https://shrivi.shop.evil.com",
          "https://www.shrivi.shop.attacker.test",
          "http://www.shrivi.shop",
          "null",
          "*",
        ]) {
          assert.equal(resolveAllowedOrigin(badOrigin), null);
          const headers = getCorsHeaders(badOrigin);
          assert.equal(headers["Access-Control-Allow-Origin"], undefined);

          const res = handleOptions(
            new Request("https://www.shrivi.shop/api/v1/products", {
              method: "OPTIONS",
              headers: { Origin: badOrigin },
            })
          );
          assert.equal(res.status, 403);
          assert.equal(res.headers.get("Access-Control-Allow-Origin"), null);
        }
      }
    );
  });

  it("echoes exact allowed origin with credentials enabled and never uses wildcard", () => {
    withEnv(
      {
        NODE_ENV: "production",
        ADMIN_ORIGIN: "https://admin.shrivi.bringx.bond",
      },
      () => {
        for (const okOrigin of [
          "https://www.shrivi.shop",
          "https://shrivi.shop",
          "https://shrivi.bringx.bond",
          "https://admin.shrivi.bringx.bond",
        ]) {
          const res = handleOptions(
            new Request("https://www.shrivi.shop/api/v1/products", {
              method: "OPTIONS",
              headers: { Origin: okOrigin },
            })
          );
          assert.equal(res.status, 204);
          assert.equal(res.headers.get("Access-Control-Allow-Origin"), okOrigin);
          assert.equal(res.headers.get("Access-Control-Allow-Credentials"), "true");
          assert.equal(res.headers.get("Vary"), "Origin");
        }
      }
    );
  });

  it("preserves same-origin /api/v1 fallback in api-client.ts when NEXT_PUBLIC_API_URL is unset", () => {
    const src = fs.readFileSync(
      path.join(__dirname, "../src/lib/api-client.ts"),
      "utf8"
    );
    assert.match(src, /process\.env\.NEXT_PUBLIC_API_URL/);
    assert.match(src, /\$\{window\.location\.origin\}\/api\/v1/);
    assert.doesNotMatch(src, /shrivi\.bringx\.bond/);
  });

  it("keeps customer and admin JWT tokens strictly isolated", () => {
    withEnv(
      {
        NODE_ENV: "test",
        JWT_SECRET: "test_only_domain_migration_secret_at_least_32_characters",
      },
      () => {
        const customer: User = {
          id: "cust_1",
          name: "Customer",
          email: "cust@example.test",
          role: "customer",
          passwordHash: "",
          createdAt: new Date().toISOString(),
        };
        const admin: User = {
          id: "admin_1",
          name: "Admin",
          email: "admin@example.test",
          role: "admin",
          passwordHash: "",
          createdAt: new Date().toISOString(),
        };

        const cTok = generateCustomerToken(customer).token;
        const aTok = generateAdminToken(admin).token;

        assert.ok(verifyToken(cTok));
        assert.equal(verifyAdminToken(cTok), null);
        assert.ok(verifyAdminToken(aTok));
        assert.equal(verifyToken(aTok), null);
      }
    );
  });
});
