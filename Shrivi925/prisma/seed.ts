/**
 * SHRIVI Local QA PostgreSQL Database Seeder (Categories & Coupons only)
 * Protected by strict local QA DB identity guard (127.0.0.1:5432 / shrivi_qa_test / shrivi_qa).
 * Run via: node --env-file=.env.local prisma/seed.ts
 */

import { PrismaClient, DiscountType } from "@prisma/client";
import { assertSafeDatabaseIdentity } from "./db-safety-guard.mjs";

const prisma = new PrismaClient();

async function main() {
  const verified = await assertSafeDatabaseIdentity(prisma, {
    operation: "prisma/seed.ts",
    requireLocalQa: true,
  });
  console.log(
    `Verified QA database target: ${verified.hostname}:${verified.port}/${verified.database} (role: ${verified.role})`
  );

  // 1. Initial Categories (non-destructive: existing rows and productCount are preserved)
  const categories = [
    {
      slug: "rings",
      name: "Rings",
      description: "Solitaires, cocktail bands, stackables & adjustable 925 sterling silver rings.",
      image: "/images/demo/cat-rings.jpg",
    },
    {
      slug: "earrings",
      name: "Earrings",
      description: "Studs, jhumkas, hoops, drops & ear cuffs crafted in fine silver.",
      image: "/images/demo/cat-earrings.jpg",
    },
    {
      slug: "necklaces",
      name: "Necklaces & Chains",
      description: "Chokers, pendant necklaces, layering chains & mangalsutras.",
      image: "/images/demo/cat-chains.jpg",
    },
    {
      slug: "pendants",
      name: "Pendants",
      description: "Intricately hand-set solitaires, heart motifs, evil-eye and floral pendants.",
      image: "/images/demo/cat-pendants.jpg",
    },
    {
      slug: "bracelets",
      name: "Bracelets",
      description: "Tennis bracelets, cuffs, adjustable charm link bracelets & bangles.",
      image: "/images/demo/cat-bracelets.jpg",
    },
    {
      slug: "sets",
      name: "Jewellery Sets",
      description: "Curated matching necklace and earring sets for weddings and celebrations.",
      image: "/images/demo/cat-sets.jpg",
    },
    {
      slug: "anklets",
      name: "Anklets",
      description: "Minimal bell payals, layered silver chains and modern evil eye anklets.",
      image: "/images/demo/cat-anklets.jpg",
    },
    {
      slug: "men",
      name: "Men in Silver",
      description: "Heavy link chains, solid kadas, signet rings & minimalist silver cufflinks.",
      image: "/images/demo/cat-men.jpg",
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image: cat.image,
        productCount: 0,
        isActive: true,
      },
    });
  }
  console.log(`✓ ${categories.length} categories seeded`);

  // 2. Initial Coupons
  const coupons = [
    {
      code: "SHRIVI200",
      discountType: DiscountType.FLAT,
      discountValue: 200,
      minOrderValue: 1499,
      validUntil: new Date("2026-12-31T23:59:59.000Z"),
    },
    {
      code: "FESTIVE10",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderValue: 2499,
      maxDiscount: 1000,
      validUntil: new Date("2026-12-31T23:59:59.000Z"),
    },
  ];

  for (const cp of coupons) {
    await prisma.coupon.upsert({
      where: { code: cp.code },
      update: {},
      create: {
        code: cp.code,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        minOrderValue: cp.minOrderValue,
        maxDiscount: cp.maxDiscount,
        isActive: true,
        validUntil: cp.validUntil,
      },
    });
  }
  console.log(`✓ ${coupons.length} coupons seeded`);

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
