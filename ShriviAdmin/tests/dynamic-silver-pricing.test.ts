import assert from "node:assert/strict";
import Module from "node:module";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import { formatSilverRateUnit } from "../src/lib/silver-pricing";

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

describe("ShriviAdmin silver rate helpers & BFF routes", () => {
  it("formats silver rate units consistently for UI display", () => {
    assert.equal(formatSilverRateUnit("INR_PER_10G"), "INR / 10g");
    assert.equal(formatSilverRateUnit("INR_PER_GRAM"), "INR / g");
    assert.equal(formatSilverRateUnit("INR_PER_KG"), "INR / kg");
  });

  it("registers silver-rate and silver-rate/preview BFF allowlist routes cleanly", async () => {
    process.env.SHRIVI_API_URL = "https://shrivi.bringx.bond/api/v1";

    const bffProxyPath = path.resolve(__dirname, "../src/lib/bff-proxy.ts");
    const rateRoutePath = path.resolve(__dirname, "../src/app/api/admin/silver-rate/route.ts");
    const previewRoutePath = path.resolve(
      __dirname,
      "../src/app/api/admin/silver-rate/preview/route.ts"
    );
    delete require.cache[bffProxyPath];
    delete require.cache[rateRoutePath];
    delete require.cache[previewRoutePath];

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
      const { ALLOWED_BFF_ROUTES } = await import("../src/lib/bff-proxy");
      assert.deepEqual(ALLOWED_BFF_ROUTES["silver-rate"].methods, ["GET", "PUT"]);
      assert.deepEqual(ALLOWED_BFF_ROUTES["silver-rate/preview"].methods, ["POST"]);

      const { GET: bffGet, PUT: bffPut } = await import("../src/app/api/admin/silver-rate/route");
      const { POST: bffPreview } = await import(
        "../src/app/api/admin/silver-rate/preview/route"
      );

      let calledTarget = "";
      globalThis.fetch = async (input) => {
        calledTarget = String(input);
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              sellingPrice: 2200,
              defaultPrice: 2000,
              dynamicPriceApplied: true,
              adjustmentPercent: 10,
              explanation: "+10% market adjustment from ₹2,000 default price",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const getRes = await bffGet(new Request("https://admin.shrivi.bringx.bond/api/admin/silver-rate"));
      assert.equal(getRes.status, 200);
      assert.equal(calledTarget, "https://shrivi.bringx.bond/api/v1/admin/silver-rate");

      const putRes = await bffPut(
        new Request("https://admin.shrivi.bringx.bond/api/admin/silver-rate", {
          method: "PUT",
          body: JSON.stringify({ rate: 96000, purity: "925", unit: "INR_PER_10G", source: "Manual" }),
        })
      );
      assert.equal(putRes.status, 200);

      const previewRes = await bffPreview(
        new Request("https://admin.shrivi.bringx.bond/api/admin/silver-rate/preview", {
          method: "POST",
          body: JSON.stringify({
            defaultPrice: 2000,
            matchSilverPrice: true,
            referenceSilverRate: 90000,
          }),
        })
      );
      assert.equal(previewRes.status, 200);
      assert.equal(calledTarget, "https://shrivi.bringx.bond/api/v1/admin/silver-rate/preview");
      const previewJson = await previewRes.json();
      assert.equal(previewJson.data.sellingPrice, 2200);
      assert.equal(
        previewJson.data.explanation,
        "+10% market adjustment from ₹2,000 default price"
      );
    } finally {
      internalModule._load = origLoad;
    }
  });
});
