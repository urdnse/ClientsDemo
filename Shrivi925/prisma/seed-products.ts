/**
 * SHRIVI Local QA Demo Product Import Script (Idempotent & Non-Destructive)
 *
 * Protected by strict local QA DB identity guard (127.0.0.1:5432 / shrivi_qa_test / shrivi_qa).
 * Imports the 26 demo products from src/data/products.ts into local QA PostgreSQL
 * without overwriting live owner-managed data or connecting to production Neon.
 *
 * Run via: node --env-file=.env.local prisma/seed-products.ts
 */

import fs from "fs";
import path from "path";
import vm from "vm";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import ts from "typescript";
import { PrismaClient, ProductStatus } from "@prisma/client";
import type { Product as StorefrontProduct } from "../src/types";
import { assertSafeDatabaseIdentity } from "./db-safety-guard.mjs";

const require = createRequire(import.meta.url);
const prisma = new PrismaClient();

function loadStorefrontProducts(): StorefrontProduct[] {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const imagesPath = path.join(rootDir, "src/data/images.ts");
  const productsPath = path.join(rootDir, "src/data/products.ts");

  const transpile = (filePath: string) => {
    const source = fs.readFileSync(filePath, "utf8");
    return ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    }).outputText;
  };

  const imagesModule: { exports: Record<string, unknown> } = { exports: {} };
  vm.runInNewContext(transpile(imagesPath), {
    exports: imagesModule.exports,
    module: imagesModule,
    require,
  });

  const productsModule: { exports: { PRODUCTS?: StorefrontProduct[] } } = { exports: {} };
  const customRequire = (specifier: string) => {
    if (specifier === "./images") return imagesModule.exports;
    if (specifier === "@/types") return {};
    return require(specifier);
  };

  vm.runInNewContext(transpile(productsPath), {
    exports: productsModule.exports,
    module: productsModule,
    require: customRequire,
  });

  if (!Array.isArray(productsModule.exports.PRODUCTS)) {
    throw new Error("Failed to load PRODUCTS array from src/data/products.ts");
  }

  return productsModule.exports.PRODUCTS;
}

function buildDeterministicSku(product: StorefrontProduct): string {
  const catCode = product.category.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase();
  const numPart = product.id.replace(/[^0-9]/g, "").padStart(3, "0");
  return `SHR-${catCode}-${numPart}`;
}

function validateCatalog(products: StorefrontProduct[]): void {
  if (products.length === 0) {
    throw new Error("Catalog in src/data/products.ts is empty.");
  }

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenSkus = new Set<string>();

  for (const p of products) {
    if (!p.id?.trim() || !p.slug?.trim() || !p.name?.trim() || !p.category?.trim()) {
      throw new Error(`Product missing required identifier/category fields: ${JSON.stringify(p)}`);
    }
    if (!Number.isInteger(p.illustrativeAmount) || p.illustrativeAmount <= 0) {
      throw new Error(`Invalid price for product ${p.slug}: ${p.illustrativeAmount}`);
    }
    if (!p.image?.trim() || !p.description?.trim()) {
      throw new Error(`Product ${p.slug} missing required image or description.`);
    }

    const sku = buildDeterministicSku(p);
    if (seenIds.has(p.id)) throw new Error(`Duplicate product id detected: ${p.id}`);
    if (seenSlugs.has(p.slug)) throw new Error(`Duplicate product slug detected: ${p.slug}`);
    if (seenSkus.has(sku)) throw new Error(`Duplicate generated SKU detected: ${sku}`);

    seenIds.add(p.id);
    seenSlugs.add(p.slug);
    seenSkus.add(sku);
  }
}

async function ensureRequiredCategories(requiredSlugs: Set<string>): Promise<Map<string, string>> {
  // Ensure the `kids` category referenced by shr-011 exists without overwriting existing rows
  if (requiredSlugs.has("kids")) {
    await prisma.category.upsert({
      where: { slug: "kids" },
      update: {},
      create: {
        slug: "kids",
        name: "Kids Jewellery",
        description:
          "Gentle, hypoallergenic 925 sterling silver keepsakes crafted especially for kids.",
        image: "/images/demo/kids-silver.jpg",
        productCount: 0,
        isActive: true,
      },
    });
  }

  const categories = await prisma.category.findMany({
    select: { id: true, slug: true },
  });
  const slugToId = new Map(categories.map((c) => [c.slug, c.id]));

  for (const slug of requiredSlugs) {
    if (!slugToId.has(slug)) {
      throw new Error(
        `Missing required Category in database for slug "${slug}". Run prisma/seed.ts first.`
      );
    }
  }

  return slugToId;
}

async function main() {
  const verified = await assertSafeDatabaseIdentity(prisma, {
    operation: "prisma/seed-products.ts",
    requireLocalQa: true,
  });
  console.log(
    `Verified QA database target: ${verified.hostname}:${verified.port}/${verified.database} (role: ${verified.role})`
  );

  const products = loadStorefrontProducts();
  validateCatalog(products);

  const requiredCategories = new Set(products.map((p) => p.category));
  const categoryIdBySlug = await ensureRequiredCategories(requiredCategories);

  let created = 0;
  let skipped = 0;

  for (const item of products) {
    const sku = buildDeterministicSku(item);
    const categoryId = categoryIdBySlug.get(item.category)!;

    // Non-destructive idempotency check: never overwrite live prices, stock, status, or edits
    const existing = await prisma.product.findFirst({
      where: {
        OR: [{ id: item.id }, { slug: item.slug }, { sku }],
      },
      select: { id: true },
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await prisma.product.create({
      data: {
        id: item.id,
        slug: item.slug,
        name: item.name,
        categoryId,
        categorySlug: item.category,
        collection: item.collection,
        badge: item.badge ?? null,
        price: item.illustrativeAmount,
        originalPrice: item.originalAmount ?? item.illustrativeAmount,
        stock: 25,
        sku,
        image: item.image,
        secondaryImage: item.secondaryImage ?? null,
        gallery: item.gallery,
        description: item.description,
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: item.finishOptions[0] || "Rhodium Anti-Tarnish Coating",
          weight: "3.5 grams (approx)",
          stone: "AAA+ Swiss Cubic Zirconia",
          hallmark: "BIS Hallmarked with Physical Certificate",
        },
        finishOptions: item.finishOptions,
        sizeOptions: item.sizeOptions ?? [],
        status: ProductStatus.ACTIVE,
        isNewArrival: Boolean(item.isNewArrival),
        isBestseller: Boolean(item.isBestseller),
        rating: item.rating ?? 4.8,
        reviewCount: item.reviewCount ?? 0,
      },
    });
    created += 1;
  }

  // Synchronize Category.productCount strictly from real DB product rows only when new items were inserted
  if (created > 0) {
    const counts = await prisma.product.groupBy({
      by: ["categorySlug"],
      where: { status: ProductStatus.ACTIVE },
      _count: { _all: true },
    });
    const countMap = new Map(counts.map((c) => [c.categorySlug, c._count._all]));
    for (const [slug] of categoryIdBySlug) {
      await prisma.category.update({
        where: { slug },
        data: { productCount: countMap.get(slug) ?? 0 },
      });
    }
  }

  console.log(
    `Catalog import summary: total=${products.length}, created=${created}, skipped_existing=${skipped}`
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Product import aborted: ${message}`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
