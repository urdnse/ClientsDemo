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

  it("registers 37 images incrementally in chunks of 5 plus final flush of 2 before remaining uploads complete, sends warnings once, and halts cleanly on upload/register errors", async () => {
    const makeTestPng = (marker: number): Uint8Array => {
      const buf = new Uint8Array(67);
      buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
      buf.set([0x00, 0x00, 0x00, 0x0d], 8);
      buf.set([0x49, 0x48, 0x44, 0x52], 12);
      buf.set([0x00, 0x00, 0x00, 0xa0], 16);
      buf.set([0x00, 0x00, 0x00, 0xa0], 20);
      buf[24] = 8;
      buf[25] = 2;
      buf[45] = marker & 0xff;
      return buf;
    };

    const zipEntries: Record<string, Uint8Array> = {};
    for (let i = 1; i <= 37; i++) {
      zipEntries[`jewellery/img_${String(i).padStart(2, "0")}.png`] = makeTestPng(i);
    }
    zipEntries["jewellery/file_00000000e8288211b2ebc0ddb55e4d52.png"] = makeTestPng(99);

    const zipBytes = zipSync(zipEntries);
    const zipFile = new File([zipBytes.buffer as ArrayBuffer], "Shrivi product Images.zip", {
      type: "application/zip",
    });

    const events: string[] = [];
    const registerCalls: Array<{
      uploadedCount: number;
      excludedCount: number;
      warnings: string[] | undefined;
      filenames: string[];
    }> = [];
    const issuedAtByFile = new Map<string, number>();

    let clock = 1000;
    const okRes = await prepareAndUploadBulkImagesDirect({
      batchId: "batch_37_inc",
      files: [zipFile],
      signUpload: async () => {
        clock += 10; // simulate 10s upload cadence so buffered registration would exceed 300s!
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
            timestamp: clock,
            expiresAt: clock + 300,
            signature: "a".repeat(40),
            uploadGrantToken: `grant_${clock}`,
          },
        };
      },
      uploadToCloudinary: async (_bytes, filename, _mime, sign) => {
        issuedAtByFile.set(filename, sign.timestamp);
        events.push(`upload:${filename}`);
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
        events.push(`register:${payload.assets.length}`);
        // Confirm grant for every asset in this chunk was issued well within 300s of current clock
        for (const a of payload.assets) {
          if (!a.excludedOnly) {
            const issued = issuedAtByFile.get(a.originalFilename)!;
            assert.ok(clock - issued <= 60, `Grant age ${clock - issued}s exceeded expected window`);
          }
        }
        registerCalls.push({
          uploadedCount: payload.assets.filter((a) => !a.excludedOnly).length,
          excludedCount: payload.assets.filter((a) => a.excludedOnly).length,
          warnings: payload.warnings,
          filenames: payload.assets.map((a) => a.originalFilename),
        });
        return {
          success: true,
          status: 200,
          data: {
            batch: {
              id: "batch_37_inc",
              catalogueFilename: "cat.xlsx",
              imageArchiveName: payload.archiveName || null,
              status: "READY",
              importMode: "CREATE_ONLY",
              totalRows: 30,
              validRows: 30,
              invalidRows: 0,
              skippedRows: 0,
              importedRows: 0,
              failedRows: 0,
              createdByUserId: "u1",
              createdByEmail: "admin@shrivi.com",
              columnMapping: {},
              detectedHeaders: [],
              createdCountEstimate: 30,
              updatedCountEstimate: 0,
              uniqueSkuCount: 30,
              imagesReadyCount: 37,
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

    assert.equal(okRes.success, true);
    // 7 mid-loop chunks of 5 uploaded images + final flush with 2 remaining uploaded + 1 excluded #35
    assert.deepEqual(
      registerCalls.map((c) => c.uploadedCount),
      [5, 5, 5, 5, 5, 5, 5, 2]
    );
    assert.deepEqual(
      registerCalls.map((c) => c.excludedCount),
      [0, 0, 0, 0, 0, 0, 0, 1]
    );
    // First register happens immediately after 5th upload, BEFORE 6th image starts uploading
    const firstRegIdx = events.indexOf("register:5");
    const sixthUploadIdx = events.indexOf("upload:img_06.png");
    assert.ok(firstRegIdx > 0 && sixthUploadIdx > firstRegIdx);
    // Warnings sent strictly once on the first call
    assert.ok(Array.isArray(registerCalls[0].warnings));
    for (let k = 1; k < registerCalls.length; k++) {
      assert.equal(registerCalls[k].warnings, undefined);
    }

    // Failure case 1: image #7 fails during Cloudinary upload -> #1..#5 & #6 flushed, #7 never registered
    const registeredOnUploadErr: string[] = [];
    const uploadErrRes = await prepareAndUploadBulkImagesDirect({
      batchId: "batch_err_upload",
      files: [zipFile],
      signUpload: async () => ({
        success: true,
        status: 200,
        data: {
          cloudName: "demo",
          apiKey: "demo_key",
          uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
          folder: "shrivi/products",
          allowedFormats: "jpg,jpeg,png,webp",
          maxFileSizeBytes: 5 * 1024 * 1024,
          timestamp: 1000,
          expiresAt: 1300,
          signature: "a".repeat(40),
          uploadGrantToken: "grant_err",
        },
      }),
      uploadToCloudinary: async (_bytes, filename) => {
        if (filename === "img_07.png") {
          throw new Error("Simulated XHR failure on img_07.png");
        }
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
        for (const a of payload.assets) registeredOnUploadErr.push(a.originalFilename);
        return {
          success: true,
          status: 200,
          data: {
            batch: {
              id: "batch_err_upload",
              catalogueFilename: "cat.xlsx",
              imageArchiveName: null,
              status: "UPLOADED",
              importMode: "CREATE_ONLY",
              totalRows: 0,
              validRows: 0,
              invalidRows: 0,
              skippedRows: 0,
              importedRows: 0,
              failedRows: 0,
              createdByUserId: "u1",
              createdByEmail: "admin@shrivi.com",
              columnMapping: {},
              detectedHeaders: [],
              createdCountEstimate: 0,
              updatedCountEstimate: 0,
              uniqueSkuCount: 0,
              imagesReadyCount: registeredOnUploadErr.length,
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
            warnings: [],
          },
        };
      },
    });
    assert.equal(uploadErrRes.success, false);
    assert.match(uploadErrRes.error || "", /img_07\.png/);
    assert.deepEqual(registeredOnUploadErr, [
      "img_01.png", "img_02.png", "img_03.png", "img_04.png", "img_05.png", "img_06.png",
    ]);
    assert.equal(registeredOnUploadErr.includes("img_07.png"), false);

    // Failure case 2: registerAssets fails on chunk 1 -> halts immediately without uploading img_06..img_37
    let uploadsAfterRegFail = 0;
    const regFailRes = await prepareAndUploadBulkImagesDirect({
      batchId: "batch_err_reg",
      files: [zipFile],
      signUpload: async () => ({
        success: true,
        status: 200,
        data: {
          cloudName: "demo",
          apiKey: "demo_key",
          uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
          folder: "shrivi/products",
          allowedFormats: "jpg,jpeg,png,webp",
          maxFileSizeBytes: 5 * 1024 * 1024,
          timestamp: 1000,
          expiresAt: 1300,
          signature: "a".repeat(40),
          uploadGrantToken: "grant_err_reg",
        },
      }),
      uploadToCloudinary: async (_bytes, filename) => {
        uploadsAfterRegFail += 1;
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
      registerAssets: async () => ({
        success: false,
        status: 500,
        error: "Simulated registration DB error",
      }),
    });
    assert.equal(regFailRes.success, false);
    assert.match(regFailRes.error || "", /Simulated registration DB error/);
    assert.equal(uploadsAfterRegFail, 5);
  });
});
