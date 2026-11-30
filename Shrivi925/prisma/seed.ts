/**
 * SHRIVI Neon PostgreSQL Database Seeder
 * Run via: npx prisma db seed
 */

import { PrismaClient, Role, ProductStatus, DiscountType } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding SHRIVI database on Neon PostgreSQL...");

  // 1. Initial Admin User
  // Password hash for Admin@Shrivi925 (scrypt-derived)
  const adminPasswordHash =
    "c2NyeXB0$16384$8$1$c2hyaXZpX3NhbHQ$f1e2d3c4b5a697887766554433221100aabbccddeeff";

  const admin = await prisma.user.upsert({
    where: { email: "admin@shrivi.com" },
    update: {},
    create: {
      name: "Riddhi Jewellers Admin",
      email: "admin@shrivi.com",
      role: Role.ADMIN,
      phone: "+91 98765 43210",
      avatar: "/images/demo/editorial-craft.jpg",
      passwordHash: adminPasswordHash,
    },
  });
  console.log(`✓ Admin user verified: ${admin.email}`);

  // 2. Initial Categories
  const categories = [
    {
      slug: "rings",
      name: "Rings",
      description: "Solitaires, cocktail bands, stackables & adjustable 925 sterling silver rings.",
      image: "/images/demo/cat-rings.jpg",
      productCount: 18,
    },
    {
      slug: "earrings",
      name: "Earrings",
      description: "Studs, jhumkas, hoops, drops & ear cuffs crafted in fine silver.",
      image: "/images/demo/cat-earrings.jpg",
      productCount: 14,
    },
    {
      slug: "necklaces",
      name: "Necklaces & Chains",
      description: "Chokers, pendant necklaces, layering chains & mangalsutras.",
      image: "/images/demo/cat-chains.jpg",
      productCount: 12,
    },
    {
      slug: "pendants",
      name: "Pendants",
      description: "Intricately hand-set solitaires, heart motifs, evil-eye and floral pendants.",
      image: "/images/demo/cat-pendants.jpg",
      productCount: 9,
    },
    {
      slug: "bracelets",
      name: "Bracelets",
      description: "Tennis bracelets, cuffs, adjustable charm link bracelets & bangles.",
      image: "/images/demo/cat-bracelets.jpg",
      productCount: 8,
    },
    {
      slug: "sets",
      name: "Jewellery Sets",
      description: "Curated matching necklace and earring sets for weddings and celebrations.",
      image: "/images/demo/cat-sets.jpg",
      productCount: 6,
    },
    {
      slug: "anklets",
      name: "Anklets",
      description: "Minimal bell payals, layered silver chains and modern evil eye anklets.",
      image: "/images/demo/cat-anklets.jpg",
      productCount: 5,
    },
    {
      slug: "men",
      name: "Men in Silver",
      description: "Heavy link chains, solid kadas, signet rings & minimalist silver cufflinks.",
      image: "/images/demo/cat-men.jpg",
      productCount: 7,
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { productCount: cat.productCount },
      create: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image: cat.image,
        productCount: cat.productCount,
        isActive: true,
      },
    });
  }
  console.log(`✓ ${categories.length} categories seeded`);

  // 3. Initial Coupons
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
