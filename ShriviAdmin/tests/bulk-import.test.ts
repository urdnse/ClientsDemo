import assert from "node:assert/strict";
import Module from "node:module";
import { afterEach, describe, it } from "node:test";
import { strToU8, zipSync } from "fflate";
import { canAccessAdminRoute, hasPermission } from "../src/lib/permissions";
import {
  extractSafeImagesFromZipBytes,
  prepareAndUploadBulkImagesDirect,
} from "../src/lib/bulk-import-client-upload";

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
      "bulk-import/batches/[id]/assets/register",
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

  it("extracts valid ZIP images in-browser via fflate, excludes Image #35, blocks Zip Slip & uploads directly to Cloudinary without sending ZIP bytes to backend", async () => {
    const makeTestPng = (marker: number): Uint8Array => {
      const buf = new Uint8Array(67);
      // PNG signature
      buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
      // IHDR length = 13
      buf.set([0x00, 0x00, 0x00, 0x0d], 8);
      buf.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
      buf.set([0x00, 0x00, 0x00, 0xa0], 16); // width = 160
      buf.set([0x00, 0x00, 0x00, 0xa0], 20); // height = 160
      buf[24] = 8;
      buf[25] = 2;
      buf[45] = marker & 0xff;
      return buf;
    };

    const rawZip = zipSync({
      "__MACOSX/._ignore.png": makeTestPng(9),
      "jewellery/01_ring.png": makeTestPng(1),
      "jewellery/file_00000000e8288211b2ebc0ddb55e4d52.png": makeTestPng(35),
      "../escape.png": makeTestPng(2),
      "malware.exe": strToU8("MZ"),
    });

    const extracted = await extractSafeImagesFromZipBytes(rawZip);
    assert.equal(extracted.images.length, 2);
    assert.equal(extracted.images[0].originalFilename, "01_ring.png");
    assert.equal(extracted.images[0].isKnownExcludedPoster, false);
    assert.equal(extracted.images[1].originalFilename, "file_00000000e8288211b2ebc0ddb55e4d52.png");
    assert.equal(extracted.images[1].isKnownExcludedPoster, true);
    assert.ok(extracted.warnings.some((w) => w.includes("traversal")));
    assert.ok(extracted.warnings.some((w) => w.includes("malware.exe")));

    const zipFile = new File([rawZip.buffer as ArrayBuffer], "Shrivi product Images.zip", {
      type: "application/zip",
    });

    const signRequests: Array<{ folder: string; mimeType: string; fileSize: number }> = [];
    const cloudinaryUploads: string[] = [];
    const registerPayloads: Array<{ archiveName?: string; assets: Array<Record<string, unknown>> }> = [];

    const res = await prepareAndUploadBulkImagesDirect({
      batchId: "batch_test_1",
      files: [zipFile],
      signUpload: async (input) => {
        signRequests.push(input);
        return {
          success: true,
          status: 200,
          data: {
            cloudName: "demo",
            apiKey: "demo_key",
            uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
            folder: "shrivi/products",
            allowedFormats: "jpg,jpeg,png,webp",
            maxFileSizeBytes: 5 * 1024 * 1024,
            timestamp: 1796720000,
            expiresAt: 1796720300,
            signature: "a".repeat(40),
            uploadGrantToken: "grant.token",
          },
        };
      },
      uploadToCloudinary: async (_bytes, filename) => {
        cloudinaryUploads.push(filename);
        return {
          public_id: `shrivi/products/${filename.replace(".png", "")}`,
          version: 1,
          signature: "b".repeat(40),
          resource_type: "image",
          secure_url: `https://res.cloudinary.com/demo/image/upload/v1/shrivi/products/${filename}`,
          format: "png",
          bytes: 67,
        };
      },
      registerAssets: async (_batchId, payload) => {
        registerPayloads.push(payload as unknown as { archiveName?: string; assets: Array<Record<string, unknown>> });
        return {
          success: true,
          status: 200,
          data: {
            batch: {
              id: "batch_test_1",
              catalogueFilename: "cat.xlsx",
              imageArchiveName: payload.archiveName || null,
              status: "READY",
              importMode: "CREATE_ONLY",
              totalRows: 1,
              validRows: 1,
              invalidRows: 0,
              skippedRows: 0,
              importedRows: 0,
              failedRows: 0,
              createdByUserId: "u1",
              createdByEmail: "admin@shrivi.com",
              columnMapping: {},
              detectedHeaders: [],
              createdCountEstimate: 1,
              updatedCountEstimate: 0,
              uniqueSkuCount: 1,
              imagesReadyCount: 1,
              cloudinaryConfigured: true,
              errorMessage: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              startedAt: null,
              completedAt: null,
            },
            items: [],
            assets: [],
            categories: [],
            imageIndex: [],
            warnings: payload.warnings || [],
          },
        };
      },
    });

    assert.equal(res.success, true);
    // Only 01_ring.png uploaded to Cloudinary; Image #35 is skipped from upload and registered as excludedOnly!
    assert.deepEqual(cloudinaryUploads, ["01_ring.png"]);
    assert.equal(signRequests.length, 1);
    assert.equal(registerPayloads.length, 1);
    assert.equal(registerPayloads[0].assets.length, 2);
    assert.equal(registerPayloads[0].assets[1].excludedOnly, true);
    // Payload sent to register endpoint must never contain raw binary buffer/file bytes
    const serialized = JSON.stringify(registerPayloads);
    assert.ok(serialized.length < 5000);
  });
});
