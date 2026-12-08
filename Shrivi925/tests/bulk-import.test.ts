import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { afterEach, describe, it } from "node:test";
import { strToU8, zipSync } from "fflate";
import { ProductStatus } from "@prisma/client";
import { prisma } from "../src/server/db/prisma";
import { serverDb } from "../src/server/db/database";
import {
  generateAdminToken,
  generateToken,
} from "../src/server/auth/tokens";
import { hasPermission } from "../src/server/auth/permissions";
import {
  extractSafeImagesFromZip,
  inspectImageBuffer,
  isExcludedPosterAsset,
} from "../src/server/bulk-import/bulkImportSecurity";
import {
  parseExcelCatalogueBuffer,
  parseSellingPriceInr,
} from "../src/server/bulk-import/bulkImportParser";
import { BulkImportService } from "../src/server/bulk-import/bulkImportService";
import { toPublicProductDto } from "../src/server/services/silverPricingService";
import { OrderService } from "../src/server/services/orderService";
import {
  GET as batchesGet,
  POST as batchesPost,
} from "../src/app/api/v1/admin/bulk-import/batches/route";
import { POST as registerAssetsPost } from "../src/app/api/v1/admin/bulk-import/batches/[id]/assets/register/route";
import { GET as previewAssetGet } from "../src/app/api/v1/admin/bulk-import/batches/[id]/assets/[assetId]/route";
import { signCloudinaryUpload } from "../src/server/security/cloudinary";
import { GET as publicProductsGet } from "../src/app/api/v1/products/route";
import { GET as publicProductDetailGet } from "../src/app/api/v1/products/[id]/route";
import type { BulkImportItemDto, Product } from "../src/server/types/api";

const TEST_SECRET = "test_shrivi_bulk_import_jwt_secret_minimum_32_characters";
const ORIGINAL_ENV = { ...process.env };
const STAGING_ROOT = path.resolve(os.tmpdir(), "shrivi-bulk-import-staging");

const ORIG_PRISMA = {
  $transaction: prisma.$transaction.bind(prisma),
  adminSessionFind: prisma.adminSession.findUnique.bind(prisma.adminSession),
  adminSessionUpdate: prisma.adminSession.updateMany.bind(prisma.adminSession),
  batchCreate: prisma.bulkImportBatch.create.bind(prisma.bulkImportBatch),
  batchFindUnique: prisma.bulkImportBatch.findUnique.bind(prisma.bulkImportBatch),
  batchFindMany: prisma.bulkImportBatch.findMany.bind(prisma.bulkImportBatch),
  batchUpdate: prisma.bulkImportBatch.update.bind(prisma.bulkImportBatch),
  itemDeleteMany: prisma.bulkImportItem.deleteMany.bind(prisma.bulkImportItem),
  itemCreateMany: prisma.bulkImportItem.createMany.bind(prisma.bulkImportItem),
  itemFindMany: prisma.bulkImportItem.findMany.bind(prisma.bulkImportItem),
  itemUpdate: prisma.bulkImportItem.update.bind(prisma.bulkImportItem),
  itemUpdateMany: prisma.bulkImportItem.updateMany.bind(prisma.bulkImportItem),
  assetDeleteMany: prisma.bulkImportAsset.deleteMany.bind(prisma.bulkImportAsset),
  assetCreateMany: prisma.bulkImportAsset.createMany.bind(prisma.bulkImportAsset),
  assetCreate: prisma.bulkImportAsset.create.bind(prisma.bulkImportAsset),
  assetFindMany: prisma.bulkImportAsset.findMany.bind(prisma.bulkImportAsset),
  assetFindFirst: prisma.bulkImportAsset.findFirst.bind(prisma.bulkImportAsset),
  assetUpdate: prisma.bulkImportAsset.update.bind(prisma.bulkImportAsset),
  categoryFindMany: prisma.category.findMany.bind(prisma.category),
  categoryFindUnique: prisma.category.findUnique.bind(prisma.category),
  categoryUpdate: prisma.category.update.bind(prisma.category),
  productFindMany: prisma.product.findMany.bind(prisma.product),
  productFindUnique: prisma.product.findUnique.bind(prisma.product),
  productCreate: prisma.product.create.bind(prisma.product),
  productUpdate: prisma.product.update.bind(prisma.product),
  productCount: prisma.product.count.bind(prisma.product),
  getAllProducts: serverDb.getAllProducts,
  getProductByIdOrSlug: serverDb.getProductByIdOrSlug,
};

const createdStagingBatchIds = new Set<string>();

function restoreEnvAndMocks() {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  for (const [k, v] of Object.entries(ORIGINAL_ENV)) {
    process.env[k] = v;
  }

  prisma.$transaction = ORIG_PRISMA.$transaction;
  prisma.adminSession.findUnique = ORIG_PRISMA.adminSessionFind;
  prisma.adminSession.updateMany = ORIG_PRISMA.adminSessionUpdate;
  prisma.bulkImportBatch.create = ORIG_PRISMA.batchCreate;
  prisma.bulkImportBatch.findUnique = ORIG_PRISMA.batchFindUnique;
  prisma.bulkImportBatch.findMany = ORIG_PRISMA.batchFindMany;
  prisma.bulkImportBatch.update = ORIG_PRISMA.batchUpdate;
  prisma.bulkImportItem.deleteMany = ORIG_PRISMA.itemDeleteMany;
  prisma.bulkImportItem.createMany = ORIG_PRISMA.itemCreateMany;
  prisma.bulkImportItem.findMany = ORIG_PRISMA.itemFindMany;
  prisma.bulkImportItem.update = ORIG_PRISMA.itemUpdate;
  prisma.bulkImportItem.updateMany = ORIG_PRISMA.itemUpdateMany;
  prisma.bulkImportAsset.deleteMany = ORIG_PRISMA.assetDeleteMany;
  prisma.bulkImportAsset.createMany = ORIG_PRISMA.assetCreateMany;
  prisma.bulkImportAsset.create = ORIG_PRISMA.assetCreate;
  prisma.bulkImportAsset.findMany = ORIG_PRISMA.assetFindMany;
  prisma.bulkImportAsset.findFirst = ORIG_PRISMA.assetFindFirst;
  prisma.bulkImportAsset.update = ORIG_PRISMA.assetUpdate;
  prisma.category.findMany = ORIG_PRISMA.categoryFindMany;
  prisma.category.findUnique = ORIG_PRISMA.categoryFindUnique;
  prisma.category.update = ORIG_PRISMA.categoryUpdate;
  prisma.product.findMany = ORIG_PRISMA.productFindMany;
  prisma.product.findUnique = ORIG_PRISMA.productFindUnique;
  prisma.product.create = ORIG_PRISMA.productCreate;
  prisma.product.update = ORIG_PRISMA.productUpdate;
  prisma.product.count = ORIG_PRISMA.productCount;
  serverDb.getAllProducts = ORIG_PRISMA.getAllProducts;
  serverDb.getProductByIdOrSlug = ORIG_PRISMA.getProductByIdOrSlug;

  for (const id of createdStagingBatchIds) {
    const dir = path.join(STAGING_ROOT, id);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  createdStagingBatchIds.clear();
}

function makePngBuffer(width = 160, height = 160, marker = 1): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write("IHDR", 4, "ascii");
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr[16] = 8; // bit depth
  ihdr[17] = 2; // RGB
  ihdr[18] = 0;
  ihdr[19] = 0;
  ihdr[20] = 0;
  ihdr.writeUInt32BE(0, 21);

  const idatPayload = Buffer.from([0x78, 0x9c, 0x63, marker & 0xff, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01]);
  const idat = Buffer.alloc(12 + idatPayload.length);
  idat.writeUInt32BE(idatPayload.length, 0);
  idat.write("IDAT", 4, "ascii");
  idatPayload.copy(idat, 8);

  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([sig, ihdr, idat, iend]);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colRef(idx: number): string {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function buildSheetXml(rows: string[][]): string {
  const rowXml = rows
    .map((cells, rIdx) => {
      const cellsXml = cells
        .map((val, cIdx) => {
          const ref = `${colRef(cIdx)}${rIdx + 1}`;
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowXml}</sheetData></worksheet>`;
}

function buildTestXlsxBuffer(sheets: Array<{ name: string; rows: string[][] }>): Buffer {
  const files: Record<string, Uint8Array> = {};
  const sheetTags = sheets
    .map(
      (s, i) =>
        `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
    )
    .join("");
  const relTags = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("");

  files["xl/workbook.xml"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetTags}</sheets></workbook>`
  );
  files["xl/_rels/workbook.xml.rels"] = strToU8(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relTags}</Relationships>`
  );

  sheets.forEach((s, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(buildSheetXml(s.rows));
  });

  return Buffer.from(zipSync(files));
}

function installInMemoryPrisma() {
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}_${seq++}`;

  const batches = new Map<string, Record<string, unknown>>();
  const items = new Map<string, Record<string, unknown>>();
  const assets = new Map<string, Record<string, unknown>>();
  const categories = new Map<string, Record<string, unknown>>([
    ["rings", { id: "cat_rings", slug: "rings", name: "Rings", isActive: true, productCount: 5 }],
    ["earrings", { id: "cat_earrings", slug: "earrings", name: "Earrings", isActive: true, productCount: 5 }],
    ["necklaces", { id: "cat_necklaces", slug: "necklaces", name: "Necklaces & Chains", isActive: true, productCount: 3 }],
  ]);
  const products = new Map<string, Record<string, unknown>>([
    [
      "prod_existing_1",
      {
        id: "prod_existing_1",
        slug: "existing-qa-ring",
        sku: "SHR-EXISTING-001",
        name: "Existing QA Ring",
        categoryId: "cat_rings",
        categorySlug: "rings",
        price: 1500,
        originalPrice: 1800,
        stock: 10,
        status: ProductStatus.ACTIVE,
        image: "/images/demo/ring-solitaire.jpg",
        secondaryImage: null,
        gallery: ["/images/demo/ring-solitaire.jpg"],
        description: "Pre-existing QA ring",
        specifications: { metal: "925 Sterling Silver" },
      },
    ],
  ]);

  const txClient = {
    category: {
      findUnique: async ({ where }: { where: { slug?: string; id?: string } }) => {
        if (where.slug) return categories.get(where.slug) ?? null;
        return Array.from(categories.values()).find((c) => c.id === where.id) ?? null;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        for (const cat of categories.values()) {
          if (cat.id === where.id) {
            Object.assign(cat, data);
            return cat;
          }
        }
        return null;
      },
    },
    product: {
      findUnique: async ({ where }: { where: { id?: string; sku?: string; slug?: string } }) => {
        if (where.id) return products.get(where.id) ?? null;
        if (where.sku) {
          return (
            Array.from(products.values()).find(
              (p) => String(p.sku).toUpperCase() === where.sku!.toUpperCase()
            ) ?? null
          );
        }
        if (where.slug) {
          return Array.from(products.values()).find((p) => p.slug === where.slug) ?? null;
        }
        return null;
      },
      findFirst: async ({
        where,
      }: {
        where: { sku?: { equals: string; mode?: string } | string };
      }) => {
        if (where.sku) {
          const targetSku =
            typeof where.sku === "string" ? where.sku : where.sku.equals;
          return (
            Array.from(products.values()).find(
              (p) => String(p.sku).toUpperCase() === targetSku.toUpperCase()
            ) ?? null
          );
        }
        return null;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const id = nextId("prod");
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
        products.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const existing = products.get(where.id);
        if (!existing) throw new Error("Not found");
        Object.assign(existing, data, { updatedAt: new Date() });
        return existing;
      },
      count: async ({ where }: { where: { status?: ProductStatus; OR?: Array<{ categoryId?: string; categorySlug?: string }> } }) => {
        return Array.from(products.values()).filter((p) => {
          if (where.status && p.status !== where.status) return false;
          if (where.OR) {
            return where.OR.some(
              (cond) =>
                (cond.categoryId && p.categoryId === cond.categoryId) ||
                (cond.categorySlug && p.categorySlug === cond.categorySlug)
            );
          }
          return true;
        }).length;
      },
    },
    bulkImportBatch: {
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const b = batches.get(where.id);
        if (!b) throw new Error("Batch not found");
        Object.assign(b, data, { updatedAt: new Date() });
        return b;
      },
    },
    bulkImportAsset: {
      createMany: async ({ data }: { data: Array<Record<string, unknown>> }) => {
        for (const row of data) {
          const id = nextId("asset");
          assets.set(id, {
            id,
            imageIndex: null,
            width: null,
            height: null,
            uploadStatus: "STAGED",
            cloudinaryUrl: null,
            cloudinaryPublicId: null,
            uploadAdapter: null,
            uploadError: null,
            isExcluded: false,
            excludedReason: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...row,
          });
        }
        return { count: data.length };
      },
    },
    bulkImportItem: {
      deleteMany: async ({ where }: { where: { batchId: string } }) => {
        let count = 0;
        for (const [k, v] of items.entries()) {
          if (v.batchId === where.batchId) {
            items.delete(k);
            count++;
          }
        }
        return { count };
      },
      createMany: async ({ data }: { data: Array<Record<string, unknown>> }) => {
        for (const row of data) {
          const id = nextId("item");
          items.set(id, {
            id,
            categorySlug: null,
            seoTitle: null,
            seoDescription: null,
            verificationNotes: null,
            mainImageRef: null,
            galleryImageRefs: [],
            matchedMainAssetId: null,
            matchedGalleryIds: [],
            candidateAssetIds: [],
            matchConfidence: null,
            status: "PENDING",
            skip: false,
            allowUpdateExisting: false,
            validationErrors: [],
            validationWarnings: [],
            createdProductId: null,
            importAction: null,
            importError: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...row,
          });
        }
        return { count: data.length };
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const rec = items.get(where.id);
        if (!rec) throw new Error("Item not found");
        Object.assign(rec, data, { updatedAt: new Date() });
        return rec;
      },
    },
  };

  prisma.$transaction = (async (fn: (tx: typeof txClient) => Promise<unknown>) =>
    fn(txClient)) as unknown as typeof prisma.$transaction;

  prisma.bulkImportBatch.create = (async ({ data }: { data: Record<string, unknown> }) => {
    const id = nextId("batch");
    createdStagingBatchIds.add(id);
    const rec: Record<string, unknown> = {
      id,
      catalogueFilename: data.catalogueFilename ?? "Untitled Catalogue",
      imageArchiveName: null,
      status: data.status ?? "UPLOADED",
      importMode: data.importMode ?? "CREATE_ONLY",
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      skippedRows: 0,
      importedRows: 0,
      failedRows: 0,
      createdByUserId: data.createdByUserId,
      createdByEmail: data.createdByEmail,
      columnMappingJson: null,
      summaryJson: null,
      errorMessage: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    batches.set(id, rec);
    return rec;
  }) as unknown as typeof prisma.bulkImportBatch.create;

  prisma.bulkImportBatch.findUnique = (async ({
    where,
    include,
  }: {
    where: { id: string };
    include?: {
      items?: { where?: { status?: string; skip?: boolean }; take?: number };
      assets?: boolean | object;
    };
  }) => {
    const b = batches.get(where.id);
    if (!b) return null;
    const out: Record<string, unknown> = { ...b };
    if (include?.items) {
      let rows = Array.from(items.values())
        .filter((it) => it.batchId === where.id)
        .sort((a, c) => Number(a.rowNumber) - Number(c.rowNumber));
      if (include.items.where?.status) {
        rows = rows.filter((it) => it.status === include.items!.where!.status);
      }
      if (include.items.where?.skip !== undefined) {
        rows = rows.filter((it) => it.skip === include.items!.where!.skip);
      }
      if (typeof include.items.take === "number") {
        rows = rows.slice(0, include.items.take);
      }
      out.items = rows;
    }
    if (include?.assets) {
      out.assets = Array.from(assets.values())
        .filter((a) => a.batchId === where.id)
        .sort((a, c) => String(a.originalFilename).localeCompare(String(c.originalFilename)));
    }
    return out;
  }) as unknown as typeof prisma.bulkImportBatch.findUnique;

  prisma.bulkImportBatch.findMany = (async () =>
    Array.from(batches.values())) as unknown as typeof prisma.bulkImportBatch.findMany;

  prisma.bulkImportBatch.update = (async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const b = batches.get(where.id);
    if (!b) throw new Error("Batch not found");
    Object.assign(b, data, { updatedAt: new Date() });
    return b;
  }) as unknown as typeof prisma.bulkImportBatch.update;

  prisma.bulkImportItem.deleteMany = (async ({ where }: { where: { batchId: string } }) => {
    let count = 0;
    for (const [k, v] of items.entries()) {
      if (v.batchId === where.batchId) {
        items.delete(k);
        count++;
      }
    }
    return { count };
  }) as unknown as typeof prisma.bulkImportItem.deleteMany;

  prisma.bulkImportItem.createMany = (async ({ data }: { data: Array<Record<string, unknown>> }) => {
    for (const row of data) {
      const id = nextId("item");
      items.set(id, {
        id,
        categorySlug: null,
        seoTitle: null,
        seoDescription: null,
        verificationNotes: null,
        mainImageRef: null,
        galleryImageRefs: [],
        matchedMainAssetId: null,
        matchedGalleryIds: [],
        candidateAssetIds: [],
        matchConfidence: null,
        status: "PENDING",
        skip: false,
        allowUpdateExisting: false,
        validationErrors: [],
        validationWarnings: [],
        createdProductId: null,
        importAction: null,
        importError: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...row,
      });
    }
    return { count: data.length };
  }) as unknown as typeof prisma.bulkImportItem.createMany;

  prisma.bulkImportItem.findMany = (async ({ where }: { where: { batchId: string } }) =>
    Array.from(items.values()).filter((it) => it.batchId === where.batchId)) as unknown as typeof prisma.bulkImportItem.findMany;

  prisma.bulkImportItem.update = (async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const rec = items.get(where.id);
    if (!rec) throw new Error("Item not found");
    Object.assign(rec, data, { updatedAt: new Date() });
    return rec;
  }) as unknown as typeof prisma.bulkImportItem.update;

  prisma.bulkImportItem.updateMany = (async ({
    where,
    data,
  }: {
    where: { batchId: string; status?: string; id?: { in: string[] } };
    data: Record<string, unknown>;
  }) => {
    let count = 0;
    for (const it of items.values()) {
      if (it.batchId !== where.batchId) continue;
      if (where.status && it.status !== where.status) continue;
      if (where.id?.in && !where.id.in.includes(String(it.id))) continue;
      Object.assign(it, data, { updatedAt: new Date() });
      count++;
    }
    return { count };
  }) as unknown as typeof prisma.bulkImportItem.updateMany;

  prisma.bulkImportAsset.deleteMany = (async ({ where }: { where: { batchId: string } }) => {
    let count = 0;
    for (const [k, v] of assets.entries()) {
      if (v.batchId === where.batchId) {
        assets.delete(k);
        count++;
      }
    }
    return { count };
  }) as unknown as typeof prisma.bulkImportAsset.deleteMany;

  prisma.bulkImportAsset.findMany = (async ({ where }: { where: { batchId: string } }) =>
    Array.from(assets.values()).filter((a) => a.batchId === where.batchId)) as unknown as typeof prisma.bulkImportAsset.findMany;

  prisma.bulkImportAsset.findFirst = (async ({ where }: { where: { id: string; batchId: string } }) =>
    Array.from(assets.values()).find((a) => a.id === where.id && a.batchId === where.batchId) ??
    null) as unknown as typeof prisma.bulkImportAsset.findFirst;

  prisma.bulkImportAsset.create = (async ({ data }: { data: Record<string, unknown> }) => {
    const id = nextId("asset");
    const rec = {
      id,
      imageIndex: null,
      width: null,
      height: null,
      uploadStatus: "STAGED",
      cloudinaryUrl: null,
      cloudinaryPublicId: null,
      uploadAdapter: null,
      uploadError: null,
      isExcluded: false,
      excludedReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    };
    assets.set(id, rec);
    return rec;
  }) as unknown as typeof prisma.bulkImportAsset.create;

  prisma.bulkImportAsset.update = (async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const rec = assets.get(where.id);
    if (!rec) throw new Error("Asset not found");
    Object.assign(rec, data, { updatedAt: new Date() });
    return rec;
  }) as unknown as typeof prisma.bulkImportAsset.update;

  prisma.category.findMany = (async () =>
    Array.from(categories.values())) as unknown as typeof prisma.category.findMany;
  prisma.category.findUnique = txClient.category.findUnique as unknown as typeof prisma.category.findUnique;
  prisma.category.update = txClient.category.update as unknown as typeof prisma.category.update;

  prisma.product.findMany = (async ({
    where,
  }: {
    where?: {
      sku?: { in: string[] };
      OR?: Array<{ sku?: { equals: string; mode?: string } }>;
    };
  } = {}) => {
    const all = Array.from(products.values());
    if (where?.sku?.in) {
      const upper = new Set(where.sku.in.map((s) => s.toUpperCase()));
      return all.filter((p) => upper.has(String(p.sku).toUpperCase()));
    }
    if (where?.OR) {
      const upper = new Set(
        where.OR.map((c) => c.sku?.equals?.toUpperCase() ?? "").filter(Boolean)
      );
      return all.filter((p) => upper.has(String(p.sku).toUpperCase()));
    }
    return all;
  }) as unknown as typeof prisma.product.findMany;

  prisma.product.findUnique = txClient.product.findUnique as unknown as typeof prisma.product.findUnique;
  prisma.product.create = txClient.product.create as unknown as typeof prisma.product.create;
  prisma.product.update = txClient.product.update as unknown as typeof prisma.product.update;
  prisma.product.count = txClient.product.count as unknown as typeof prisma.product.count;

  return { batches, items, assets, categories, products };
}

function mockAdminSession(role: "ADMIN" | "STAFF", email: string, tokenId: string) {
  prisma.adminSession.findUnique = (async () => ({
    id: "sess_bulk_test",
    tokenId,
    userId: `usr_${role.toLowerCase()}`,
    expiresAt: new Date(Date.now() + 3600_000),
    revokedAt: null,
    user: {
      id: `usr_${role.toLowerCase()}`,
      name: `Test ${role}`,
      email,
      role,
      phone: "9876543210",
      createdAt: new Date(),
    },
  })) as unknown as typeof prisma.adminSession.findUnique;

  prisma.adminSession.updateMany = (async () => ({ count: 1 })) as unknown as typeof prisma.adminSession.updateMany;
}

describe("SHRIVI Bulk Product Import System (All 19 Scenarios)", () => {
  afterEach(() => {
    restoreEnvAndMocks();
  });

  it("1. parses valid Excel catalogue (`Product Catalogue` + `Image Index`) with INR prices cleanly", () => {
    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Product Name", "Category", "Description", "Selling Price (INR)", "Main Image #", "Gallery Image #s", "Image File(s)"],
          ["SHR-RING-01", "Celestial Vine Ring", "Rings", "Elegant handcrafted piece.", "₹1,499", "1", "2", ""],
        ],
      },
      {
        name: "Image Index",
        rows: [
          ["#", "File Name", "Catalog Use", "Visual Identification"],
          ["1", "ring-main.png", "Product main", "Solitaire style band"],
          ["35", "file_00000000e8288211b2ebc0ddb55e4d52.png", "Exclude (Poster)", "Storefront poster card"],
        ],
      },
    ]);

    const parsed = parseExcelCatalogueBuffer(xlsx);
    assert.equal(parsed.rows.length, 1);
    assert.equal(parsed.rows[0].sku, "SHR-RING-01");
    assert.equal(parsed.rows[0].price, 1499);
    assert.equal(parsed.rows[0].mainImageNumber, 1);
    assert.deepEqual(parsed.rows[0].galleryImageNumbers, [2]);
    assert.equal(parsed.imageIndex.length, 2);
  });

  it("2. rejects missing required spreadsheet columns cleanly", () => {
    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Title Only", "Notes"],
          ["SHR-001", "Bracelet", "Missing price and category headers"],
        ],
      },
    ]);

    assert.throws(() => parseExcelCatalogueBuffer(xlsx), /Missing required/i);
  });

  it("3 & 4. rejects missing product name and invalid selling prices (ranges, negative, zero, text)", () => {
    assert.equal(parseSellingPriceInr("₹499").price, 499);
    assert.notEqual(parseSellingPriceInr("₹499–₹699").error, null);
    assert.notEqual(parseSellingPriceInr("-500").error, null);
    assert.notEqual(parseSellingPriceInr("0").error, null);
    assert.notEqual(parseSellingPriceInr("TBD").error, null);
    assert.notEqual(parseSellingPriceInr("").error, null);
  });

  it("4b, 5, 6, 7 & 9. validates missing name, invalid range price, duplicate batch SKU, CREATE_ONLY existing SKU conflict, missing main image, and ambiguous multiple SKU matches", async () => {
    installInMemoryPrisma();
    const batch = await BulkImportService.createBatch(
      { userId: "admin_1", email: "admin@shrivi.test" },
      { catalogueFilename: "test.xlsx", importMode: "CREATE_ONLY" }
    );

    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Product Name", "Category", "Description", "Selling Price (INR)", "Main Image #", "Image File(s)"],
          ["SHR-BAD-NAME", "", "rings", "Missing name", "1299", "1", ""],
          ["SHR-BAD-PRICE", "Range Price Item", "rings", "Range not numeric", "₹499–₹699", "1", ""],
          ["SHR-DUP-01", "Dup Row A", "rings", "First", "1099", "1", ""],
          ["SHR-DUP-01", "Dup Row B", "rings", "Second", "1199", "1", ""],
          ["SHR-EXISTING-001", "Existing SKU Test", "rings", "Conflicts in CREATE_ONLY", "1599", "1", ""],
          ["SHR-NO-IMG", "No Image Piece", "rings", "No matching image", "1399", "999", ""],
          ["SHR-AMBIG-01", "Ambiguous Ring", "rings", "Two matching SKU files", "1899", "", ""],
        ],
      },
    ]);

    await BulkImportService.ingestCatalogueWorkbook(batch.id, { filename: "test.xlsx", buffer: xlsx });
    const detail = await BulkImportService.ingestImagesFromZipOrFiles(batch.id, {
      imageFiles: [
        { filename: "1.png", buffer: makePngBuffer(120, 120, 1) },
        { filename: "SHR-AMBIG-01-front.png", buffer: makePngBuffer(120, 120, 2) },
        { filename: "SHR-AMBIG-01-side.png", buffer: makePngBuffer(120, 120, 3) },
      ],
    });
    if (!detail?.items || !detail?.assets) throw new Error("Expected batch detail");

    const itemsByRow = new Map<number, BulkImportItemDto>(
      detail.items.map((it: BulkImportItemDto) => [it.rowNumber, it])
    );
    assert.ok(itemsByRow.get(2)!.validationErrors.some((e: string) => /name/i.test(e)));
    assert.ok(itemsByRow.get(3)!.validationErrors.some((e: string) => /price/i.test(e)));
    assert.ok(itemsByRow.get(4)!.validationErrors.some((e: string) => /duplicate sku/i.test(e)));
    assert.ok(itemsByRow.get(5)!.validationErrors.some((e: string) => /duplicate sku/i.test(e)));
    assert.ok(itemsByRow.get(6)!.validationErrors.some((e: string) => /already exists/i.test(e)));
    assert.ok(itemsByRow.get(7)!.validationErrors.some((e: string) => /image/i.test(e)));

    const ambigItem = itemsByRow.get(8)!;
    assert.equal(ambigItem.matchConfidence, "AMBIGUOUS");
    assert.equal(ambigItem.candidateAssetIds.length, 2);
    assert.ok(ambigItem.validationErrors.some((e: string) => /multiple/i.test(e)));
  });

  it("8. rejects invalid image formats (.exe, SVG XSS, and corrupted bytes)", () => {
    assert.throws(
      () => inspectImageBuffer(Buffer.from("MZ\x90\x00not-an-image"), "malware.exe"),
      /disallowed|unsupported|valid/i
    );
    assert.throws(
      () => inspectImageBuffer(Buffer.from("<svg><script>alert(1)</script></svg>"), "xss.svg"),
      /disallowed|unsupported|valid/i
    );
    assert.throws(
      () => inspectImageBuffer(Buffer.from("NOT_A_REAL_PNG_FILE_CONTENT"), "fake.png"),
      /corrupted|not a valid|valid JPEG, PNG, or WebP|unsupported/i
    );
  });

  it("10 & 11. blocks ZIP path traversal (`../`) and enforces uncompressed ZIP bomb limit", () => {
    const traversalZip = Buffer.from(
      zipSync({
        "../evil.png": makePngBuffer(100, 100, 9),
        "safe/good.png": makePngBuffer(120, 120, 10),
      })
    );
    assert.throws(
      () => extractSafeImagesFromZip(traversalZip),
      /unsafe path traversal/i
    );

    // Oversized ZIP payload (> 220 MB compressed header check or uncompressed size cap via huge buffer > 5 MB single limit)
    const oversizedBuf = Buffer.concat([
      makePngBuffer(120, 120, 11),
      Buffer.alloc(5 * 1024 * 1024 + 50, 0xaa),
    ]);
    const bigZip = Buffer.from(zipSync({ "too-big.png": oversizedBuf }, { level: 9 }));
    assert.throws(() => extractSafeImagesFromZip(bigZip), /exceeds the 5 MB/i);
  });

  it("12. automatically excludes Image #35 poster (`file_00000000e8288211b2ebc0ddb55e4d52.png`) and never matches it to products", async () => {
    const directCheck = isExcludedPosterAsset(
      "file_00000000e8288211b2ebc0ddb55e4d52.png",
      35,
      null,
      null
    );
    assert.equal(directCheck.excluded, true);

    installInMemoryPrisma();
    const batch = await BulkImportService.createBatch(
      { userId: "admin_1", email: "admin@shrivi.test" },
      { catalogueFilename: "poster.xlsx" }
    );
    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Product Name", "Category", "Description", "Selling Price (INR)", "Main Image #"],
          ["SHR-POSTER-01", "Poster Ref Item", "rings", "Refers #35", "999", "35"],
        ],
      },
      {
        name: "Image Index",
        rows: [
          ["#", "File Name", "Catalog Use"],
          ["35", "file_00000000e8288211b2ebc0ddb55e4d52.png", "Exclude - business poster"],
        ],
      },
    ]);
    await BulkImportService.ingestCatalogueWorkbook(batch.id, { filename: "poster.xlsx", buffer: xlsx });
    const detail = await BulkImportService.ingestImagesFromZipOrFiles(batch.id, {
      imageFiles: [{ filename: "file_00000000e8288211b2ebc0ddb55e4d52.png", buffer: makePngBuffer(120, 120, 21) }],
    });
    if (!detail?.items || !detail?.assets) throw new Error("Expected batch detail");

    assert.equal(detail.assets[0].isExcluded, true);
    assert.equal(detail.items[0].matchedMainAssetId, null);
    assert.ok(detail.items[0].validationErrors.some((e: string) => /excluded/i.test(e)));
  });

  it("13 & 14. denies unauthenticated (401) and non-admin STAFF (403) requests to bulk import APIs", async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    assert.equal(hasPermission("admin", "products:import"), true);
    assert.equal(hasPermission("staff", "products:import"), false);

    // Unauthenticated
    const unauthRes = await batchesGet(
      new Request("https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches")
    );
    assert.equal(unauthRes.status, 401);

    // STAFF role (admin-session signed with staff role)
    const staffIssued = generateAdminToken({
      id: "usr_staff",
      name: "Test Staff",
      email: "staff@shrivi.test",
      role: "staff",
      passwordHash: "hash",
      createdAt: new Date().toISOString(),
    });
    mockAdminSession("STAFF", "staff@shrivi.test", staffIssued.tokenId);
    const staffRes = await batchesPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${staffIssued.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      })
    );
    assert.equal(staffRes.status, 403);

    // Customer token rejected
    const custJwt = generateToken({
      id: "usr_cust",
      name: "Test Customer",
      email: "cust@shrivi.test",
      role: "customer",
      passwordHash: "hash",
      createdAt: new Date().toISOString(),
    });
    const custRes = await batchesGet(
      new Request("https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches", {
        headers: { Authorization: `Bearer ${custJwt}` },
      })
    );
    assert.equal(custRes.status, 403);

    // Admin token permitted
    const adminIssued = generateAdminToken({
      id: "usr_admin",
      name: "Test Admin",
      email: "admin@shrivi.test",
      role: "admin",
      passwordHash: "hash",
      createdAt: new Date().toISOString(),
    });
    mockAdminSession("ADMIN", "admin@shrivi.test", adminIssued.tokenId);
    installInMemoryPrisma();
    const okRes = await batchesGet(
      new Request("https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches", {
        headers: { Authorization: `Bearer ${adminIssued.token}` },
      })
    );
    assert.equal(okRes.status, 200);
  });

  it("15, 16, 17 & 18. creates DRAFT products with neutral specs, supports idempotent execute, handles partial failure + retry cleanly", async () => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo_cloud";
    process.env.CLOUDINARY_API_KEY = "demo_key";
    process.env.CLOUDINARY_API_SECRET = "demo_secret";

    const db = installInMemoryPrisma();
    const actor = { userId: "admin_1", email: "admin@shrivi.test" };
    const batch = await BulkImportService.createBatch(actor, { catalogueFilename: "full-run.xlsx" });

    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Product Name", "Category", "Description", "Selling Price (INR)", "SEO Title", "Main Image #"],
          ["SHR-NEW-101", "Pearl Glow Studs", "earrings", "Hand-finished silver look studs.", "₹1,299", "Pearl Glow Studs | SHRIVI", "1"],
          ["SHR-NEW-102", "Kundan Drop Chain", "necklaces", "Classic festive drop pendant chain.", "1999", "Kundan Drop Chain | SHRIVI", "2"],
        ],
      },
      {
        name: "Image Index",
        rows: [
          ["#", "File Name"],
          ["1", "studs-101.png"],
          ["2", "chain-102.png"],
        ],
      },
    ]);

    await BulkImportService.ingestCatalogueWorkbook(batch.id, { filename: "full-run.xlsx", buffer: xlsx });
    await BulkImportService.ingestImagesFromZipOrFiles(batch.id, {
      zipBuffer: Buffer.from(
        zipSync({
          "studs-101.png": makePngBuffer(180, 180, 31),
          "chain-102.png": makePngBuffer(180, 180, 32),
        })
      ),
    });

    // Fail the 2nd item's image upload transiently to trigger PARTIALLY_COMPLETED
    let callCount = 0;
    const partialFetch: typeof fetch = async () => {
      callCount += 1;
      if (callCount === 1) {
        return new Response(
          JSON.stringify({
            secure_url: "https://res.cloudinary.com/demo_cloud/image/upload/v1/shrivi/products/SHR-NEW-101/studs.png",
            public_id: "shrivi/products/SHR-NEW-101/studs",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ error: { message: "Temporary upstream failure" } }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    };

    const partialResult = (await BulkImportService.executeBatchChunk(batch.id, actor, {
      confirm: true,
      chunkSize: 10,
      fetchFn: partialFetch,
    }))!;
    assert.equal(partialResult.batch.status, "PARTIALLY_COMPLETED");
    assert.equal(partialResult.batch.importedRows, 1);
    assert.equal(partialResult.batch.failedRows, 1);

    // Verify product 1 was created strictly as DRAFT with stock=0 and neutral specs (NO 925 silver)
    const prod1 = Array.from(db.products.values()).find((p) => p.sku === "SHR-NEW-101")!;
    assert.ok(prod1);
    assert.equal(prod1.status, ProductStatus.DRAFT);
    assert.equal(prod1.stock, 0);
    assert.equal(prod1.matchSilverPrice, false);
    const specs1 = prod1.specifications as Record<string, unknown>;
    assert.equal(specs1.metal, undefined);
    assert.equal(specs1.purity, undefined);
    assert.equal(specs1.weight, undefined);
    assert.equal(specs1.seoTitle, "Pearl Glow Studs | SHRIVI");

    // Public DTO helper must NOT fabricate 925 Sterling Silver on neutral bulk-imported specs
    const pubDto = toPublicProductDto({
      id: String(prod1.id),
      slug: String(prod1.slug),
      name: String(prod1.name),
      category: String(prod1.categorySlug),
      price: Number(prod1.price),
      originalPrice: Number(prod1.originalPrice),
      stock: Number(prod1.stock),
      sku: String(prod1.sku),
      image: String(prod1.image),
      gallery: prod1.gallery as string[],
      description: String(prod1.description),
      specifications: specs1 as Product["specifications"],
      finishOptions: ["Silver"],
      sizeOptions: [],
      status: "draft",
      rating: 4.8,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    assert.equal(pubDto.specifications.metal, undefined);

    // Retry failed upload and assert idempotency (total created new products remains 2)
    const successFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          secure_url: "https://res.cloudinary.com/demo_cloud/image/upload/v1/shrivi/products/SHR-NEW-102/chain.png",
          public_id: "shrivi/products/SHR-NEW-102/chain",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const retryResult = (await BulkImportService.retryFailedItems(batch.id, actor, {
      chunkSize: 10,
      fetchFn: successFetch,
    }))!;
    assert.equal(retryResult.batch.status, "COMPLETED");
    assert.equal(retryResult.batch.importedRows, 2);
    assert.equal(retryResult.batch.failedRows, 0);

    // Re-executing does NOT create duplicate products
    const idempotentResult = (await BulkImportService.executeBatchChunk(batch.id, actor, {
      confirm: true,
      chunkSize: 10,
      fetchFn: successFetch,
    }))!;
    assert.equal(idempotentResult.batch.importedRows, 2);
    assert.equal(db.products.size, 3); // 1 pre-existing + 2 imported
  });

  it("19. keeps DRAFT bulk-imported products hidden from public storefront and blocks ordering them", async () => {
    const draftProduct: Product = {
      id: "prod_draft_1",
      slug: "draft-imported-earrings",
      name: "Draft Imported Earrings",
      category: "earrings",
      price: 1299,
      originalPrice: 1299,
      stock: 0,
      sku: "SHR-DRAFT-99",
      image: "https://res.cloudinary.com/demo/image/upload/v1/draft.png",
      gallery: ["https://res.cloudinary.com/demo/image/upload/v1/draft.png"],
      description: "Imported awaiting review",
      specifications: {},
      finishOptions: ["Silver"],
      sizeOptions: ["One Size"],
      status: "draft",
      rating: 0,
      reviewCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    serverDb.getAllProducts = async (filter) => {
      if (filter?.status === "active") return [];
      return [draftProduct];
    };
    serverDb.getProductByIdOrSlug = async (idOrSlug) =>
      idOrSlug === draftProduct.id || idOrSlug === draftProduct.slug ? draftProduct : null;

    // Public list request must NOT return DRAFT products
    const listRes = await publicProductsGet(
      new Request("https://shrivi.bringx.bond/api/v1/products")
    );
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.data.length, 0);

    // Public single product request for DRAFT returns 401 (blocked from public storefront)
    const detailRes = await publicProductDetailGet(
      new Request(`https://shrivi.bringx.bond/api/v1/products/${draftProduct.slug}`),
      { params: Promise.resolve({ id: draftProduct.slug }) }
    );
    assert.equal(detailRes.status, 401);

    // Checkout / OrderService rejects DRAFT product cleanly
    prisma.$transaction = (async (
      fn: (tx: {
        silverRateConfig: { findUnique: () => Promise<null> };
        product: { findFirst: () => Promise<Record<string, unknown>> };
      }) => Promise<unknown>
    ) =>
      fn({
        silverRateConfig: { findUnique: async () => null },
        product: {
          findFirst: async () => ({
            id: draftProduct.id,
            name: draftProduct.name,
            slug: draftProduct.slug,
            sku: draftProduct.sku,
            price: draftProduct.price,
            originalPrice: draftProduct.originalPrice,
            defaultPrice: draftProduct.price,
            matchSilverPrice: false,
            referenceSilverRate: null,
            stock: 0,
            status: ProductStatus.DRAFT,
            image: draftProduct.image,
            categorySlug: draftProduct.category,
            finishOptions: draftProduct.finishOptions,
            sizeOptions: draftProduct.sizeOptions ?? [],
          }),
        },
      })) as unknown as typeof prisma.$transaction;

    const orderRes = await OrderService.createOrder({
      customer: {
        name: "Test Buyer",
        email: "buyer@shrivi.test",
        phone: "9876543210",
      },
      shippingAddress: {
        name: "Test Buyer",
        phone: "9876543210",
        street: "42B Linking Road, Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050",
        country: "India",
      },
      paymentMethod: "COD",
      items: [{ productId: draftProduct.id, quantity: 1 }],
    });
    assert.equal(orderRes.order, undefined);
    assert.match(orderRes.error || "", /not currently available/i);
  });

  it("20. registers direct-to-Cloudinary assets statelessly (zero /tmp dependency for previews & execution) while preserving Image #35 exclusion", async () => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.CLOUDINARY_CLOUD_NAME = "testcloud";
    process.env.CLOUDINARY_API_KEY = "1234567890";
    process.env.CLOUDINARY_API_SECRET = "test_cloudinary_secret_for_unit_tests";

    const mem = installInMemoryPrisma();
    const adminIssued = generateAdminToken({
      id: "usr_admin",
      name: "Test ADMIN",
      email: "admin@shrivi.com",
      role: "admin",
      passwordHash: "hash",
      createdAt: new Date().toISOString(),
    });
    mockAdminSession("ADMIN", "admin@shrivi.com", adminIssued.tokenId);
    const adminToken = adminIssued.token;

    const batch = await BulkImportService.createBatch(
      { userId: "usr_admin", email: "admin@shrivi.com" },
      { catalogueFilename: "direct-cloud.xlsx" }
    );
    const xlsx = buildTestXlsxBuffer([
      {
        name: "Product Catalogue",
        rows: [
          ["SKU", "Product Name", "Category", "Description", "Selling Price (INR)", "Main Image #", "Gallery Image #s", "Image File(s)"],
          ["SHR-CLD-01", "Direct Cloud Ring", "Rings", "Cloud stored product.", "₹2,499", "1", "", ""],
        ],
      },
      {
        name: "Image Index",
        rows: [
          ["Image #", "Filename", "Visual Identification", "Catalog Use"],
          ["1", "ring_cloud.png", "Ring photo", "Include"],
          ["35", "file_00000000e8288211b2ebc0ddb55e4d52.png", "Shop counter poster", "Exclude"],
        ],
      },
    ]);
    await BulkImportService.ingestCatalogueWorkbook(batch.id, {
      filename: "direct-cloud.xlsx",
      buffer: xlsx,
    });

    const signed = signCloudinaryUpload({
      folder: "shrivi/products",
      userId: "usr_admin",
    });
    const version = 1796720001;
    const publicId = "shrivi/products/ring_cloud_abc123";
    const assetSig = crypto
      .createHash("sha1")
      .update(`public_id=${publicId}&version=${version}${process.env.CLOUDINARY_API_SECRET}`)
      .digest("hex");
    const secureUrl = `https://res.cloudinary.com/testcloud/image/upload/v${version}/${publicId}.png`;

    // Tampered signature must fail cleanly
    const badRes = await registerAssetsPost(
      new Request(`https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches/${batch.id}/assets/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          archiveName: "Shrivi product Images.zip",
          assets: [
            {
              originalFilename: "ring_cloud.png",
              folder: "shrivi/products",
              publicId,
              version,
              signature: "0".repeat(40),
              resourceType: "image",
              secureUrl,
              format: "png",
              bytes: 2048000,
              uploadGrantToken: signed.uploadGrantToken,
            },
          ],
        }),
      }),
      { params: Promise.resolve({ id: batch.id }) }
    );
    assert.equal(badRes.status, 400);

    // Valid Cloudinary response + excluded Image #35 poster (no Cloudinary upload needed for #35)
    const okRes = await registerAssetsPost(
      new Request(`https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches/${batch.id}/assets/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          archiveName: "Shrivi product Images.zip",
          assets: [
            {
              originalFilename: "ring_cloud.png",
              width: 1024,
              height: 1024,
              sha256: "a".repeat(64),
              folder: "shrivi/products",
              publicId,
              version,
              signature: assetSig,
              resourceType: "image",
              secureUrl,
              format: "png",
              bytes: 2048000,
              uploadGrantToken: signed.uploadGrantToken,
            },
            {
              originalFilename: "file_00000000e8288211b2ebc0ddb55e4d52.png",
              excludedOnly: true,
              mimeType: "image/png",
              byteSize: 3122640,
              width: 1024,
              height: 1536,
              sha256: "b".repeat(64),
            },
          ],
        }),
      }),
      { params: Promise.resolve({ id: batch.id }) }
    );
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.data.batch.imagesReadyCount, 1);
    const usableAsset = okJson.data.assets.find((a: { originalFilename: string }) => a.originalFilename === "ring_cloud.png");
    const excludedAsset = okJson.data.assets.find((a: { originalFilename: string }) => a.originalFilename === "file_00000000e8288211b2ebc0ddb55e4d52.png");
    assert.equal(usableAsset.uploadStatus, "UPLOADED_CLOUDINARY");
    assert.equal(usableAsset.previewUrl, secureUrl);
    assert.equal(excludedAsset.isExcluded, true);
    assert.equal(excludedAsset.uploadStatus, "EXCLUDED");

    // Re-registering the same Cloudinary assets + Image #35 on retry must deduplicate without creating duplicates
    const dupRes = await registerAssetsPost(
      new Request(`https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches/${batch.id}/assets/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          archiveName: "Shrivi product Images.zip",
          assets: [
            {
              originalFilename: "ring_cloud.png",
              width: 1024,
              height: 1024,
              sha256: "a".repeat(64),
              folder: "shrivi/products",
              publicId,
              version,
              signature: assetSig,
              resourceType: "image",
              secureUrl,
              format: "png",
              bytes: 2048000,
              uploadGrantToken: signed.uploadGrantToken,
            },
            {
              originalFilename: "file_00000000e8288211b2ebc0ddb55e4d52.png",
              excludedOnly: true,
              mimeType: "image/png",
              byteSize: 3122640,
              width: 1024,
              height: 1536,
              sha256: "b".repeat(64),
            },
          ],
        }),
      }),
      { params: Promise.resolve({ id: batch.id }) }
    );
    assert.equal(dupRes.status, 200);
    const dupJson = await dupRes.json();
    assert.equal(dupJson.data.registrationStats.registeredCount, 0);
    assert.equal(dupJson.data.registrationStats.deduplicatedCount, 2);
    assert.equal(dupJson.data.assets.length, 2);

    // Verify zero /tmp files were written for this batch!
    const stagingDir = path.join(STAGING_ROOT, batch.id);
    assert.equal(fs.existsSync(stagingDir), false);

    // Preview route redirects directly to Cloudinary without touching /tmp
    const previewRes = await previewAssetGet(
      new Request(`https://shrivi.bringx.bond/api/v1/admin/bulk-import/batches/${batch.id}/assets/${usableAsset.id}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      { params: Promise.resolve({ id: batch.id, assetId: usableAsset.id }) }
    );
    assert.equal(previewRes.status, 302);
    assert.equal(previewRes.headers.get("location"), secureUrl);

    // Chunked draft import succeeds with zero fetch calls and zero /tmp files
    let fetchCount = 0;
    const execDetail = await BulkImportService.executeBatchChunk(
      batch.id,
      { userId: "usr_admin", email: "admin@shrivi.com" },
      {
        confirm: true,
        mode: "CREATE_ONLY",
        fetchFn: (async () => {
          fetchCount += 1;
          throw new Error("Should not hit network during deduplicated Cloudinary execute");
        }) as typeof fetch,
      }
    );
    assert.equal(fetchCount, 0);
    assert.equal(execDetail?.batch.importedRows, 1);
    const createdProd = Array.from(mem.products.values()).find((p) => p.sku === "SHR-CLD-01");
    assert.ok(createdProd);
    assert.equal(createdProd.status, ProductStatus.DRAFT);
    assert.equal(createdProd.price, 2499);
    assert.equal(createdProd.image, secureUrl);
  });
});
