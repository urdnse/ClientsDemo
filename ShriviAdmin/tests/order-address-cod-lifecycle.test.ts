import assert from "node:assert/strict";
import Module from "node:module";
import { afterEach, describe, it } from "node:test";
import { hasPermission } from "../src/lib/permissions";
import { isPlaceholderTrackingUrl } from "../src/lib/admin-formatters";

const ORIGINAL_FETCH = globalThis.fetch;

describe("ShriviAdmin COD Confirmation BFF, Permissions & Placeholder Tracking", () => {
  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
  });

  it("grants payments:write strictly to ADMIN and not STAFF or customer", () => {
    assert.equal(hasPermission("admin", "payments:write"), true);
    assert.equal(hasPermission("staff", "payments:write"), false);
    assert.equal(hasPermission("customer", "payments:write"), false);
  });

  it("identifies placeholder tracking URLs accurately", () => {
    assert.equal(isPlaceholderTrackingUrl("https://example.com/track/QA123456789"), true);
    assert.equal(isPlaceholderTrackingUrl("https://track.courier.example/awb/123"), true);
    assert.equal(isPlaceholderTrackingUrl("https://www.bluedart.com/track/123456"), false);
  });

  it("registers orders/[id]/confirm-cod-payment in ALLOWED_BFF_ROUTES and fails closed without session cookie", async () => {
    type ModuleLoader = {
      _load: (request: string, parent: NodeModule | null, isMain: boolean) => unknown;
    };
    const internalModule = Module as unknown as ModuleLoader;
    const origLoad = internalModule._load;
    internalModule._load = function mockedLoad(request: string, parent: NodeModule | null, isMain: boolean) {
      if (request === "next/headers") {
        return {
          cookies: async () => ({
            get: () => undefined,
          }),
        };
      }
      return origLoad.call(this, request, parent, isMain);
    };

    try {
      const { ALLOWED_BFF_ROUTES } = await import("../src/lib/bff-proxy");
      const spec = ALLOWED_BFF_ROUTES["orders/[id]/confirm-cod-payment"];
      assert.equal(spec.path, "/orders");
      assert.equal(spec.subPath, "/confirm-cod-payment");
      assert.equal(spec.hasId, true);
      assert.deepEqual(spec.methods, ["POST"]);

      let fetchCalled = false;
      globalThis.fetch = (async () => {
        fetchCalled = true;
        return new Response("{}", { status: 200 });
      }) as typeof fetch;

      const { POST: confirmCodBffPost } = await import(
        "../src/app/api/admin/orders/[id]/confirm-cod-payment/route"
      );

      const res = await confirmCodBffPost(
        new Request("http://127.0.0.1:3001/api/admin/orders/ORD-2026-113190/confirm-cod-payment", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "ORD-2026-113190" }) }
      );
      assert.equal(res.status, 401);
      assert.equal(fetchCalled, false);
    } finally {
      internalModule._load = origLoad;
    }
  });
});
