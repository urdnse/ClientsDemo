import assert from "node:assert/strict";
import Module from "node:module";
import { afterEach, describe, it } from "node:test";
import { canAccessAdminRoute, hasPermission } from "../src/lib/permissions";

type ModuleLoader = {
  _load: (request: string, parent: NodeModule | null, isMain: boolean) => unknown;
};

const internalModule = Module as unknown as ModuleLoader;
const ORIGINAL_LOAD = internalModule._load;
const ORIGINAL_FETCH = globalThis.fetch;

afterEach(() => {
  internalModule._load = ORIGINAL_LOAD;
  globalThis.fetch = ORIGINAL_FETCH;
});

function mockNextCookies(sessionCookieValue: string | undefined) {
  internalModule._load = function mockedLoad(
    request: string,
    parent: NodeModule | null,
    isMain: boolean
  ) {
    if (request === "next/headers") {
      return {
        cookies: async () => ({
          get: (name: string) =>
            name === "shrivi_admin_session" && sessionCookieValue
              ? { value: sessionCookieValue }
              : undefined,
        }),
      };
    }
    return ORIGINAL_LOAD.call(this, request, parent, isMain);
  };
}

describe("ShriviAdmin Bulk Product Import Security & BFF Controls", () => {
  it("grants products:import permission and /products/bulk-import route access strictly to admin", () => {
    assert.equal(hasPermission("admin", "products:import"), true);
    assert.equal(hasPermission("staff", "products:import"), false);
    assert.equal(hasPermission("customer", "products:import"), false);

    assert.equal(canAccessAdminRoute("admin", "/products/bulk-import"), true);
    assert.equal(canAccessAdminRoute("staff", "/products/bulk-import"), false);
    assert.equal(canAccessAdminRoute("customer", "/products/bulk-import"), false);
  });

  it("registers all required bulk-import routes in ALLOWED_BFF_ROUTES", async () => {
    mockNextCookies(undefined);
    const { ALLOWED_BFF_ROUTES } = await import("../src/lib/bff-proxy");
    const requiredKeys: Array<keyof typeof ALLOWED_BFF_ROUTES> = [
      "bulk-import/batches",
      "bulk-import/batches/[id]",
      "bulk-import/batches/[id]/remap",
      "bulk-import/batches/[id]/validate",
      "bulk-import/batches/[id]/execute",
      "bulk-import/batches/[id]/retry",
      "bulk-import/batches/[id]/cancel",
    ];
    for (const key of requiredKeys) {
      assert.ok(key in ALLOWED_BFF_ROUTES, `Missing BFF route key: ${key}`);
    }
  });

  it("fails closed with HTTP 401 when admin session cookie is absent", async () => {
    mockNextCookies(undefined);
    const { proxyAdminRequest } = await import("../src/lib/bff-proxy");
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await proxyAdminRequest(
      new Request("https://admin.shrivi.bringx.bond/api/admin/bulk-import/batches"),
      "bulk-import/batches"
    );
    assert.equal(res.status, 401);
    assert.equal(fetchCalled, false);
    const json = await res.json();
    assert.equal(json.success, false);
  });

  it("rejects malformed or path-traversal resource IDs cleanly with HTTP 400", async () => {
    mockNextCookies("admin.jwt.token");
    const { POST: uploadCatPost } = await import(
      "../src/app/api/admin/bulk-import/batches/[id]/catalogue/route"
    );
    const res = await uploadCatPost(
      new Request("https://admin.shrivi.bringx.bond/api/admin/bulk-import/batches/bad/catalogue", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "../etc/passwd" }) }
    );
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
  });
});
