/**
 * SHRIVI Real Product Catalogue Import & Demo-Protection Workflow
 *
 * Safely validates and imports client-approved jewellery products into PostgreSQL
 * while protecting seeded demo inventory, order history, and production databases.
 *
 * Usage (Local QA):
 *   node --env-file=.env.local prisma/import-catalogue.ts --list-demo
 *   node --env-file=.env.local prisma/import-catalogue.ts --file=path/to/catalogue.json --dry-run --require-cloudinary
 *   node --env-file=.env.local prisma/import-catalogue.ts --file=path/to/catalogue.json --require-cloudinary
 *   node --env-file=.env.local prisma/import-catalogue.ts --deactivate-demo --dry-run
 *   node --env-file=.env.local prisma/import-catalogue.ts --deactivate-demo --confirm-deactivate-demo
 */

import fs from "fs";
import path from "path";
import { PrismaClient, ProductStatus } from "@prisma/client";
import {
  assertLocalQaEnvPrecheck,
  assertSafeDatabaseIdentity,
} from "./db-safety-guard.mjs";

interface CatalogueSpecInput {
  metal?: string;
  purity?: string;
  plating?: string;
  weight?: string;
  stone?: string;
  hallmark?: string;
}

interface CatalogueProductInput {
  sku: string;
  slug: string;
  name: string;
  categorySlug: string;
  collection?: string;
  badge?: string | null;
  price: number;
  originalPrice?: number | null;
  stock: number;
  status?: "ACTIVE" | "DRAFT" | "ARCHIVED";
  isNewArrival?: boolean;
  isBestseller?: boolean;
  image: string;
  secondaryImage?: string | null;
  gallery?: string[];
  description: string;
  finishOptions?: string[];
  sizeOptions?: string[];
  specifications?: CatalogueSpecInput;
}

interface CliArgs {
  filePath: string;
  dryRun: boolean;
  requireCloudinary: boolean;
  confirmNonLocal: boolean;
  allowOverwriteDemo: boolean;
  listDemo: boolean;
  deactivateDemo: boolean;
  confirmDeactivateDemo: boolean;
  allowEmptyStorefront: boolean;
}

const VALID_STATUSES = new Set<ProductStatus>(["ACTIVE", "DRAFT", "ARCHIVED"]);
const TEMPLATE_PLACEHOLDER_RE = /<[^>\n]{1,100}>|client approved product name|client-approved-product-slug/i;
const PLACEHOLDER_HOST_TOKEN_RE = /<your-cloud-name>|<cloud-name>|placeholder|example\.com/i;
const CLOUDINARY_PATH_FALLBACK_RE = /^\/[a-z0-9_-]+\/image\/upload\/[^?#]+$/i;
const SEEDED_DEMO_ID_RE = /^shr-0(0[1-9]|1[0-9]|2[0-6])$/;
const SEEDED_DEMO_SKU_RE = /^SHR-[A-Z0-9]{3}-0(0[1-9]|1[0-9]|2[0-6])$/;

function parseArgs(argv: string[]): CliArgs {
  let filePath = "";
  let dryRun = false;
  let requireCloudinary = false;
  let confirmNonLocal = false;
  let allowOverwriteDemo = false;
  let listDemo = false;
  let deactivateDemo = false;
  let confirmDeactivateDemo = false;
  let allowEmptyStorefront = false;

  for (const arg of argv) {
    if (arg.startsWith("--file=")) filePath = arg.slice("--file=".length).trim();
    else if (arg === "--dry-run") dryRun = true;
    else if (arg === "--require-cloudinary") requireCloudinary = true;
    else if (arg === "--confirm-nonlocal") confirmNonLocal = true;
    else if (arg === "--allow-overwrite-demo") allowOverwriteDemo = true;
    else if (arg === "--list-demo") listDemo = true;
    else if (arg === "--deactivate-demo") deactivateDemo = true;
    else if (arg === "--confirm-deactivate-demo") confirmDeactivateDemo = true;
    else if (arg === "--allow-empty-storefront") allowEmptyStorefront = true;
    else {
      throw new Error(`Unknown CLI argument '${arg}'.`);
    }
  }

  return {
    filePath,
    dryRun,
    requireCloudinary,
    confirmNonLocal,
    allowOverwriteDemo,
    listDemo,
    deactivateDemo,
    confirmDeactivateDemo,
    allowEmptyStorefront,
  };
}

function assertDatabaseGuard(confirmNonLocal: boolean) {
  const precheck = assertLocalQaEnvPrecheck({
    operation: "prisma/import-catalogue.ts",
    requireLocalQa: !confirmNonLocal,
    requireQaJwtSecret: false,
  });
  return { hostname: precheck.hostname, database: precheck.database };
}

function isSeededDemoProduct(row: {
  id: string;
  sku: string;
  image: string;
}): boolean {
  return (
    row.image.startsWith("/images/demo/") ||
    SEEDED_DEMO_ID_RE.test(row.id) ||
    SEEDED_DEMO_SKU_RE.test(row.sku.toUpperCase())
  );
}

function getConfiguredCloudinaryCloudName(): string | null {
  const raw = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!raw || /^(your_|changeme|placeholder|example|<)/i.test(raw)) {
    return null;
  }
  return /^[a-z0-9_-]{1,100}$/i.test(raw) ? raw : null;
}

function assertNoTemplatePlaceholder(
  value: string,
  field: string,
  sku: string
): void {
  if (TEMPLATE_PLACEHOLDER_RE.test(value)) {
    throw new Error(
      `[${sku}] Replace template placeholder in '${field}' with verified client data.`
    );
  }
}

function validateImageUrl(
  rawUrl: string,
  field: string,
  sku: string,
  requireCloudinary: boolean
): string {
  const url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!url) {
    throw new Error(`[${sku}] Missing required image URL in '${field}'.`);
  }
  if (PLACEHOLDER_HOST_TOKEN_RE.test(url)) {
    throw new Error(
      `[${sku}] Placeholder URL found in '${field}'. Replace with verified Cloudinary URL.`
    );
  }
  if (url.startsWith("https://")) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error(`[${sku}] Invalid URL syntax in '${field}': ${url}`);
    }
    if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") {
      throw new Error(
        `[${sku}] '${field}' uses untrusted host '${parsed.hostname}'. Only res.cloudinary.com URLs are allowed.`
      );
    }
    const configuredCloudName = getConfiguredCloudinaryCloudName();
    const expectedPathRe = configuredCloudName
      ? new RegExp(`^/${configuredCloudName}/image/upload/[^?#]+$`, "i")
      : CLOUDINARY_PATH_FALLBACK_RE;
    if (!expectedPathRe.test(parsed.pathname)) {
      throw new Error(
        `[${sku}] '${field}' must reference a valid Cloudinary asset path (${configuredCloudName ? `/${configuredCloudName}/image/upload/<asset>` : "/<cloud_name>/image/upload/<asset>"}).`
      );
    }
    return url;
  }
  if (url.startsWith("/images/")) {
    if (requireCloudinary || url.startsWith("/images/demo/")) {
      throw new Error(
        `[${sku}] '${field}' uses demo/local path '${url}'. Upload final assets via Cloudinary.`
      );
    }
    if (url.includes("..")) {
      throw new Error(`[${sku}] Unsafe relative path in '${field}'.`);
    }
    return url;
  }
  throw new Error(`[${sku}] Unsupported image URL scheme in '${field}': ${url}`);
}

function validateProductEntry(
  raw: unknown,
  index: number,
  categoryMap: Map<string, string>,
  requireCloudinary: boolean
): CatalogueProductInput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`Entry #${index}: must be a JSON object.`);
  }

  const item = raw as Partial<CatalogueProductInput>;
  const sku = typeof item.sku === "string" ? item.sku.trim().toUpperCase() : "";
  const slug = typeof item.slug === "string" ? item.slug.trim().toLowerCase() : "";
  const name = typeof item.name === "string" ? item.name.trim() : "";
  const categorySlug =
    typeof item.categorySlug === "string" ? item.categorySlug.trim().toLowerCase() : "";
  const description =
    typeof item.description === "string" ? item.description.trim() : "";

  if (!/^[A-Z0-9-]{3,40}$/.test(sku)) {
    throw new Error(`Entry #${index}: invalid SKU '${sku}' (expected 3-40 uppercase alphanumeric/hyphen chars).`);
  }
  if (!/^[a-z0-9-]{3,120}$/.test(slug)) {
    throw new Error(`[Entry #${index} | ${sku}] Invalid slug '${slug}'.`);
  }
  assertNoTemplatePlaceholder(sku, "sku", sku);
  assertNoTemplatePlaceholder(slug, "slug", sku);
  assertNoTemplatePlaceholder(name, "name", sku);
  if (name.length < 3) {
    throw new Error(`[Entry #${index} | ${sku}] Missing real product name (>= 3 chars).`);
  }
  if (!categoryMap.has(categorySlug)) {
    throw new Error(
      `[Entry #${index} | ${sku}] Unknown categorySlug '${categorySlug}'. Known: ${Array.from(categoryMap.keys()).join(", ")}`
    );
  }
  assertNoTemplatePlaceholder(description, "description", sku);
  if (description.length < 15) {
    throw new Error(`[Entry #${index} | ${sku}] Provide a complete description (>= 15 chars).`);
  }
  if (!Number.isInteger(item.price) || (item.price as number) <= 0) {
    throw new Error(`[Entry #${index} | ${sku}] price must be a positive integer INR amount.`);
  }
  if (
    item.originalPrice !== undefined &&
    item.originalPrice !== null &&
    (!Number.isInteger(item.originalPrice) || item.originalPrice < (item.price as number))
  ) {
    throw new Error(`[Entry #${index} | ${sku}] originalPrice (MRP) must be an integer >= price.`);
  }
  if (!Number.isInteger(item.stock) || (item.stock as number) < 0) {
    throw new Error(`[Entry #${index} | ${sku}] stock must be a non-negative integer.`);
  }
  if (item.status !== undefined && typeof item.status !== "string") {
    throw new Error(`[Entry #${index} | ${sku}] status must be 'DRAFT', 'ACTIVE', or 'ARCHIVED'.`);
  }

  const status: ProductStatus = item.status
    ? (item.status.trim().toUpperCase() as ProductStatus)
    : "DRAFT";
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`[Entry #${index} | ${sku}] Invalid status '${item.status}'. Expected DRAFT, ACTIVE, or ARCHIVED.`);
  }

  const primaryImage = validateImageUrl(
    item.image || "",
    "image",
    sku,
    requireCloudinary
  );
  const secondaryImage = item.secondaryImage
    ? validateImageUrl(item.secondaryImage, "secondaryImage", sku, requireCloudinary)
    : null;

  if (item.gallery !== undefined && !Array.isArray(item.gallery)) {
    throw new Error(`[Entry #${index} | ${sku}] gallery must be an array of image URLs.`);
  }
  const galleryRaw =
    Array.isArray(item.gallery) && item.gallery.length > 0
      ? item.gallery
      : [primaryImage];
  const gallery = galleryRaw.map((g, gi) =>
    validateImageUrl(g, `gallery[${gi}]`, sku, requireCloudinary)
  );

  const collection = item.collection?.trim() || "timeless-classics";
  assertNoTemplatePlaceholder(collection, "collection", sku);

  const badge = item.badge === null || item.badge === undefined ? null : String(item.badge).trim() || null;
  if (badge) {
    assertNoTemplatePlaceholder(badge, "badge", sku);
  }

  if (
    item.isNewArrival !== undefined &&
    typeof item.isNewArrival !== "boolean"
  ) {
    throw new Error(`[Entry #${index} | ${sku}] isNewArrival must be a boolean.`);
  }
  if (
    item.isBestseller !== undefined &&
    typeof item.isBestseller !== "boolean"
  ) {
    throw new Error(`[Entry #${index} | ${sku}] isBestseller must be a boolean.`);
  }

  if (item.finishOptions !== undefined && !Array.isArray(item.finishOptions)) {
    throw new Error(`[Entry #${index} | ${sku}] finishOptions must be an array of strings.`);
  }
  const finishOptions =
    Array.isArray(item.finishOptions) && item.finishOptions.length > 0
      ? item.finishOptions.map((f, fi) => {
          const val = String(f).trim();
          assertNoTemplatePlaceholder(val, `finishOptions[${fi}]`, sku);
          return val;
        }).filter(Boolean)
      : ["925 Sterling Silver"];

  if (item.sizeOptions !== undefined && !Array.isArray(item.sizeOptions)) {
    throw new Error(`[Entry #${index} | ${sku}] sizeOptions must be an array of strings.`);
  }
  const sizeOptions = Array.isArray(item.sizeOptions)
    ? item.sizeOptions.map((s, si) => {
        const val = String(s).trim();
        assertNoTemplatePlaceholder(val, `sizeOptions[${si}]`, sku);
        return val;
      }).filter(Boolean)
    : [];

  const specs = item.specifications || {};
  for (const key of ["metal", "purity", "plating", "weight", "stone", "hallmark"] as const) {
    const val = specs[key];
    if (val !== undefined && typeof val !== "string") {
      throw new Error(`[Entry #${index} | ${sku}] specifications.${key} must be a string.`);
    }
    if (typeof val === "string") {
      assertNoTemplatePlaceholder(val, `specifications.${key}`, sku);
    }
  }

  return {
    sku,
    slug,
    name,
    categorySlug,
    collection,
    badge,
    price: item.price as number,
    originalPrice: item.originalPrice ?? item.price,
    stock: item.stock as number,
    status,
    isNewArrival: Boolean(item.isNewArrival),
    isBestseller: Boolean(item.isBestseller),
    image: primaryImage,
    secondaryImage,
    gallery,
    description,
    finishOptions,
    sizeOptions,
    specifications: {
      metal: specs.metal?.trim() || "925 Sterling Silver",
      purity: specs.purity?.trim() || "92.5% Pure Silver",
      plating: specs.plating?.trim() || "Rhodium Anti-Tarnish Coating",
      ...(specs.weight?.trim() ? { weight: specs.weight.trim() } : {}),
      ...(specs.stone?.trim() ? { stone: specs.stone.trim() } : {}),
      hallmark: specs.hallmark?.trim() || "BIS Hallmarked",
    },
  };
}

async function handleListDemo(prisma: PrismaClient, target: { hostname: string; database: string }) {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      sku: true,
      slug: true,
      name: true,
      categorySlug: true,
      status: true,
      image: true,
      _count: { select: { orderItems: true, adjustments: true } },
    },
    orderBy: { sku: "asc" },
  });

  const demoProducts = products.filter(isSeededDemoProduct);
  const clientProducts = products.filter((p) => !isSeededDemoProduct(p));

  console.log(
    JSON.stringify(
      {
        mode: "LIST_DEMO_AND_CLIENT_INVENTORY",
        target,
        totals: {
          allProducts: products.length,
          demoProducts: demoProducts.length,
          clientProducts: clientProducts.length,
        },
        demoProducts: demoProducts.map((p) => ({
          id: p.id,
          sku: p.sku,
          slug: p.slug,
          categorySlug: p.categorySlug,
          status: p.status,
          orderItems: p._count.orderItems,
          inventoryAdjustments: p._count.adjustments,
        })),
        clientProducts: clientProducts.map((p) => ({
          id: p.id,
          sku: p.sku,
          slug: p.slug,
          categorySlug: p.categorySlug,
          status: p.status,
        })),
      },
      null,
      2
    )
  );
}

async function handleDeactivateDemo(
  prisma: PrismaClient,
  target: { hostname: string; database: string },
  args: CliArgs
) {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      sku: true,
      slug: true,
      categorySlug: true,
      status: true,
      image: true,
    },
  });

  const demoToArchive = products.filter(
    (p) => isSeededDemoProduct(p) && p.status !== ProductStatus.ARCHIVED
  );
  const activeClientProducts = products.filter(
    (p) => !isSeededDemoProduct(p) && p.status === ProductStatus.ACTIVE
  );

  if (activeClientProducts.length === 0 && !args.allowEmptyStorefront) {
    throw new Error(
      "Refusing to deactivate demo catalogue while 0 ACTIVE client products exist. Import & activate client SKUs first, or pass --allow-empty-storefront explicitly."
    );
  }

  if (args.dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: "DEACTIVATE_DEMO_DRY_RUN",
          target,
          wouldArchiveCount: demoToArchive.length,
          activeClientProductsRemaining: activeClientProducts.length,
          skusToArchive: demoToArchive.map((d) => d.sku),
        },
        null,
        2
      )
    );
    return;
  }

  if (!args.confirmDeactivateDemo) {
    throw new Error(
      "Pass --confirm-deactivate-demo to actually archive seeded demo SKUs (dry-run only without this flag)."
    );
  }

  const archivedCount = await prisma.$transaction(async (tx) => {
    const ids = demoToArchive.map((d) => d.id);
    if (ids.length > 0) {
      await tx.product.updateMany({
        where: { id: { in: ids } },
        data: {
          status: ProductStatus.ARCHIVED,
          isNewArrival: false,
          isBestseller: false,
        },
      });
    }

    const categories = await tx.category.findMany({ select: { id: true, slug: true } });
    const activeCounts = await tx.product.groupBy({
      by: ["categorySlug"],
      where: { status: ProductStatus.ACTIVE },
      _count: { _all: true },
    });
    const countMap = new Map(activeCounts.map((c) => [c.categorySlug, c._count._all]));
    for (const cat of categories) {
      await tx.category.update({
        where: { id: cat.id },
        data: { productCount: countMap.get(cat.slug) ?? 0 },
      });
    }

    return ids.length;
  });

  console.log(
    JSON.stringify(
      {
        mode: "DEACTIVATE_DEMO_APPLIED",
        target,
        archivedDemoProducts: archivedCount,
        activeClientProductsRemaining: activeClientProducts.length,
        orderHistoryPreserved: true,
      },
      null,
      2
    )
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dbInfo = assertDatabaseGuard(args.confirmNonLocal);

  const prisma = new PrismaClient();
  try {
    const verified = await assertSafeDatabaseIdentity(prisma, {
      operation: "prisma/import-catalogue.ts",
      requireLocalQa: !args.confirmNonLocal,
      requireQaJwtSecret: false,
    });
    const verifiedTarget = { hostname: verified.hostname, database: verified.database };

    if (args.listDemo) {
      await handleListDemo(prisma, verifiedTarget);
      return;
    }

    if (args.deactivateDemo) {
      await handleDeactivateDemo(prisma, verifiedTarget, args);
      return;
    }

    if (!args.filePath) {
      throw new Error(
        "Usage: node --env-file=.env.local prisma/import-catalogue.ts --file=<path.json> [--dry-run] [--require-cloudinary] | --list-demo | --deactivate-demo [--dry-run]"
      );
    }

    const resolvedPath = path.resolve(process.cwd(), args.filePath);
    const parsedJson = JSON.parse(fs.readFileSync(resolvedPath, "utf8")) as {
      products?: unknown[];
    };

    if (!Array.isArray(parsedJson?.products) || parsedJson.products.length === 0) {
      throw new Error("Catalogue JSON must contain a non-empty 'products' array.");
    }

    const categories = await prisma.category.findMany({
      select: { id: true, slug: true },
    });
    const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));

    const validated: CatalogueProductInput[] = [];
    const errors: string[] = [];

    parsedJson.products.forEach((raw, idx) => {
      try {
        validated.push(validateProductEntry(raw, idx, categoryMap, args.requireCloudinary));
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    });

    const seenSkus = new Set<string>();
    const seenSlugs = new Set<string>();
    for (const p of validated) {
      if (seenSkus.has(p.sku)) errors.push(`Duplicate SKU in payload: ${p.sku}`);
      if (seenSlugs.has(p.slug)) errors.push(`Duplicate slug in payload: ${p.slug}`);
      seenSkus.add(p.sku);
      seenSlugs.add(p.slug);
    }

    const existingRows = await prisma.product.findMany({
      select: { id: true, sku: true, slug: true, image: true, status: true },
    });
    const bySku = new Map(existingRows.map((r) => [r.sku.toUpperCase(), r]));
    const bySlug = new Map(existingRows.map((r) => [r.slug.toLowerCase(), r]));

    const plan = {
      toCreate: [] as string[],
      toUpdate: [] as string[],
      conflicts: [] as string[],
      protectedDemoCount: existingRows.filter(isSeededDemoProduct).length,
    };

    for (const item of validated) {
      const existingBySku = bySku.get(item.sku);
      const existingBySlug = bySlug.get(item.slug);

      if (existingBySlug && existingBySlug.sku.toUpperCase() !== item.sku) {
        const msg = `[${item.sku}] Slug '${item.slug}' collides with existing ${isSeededDemoProduct(existingBySlug) ? "DEMO" : "CLIENT"} product (SKU: ${existingBySlug.sku}). Choose a distinct client slug.`;
        plan.conflicts.push(msg);
        errors.push(msg);
        continue;
      }

      if (existingBySku) {
        if (isSeededDemoProduct(existingBySku) && !args.allowOverwriteDemo) {
          const msg = `[${item.sku}] Matches protected seeded DEMO SKU '${existingBySku.sku}' (${existingBySku.slug}). Use fresh client SKUs or pass --allow-overwrite-demo explicitly.`;
          plan.conflicts.push(msg);
          errors.push(msg);
          continue;
        }
        plan.toUpdate.push(item.sku);
      } else {
        plan.toCreate.push(item.sku);
      }
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed (${errors.length} issue(s)):\n- ${errors.join("\n- ")}`);
    }

    if (args.dryRun) {
      console.log(
        JSON.stringify(
          {
            mode: "DRY_RUN",
            target: dbInfo,
            requireCloudinary: args.requireCloudinary,
            validatedCount: validated.length,
            toCreateCount: plan.toCreate.length,
            toUpdateCount: plan.toUpdate.length,
            toCreateSkus: plan.toCreate,
            toUpdateSkus: plan.toUpdate,
            protectedDemoProductsPresent: plan.protectedDemoCount,
            demoProductsWillBeModified: args.allowOverwriteDemo
              ? plan.toUpdate.filter((sku) => {
                  const row = bySku.get(sku);
                  return row ? isSeededDemoProduct(row) : false;
                })
              : [],
          },
          null,
          2
        )
      );
      return;
    }

    const summary = await prisma.$transaction(async (tx) => {
      let created = 0;
      let updated = 0;

      for (const item of validated) {
        const categoryId = categoryMap.get(item.categorySlug)!;
        const existing = await tx.product.findUnique({
          where: { sku: item.sku },
          select: { id: true, image: true, sku: true },
        });

        const data = {
          sku: item.sku,
          slug: item.slug,
          name: item.name,
          categorySlug: item.categorySlug,
          categoryId,
          collection: item.collection ?? "timeless-classics",
          badge: item.badge ?? null,
          price: item.price,
          originalPrice: item.originalPrice ?? item.price,
          stock: item.stock,
          status: item.status,
          isNewArrival: Boolean(item.isNewArrival),
          isBestseller: Boolean(item.isBestseller),
          image: item.image,
          secondaryImage: item.secondaryImage,
          gallery: item.gallery ?? [item.image],
          description: item.description,
          finishOptions: item.finishOptions ?? ["925 Sterling Silver"],
          sizeOptions: item.sizeOptions ?? [],
          specifications: item.specifications as object,
        };

        if (existing) {
          await tx.product.update({ where: { id: existing.id }, data });
          updated += 1;
        } else {
          await tx.product.create({ data });
          created += 1;
        }
      }

      const activeCounts = await tx.product.groupBy({
        by: ["categorySlug"],
        where: { status: ProductStatus.ACTIVE },
        _count: { _all: true },
      });
      const countMap = new Map(activeCounts.map((c) => [c.categorySlug, c._count._all]));
      for (const [slug, id] of categoryMap.entries()) {
        await tx.category.update({
          where: { id },
          data: { productCount: countMap.get(slug) ?? 0 },
        });
      }

      return { created, updated };
    });

    console.log(
      JSON.stringify({ mode: "APPLIED", target: dbInfo, ...summary }, null, 2)
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error("Catalogue import failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
