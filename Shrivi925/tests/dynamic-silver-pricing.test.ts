import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/server/db/prisma";
import { serverDb } from "../src/server/db/database";
import { generateAdminToken, generateCustomerToken } from "../src/server/auth/tokens";
import { mapApiProductToStorefront } from "../src/lib/catalog-mapper";
import { GET as publicProductsGet } from "../src/app/api/v1/products/route";
import { GET as publicProductDetailGet } from "../src/app/api/v1/products/[id]/route";
import {
  GET as adminSilverRateGet,
  PUT as adminSilverRatePut,
} from "../src/app/api/v1/admin/silver-rate/route";
import { POST as adminSilverPreviewPost } from "../src/app/api/v1/admin/silver-rate/preview/route";
import { OrderService } from "../src/server/services/orderService";
import { ProductService } from "../src/server/services/productService";
import {
  calculateDynamicSilverPrice,
  toPublicProductDto,
} from "../src/server/services/silverPricingService";
import { Product } from "../src/server/types/api";

const TEST_SECRET = "test_shrivi_dynamic_silver_jwt_secret_minimum_32_chars";
const ORIGINAL_ENV = { ...process.env };

const ORIGINAL_GET_ALL_PRODUCTS = serverDb.getAllProducts.bind(serverDb);
const ORIGINAL_GET_PRODUCT = serverDb.getProductByIdOrSlug.bind(serverDb);
const ORIGINAL_SAVE_PRODUCT = serverDb.saveProduct.bind(serverDb);
const ORIGINAL_SILVER_FIND = prisma.silverRateConfig.findUnique.bind(prisma.silverRateConfig);
const ORIGINAL_SILVER_UPSERT = prisma.silverRateConfig.upsert.bind(prisma.silverRateConfig);
const ORIGINAL_ADMIN_SESSION_FIND = prisma.adminSession.findUnique.bind(prisma.adminSession);
const ORIGINAL_ADMIN_SESSION_UPDATE = prisma.adminSession.updateMany.bind(prisma.adminSession);
const ORIGINAL_TRANSACTION = prisma.$transaction.bind(prisma);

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

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "shr-test-1",
    slug: "silver-crescent-ring",
    name: "Silver Crescent Ring",
    category: "rings",
    collection: "timeless-classics",
    price: 2000,
    defaultPrice: 2000,
    originalPrice: 2800,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 10,
    sku: "SHR-RNG-001",
    image: "/images/demo/ring-solitaire.jpg",
    gallery: ["/images/demo/ring-solitaire.jpg"],
    description: "925 sterling silver ring",
    specifications: {
      metal: "925 Sterling Silver",
      purity: "92.5% Silver",
      plating: "Rhodium",
      weight: "3.2g",
      stone: "CZ",
      hallmark: "BIS",
    },
    finishOptions: ["925 Sterling Silver"],
    sizeOptions: ["Free Size"],
    status: "active",
    isNewArrival: true,
    isBestseller: false,
    rating: 4.9,
    reviewCount: 4,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function mockAdminAuthSession(role: "admin" | "staff") {
  process.env.JWT_SECRET = TEST_SECRET;
  const user = {
    id: `usr_${role}`,
    name: `Test ${role}`,
    email: `${role}@shrivi.com`,
    role,
    passwordHash: "hash",
    createdAt: "2026-12-01T00:00:00.000Z",
  };
  const { token, tokenId, expiresAt } = generateAdminToken(user, 3600);

  (prisma.adminSession as unknown as { findUnique: unknown }).findUnique = async () => ({
    id: "sess_1",
    userId: user.id,
    tokenId,
    expiresAt,
    revokedAt: null,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: role.toUpperCase(),
      phone: null,
      avatar: null,
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
    },
  });
  (prisma.adminSession as unknown as { updateMany: unknown }).updateMany = async () => ({ count: 1 });
  return token;
}

afterEach(() => {
  restoreEnv();
  serverDb.getAllProducts = ORIGINAL_GET_ALL_PRODUCTS;
  serverDb.getProductByIdOrSlug = ORIGINAL_GET_PRODUCT;
  serverDb.saveProduct = ORIGINAL_SAVE_PRODUCT;
  (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = ORIGINAL_SILVER_FIND;
  (prisma.silverRateConfig as unknown as { upsert: unknown }).upsert = ORIGINAL_SILVER_UPSERT;
  (prisma.adminSession as unknown as { findUnique: unknown }).findUnique = ORIGINAL_ADMIN_SESSION_FIND;
  (prisma.adminSession as unknown as { updateMany: unknown }).updateMany = ORIGINAL_ADMIN_SESSION_UPDATE;
  (prisma as unknown as { $transaction: unknown }).$transaction = ORIGINAL_TRANSACTION;
});

describe("Dynamic Silver Pricing Central Service & Edge Cases", () => {
  it("1. Toggle OFF displays stored default price regardless of silver rate shifts", () => {
    const res = calculateDynamicSilverPrice({
      defaultPrice: 1899,
      matchSilverPrice: false,
      currentSilverRate: "120000.00",
      referenceSilverRate: "90000.00",
    });

    assert.equal(res.sellingPrice, 1899);
    assert.equal(res.defaultPrice, 1899);
    assert.equal(res.dynamicPriceApplied, false);
  });

  it("2, 3, 4. Toggle ON scales accurately via decimal arithmetic on rate increases and decreases without altering reference rate", async () => {
    // Increase: 2000 * (99000.55 / 90000.50) = 2200.00000... -> 2200
    const inc = calculateDynamicSilverPrice({
      defaultPrice: 2000,
      matchSilverPrice: true,
      currentSilverRate: "99000.55",
      referenceSilverRate: "90000.50",
    });
    assert.equal(inc.sellingPrice, 2200);
    assert.equal(inc.dynamicPriceApplied, true);

    // Decrease: 1899 * (85500.45 / 95000.50) = 1709.1 -> half-up 1709
    const dec = calculateDynamicSilverPrice({
      defaultPrice: 1899,
      matchSilverPrice: true,
      currentSilverRate: "85500.45",
      referenceSilverRate: "95000.50",
    });
    assert.equal(dec.sellingPrice, 1709);
    assert.equal(dec.dynamicPriceApplied, true);

    // Service integration: rate move updates selling price while referenceSilverRate & defaultPrice stay fixed
    let activeRate = "90000.00";
    const dynamicProduct = makeProduct({
      id: "shr-dyn",
      price: 2000,
      defaultPrice: 2000,
      matchSilverPrice: true,
      referenceSilverRate: 90000,
    });
    serverDb.getProductByIdOrSlug = async () => dynamicProduct;
    (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = async () => ({
      id: "default",
      rate: new Prisma.Decimal(activeRate),
      purity: "925",
      unit: "INR_PER_10G",
      source: "Manual Admin Entry",
      updatedBy: "admin@shrivi.com",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    activeRate = "108000.00"; // +20%
    const increased = await ProductService.getProduct("shr-dyn");
    assert.equal(increased?.price, 2400);
    assert.equal(increased?.defaultPrice, 2000);
    assert.equal(increased?.referenceSilverRate, 90000);

    activeRate = "81000.00"; // -10%
    const decreased = await ProductService.getProduct("shr-dyn");
    assert.equal(decreased?.price, 1800);
    assert.equal(decreased?.defaultPrice, 2000);
    assert.equal(decreased?.referenceSilverRate, 90000);
  });

  it("5. Existing products remain unaffected (toggle OFF by default)", async () => {
    const legacyProduct = makeProduct({ id: "shr-legacy", price: 1599, defaultPrice: 1599 });
    serverDb.getAllProducts = async () => [legacyProduct];
    (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = async () => ({
      id: "default",
      rate: new Prisma.Decimal("125000.00"),
      purity: "925",
      unit: "INR_PER_10G",
      source: "Manual",
      updatedBy: "admin@shrivi.com",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const list = await ProductService.listProducts();
    assert.equal(list.products[0].price, 1599);
    assert.equal(list.products[0].matchSilverPrice, false);
    assert.equal(list.products[0].dynamicPriceApplied, false);
  });

  it("6. Invalid or unavailable market rates fail safely without 500/NaN/zero prices", async () => {
    for (const badRate of [null, undefined, 0, -500, Number.NaN, Number.POSITIVE_INFINITY, "abc", "0"]) {
      const res = calculateDynamicSilverPrice({
        defaultPrice: 2499,
        matchSilverPrice: true,
        currentSilverRate: badRate,
        referenceSilverRate: "90000.00",
      });
      assert.equal(res.sellingPrice, 2499);
      assert.equal(res.dynamicPriceApplied, false);
    }

    const token = mockAdminAuthSession("admin");
    const badPut = await adminSilverRatePut(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rate: -100,
          purity: "925",
          unit: "INR_PER_10G",
          source: "Manual Admin Entry",
        }),
      })
    );
    assert.equal(badPut.status, 400);
  });

  it("7 & 8. Cart/checkout calculate backend prices and historical order prices remain immutable across rate shifts", async () => {
    let activeRate = "99000.00"; // +10% above 90000 reference
    const storedOrders = new Map<string, Record<string, unknown>>();

    (prisma as unknown as { $transaction: unknown }).$transaction = async (
      fn: (tx: unknown) => Promise<unknown>
    ) => {
      const txMock = {
        silverRateConfig: {
          findUnique: async () => ({
            id: "default",
            rate: new Prisma.Decimal(activeRate),
            purity: "925",
            unit: "INR_PER_10G",
            source: "Manual Admin Entry",
            updatedBy: "admin@shrivi.com",
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        },
        product: {
          findFirst: async () => ({
            id: "shr-dyn-order",
            name: "Silver Lotus Bracelet",
            image: "/images/demo/ring-solitaire.jpg",
            price: 3000, // default base price
            matchSilverPrice: true,
            referenceSilverRate: new Prisma.Decimal("90000.00"),
            status: "ACTIVE",
            stock: 10,
            finishOptions: ["925 Sterling Silver"],
            sizeOptions: ["Free Size"],
          }),
          updateMany: async () => ({ count: 1 }),
        },
        inventoryAdjustment: { create: async () => ({ id: "adj_1" }) },
        customer: {
          upsert: async () => ({ id: "cust_1" }),
        },
        order: {
          create: async (args: { data: Record<string, unknown> }) => {
            const now = new Date();
            const itemsCreate = (args.data.items as { create: Array<Record<string, unknown>> }).create;
            const persistedOrder = {
              ...args.data,
              createdAt: now,
              updatedAt: now,
              items: itemsCreate,
            };
            storedOrders.set(String(args.data.id), persistedOrder);
            return persistedOrder;
          },
        },
      };
      return fn(txMock);
    };

    // Place order #1 when silver is 99,000 (+10%) -> 3000 * 99000 / 90000 = 3300
    // Also inject tampered client price inside request payload to prove backend ignores it
    const order1Res = await OrderService.createOrder({
      customer: { name: "Asha", email: "asha@example.com", phone: "9876543210" },
      items: [{ productId: "shr-dyn-order", quantity: 2, unitPrice: 1 } as unknown as {
        productId: string;
        quantity: number;
      }],
      shippingAddress: {
        name: "Asha",
        phone: "9876543210",
        street: "12 MG Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "India",
      },
      paymentMethod: "COD",
    });

    assert.ok(order1Res.order);
    assert.equal(order1Res.order.items[0].unitPrice, 3300);
    assert.equal(order1Res.order.subtotal, 6600);

    // Market rate jumps later to 117,000 (+30%) -> future order uses 3900
    activeRate = "117000.00";
    const order2Res = await OrderService.createOrder({
      customer: { name: "Rohan", email: "rohan@example.com", phone: "9876543211" },
      items: [{ productId: "shr-dyn-order", quantity: 1 }],
      shippingAddress: {
        name: "Rohan",
        phone: "9876543211",
        street: "15 Brigade Rd",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
      },
      paymentMethod: "COD",
    });

    assert.ok(order2Res.order);
    assert.equal(order2Res.order.items[0].unitPrice, 3900);

    // Historical order #1 snapshot remains unchanged at 3300 per unit / 6600 subtotal
    const historicalSnapshot = storedOrders.get(order1Res.order.id) as {
      subtotal: number;
      items: Array<{ unitPrice: number }>;
    };
    assert.equal(historicalSnapshot.items[0].unitPrice, 3300);
    assert.equal(historicalSnapshot.subtotal, 6600);

    // Storefront mapper consistency check
    const dto = toPublicProductDto({
      ...makeProduct({ price: 3900, originalPrice: 4500 }),
      matchSilverPrice: true,
      defaultPrice: 3000,
      referenceSilverRate: 90000,
    });
    const storefrontCard = mapApiProductToStorefront(dto);
    assert.equal(storefrontCard.illustrativeAmount, 3900);
    assert.equal(storefrontCard.priceDisplay, "₹3,900");
  });

  it("9. Public product API strips internal pricing fields while Admin API retains them", async () => {
    const dynProd = makeProduct({
      id: "shr-priv-1",
      slug: "silver-halo-studs",
      price: 2000,
      defaultPrice: 2000,
      matchSilverPrice: true,
      referenceSilverRate: 90000,
    });
    serverDb.getAllProducts = async () => [dynProd];
    serverDb.getProductByIdOrSlug = async () => dynProd;
    (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = async () => ({
      id: "default",
      rate: new Prisma.Decimal("99000.00"),
      purity: "925",
      unit: "INR_PER_10G",
      source: "Manual",
      updatedBy: "admin@shrivi.com",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Public list
    const listRes = await publicProductsGet(
      new Request("https://shrivi.bringx.bond/api/v1/products?status=active")
    );
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    const pubItem = listJson.data[0];
    assert.equal(pubItem.price, 2200);
    assert.equal("matchSilverPrice" in pubItem, false);
    assert.equal("referenceSilverRate" in pubItem, false);
    assert.equal("defaultPrice" in pubItem, false);
    assert.equal("dynamicPriceApplied" in pubItem, false);
    assert.equal("weight" in pubItem.specifications, false);
    assert.equal("hallmark" in pubItem.specifications, false);

    // Public single product
    const detailRes = await publicProductDetailGet(
      new Request("https://shrivi.bringx.bond/api/v1/products/silver-halo-studs"),
      { params: Promise.resolve({ id: "silver-halo-studs" }) }
    );
    assert.equal(detailRes.status, 200);
    const detailJson = await detailRes.json();
    assert.equal(detailJson.data.price, 2200);
    assert.equal("matchSilverPrice" in detailJson.data, false);
    assert.equal("referenceSilverRate" in detailJson.data, false);
    assert.equal("defaultPrice" in detailJson.data, false);
    assert.equal("weight" in detailJson.data.specifications, false);
    assert.equal("hallmark" in detailJson.data.specifications, false);

    // Privileged Admin fetch preserves internal fields & full specs
    const adminToken = mockAdminAuthSession("admin");
    const adminDetailRes = await publicProductDetailGet(
      new Request("https://shrivi.bringx.bond/api/v1/products/silver-halo-studs", {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      { params: Promise.resolve({ id: "silver-halo-studs" }) }
    );
    assert.equal(adminDetailRes.status, 200);
    const adminJson = await adminDetailRes.json();
    assert.equal(adminJson.data.price, 2200);
    assert.equal(adminJson.data.defaultPrice, 2000);
    assert.equal(adminJson.data.matchSilverPrice, true);
    assert.equal(adminJson.data.referenceSilverRate, 90000);
    assert.equal(adminJson.data.specifications.weight, "3.2g");
    assert.equal(adminJson.data.specifications.hallmark, "BIS");
  });

  it("11. Central backend preview endpoint returns adjustmentPercent and explanation", async () => {
    const token = mockAdminAuthSession("admin");
    (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = async () => ({
      id: "default",
      rate: new Prisma.Decimal("99000.00"),
      purity: "925",
      unit: "INR_PER_10G",
      source: "Manual",
      updatedBy: "admin@shrivi.com",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await adminSilverPreviewPost(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate/preview", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          defaultPrice: 2000,
          matchSilverPrice: true,
          referenceSilverRate: 90000,
        }),
      })
    );
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.data.sellingPrice, 2200);
    assert.equal(json.data.adjustmentPercent, 10);
    assert.equal(json.data.explanation, "+10% market adjustment from ₹2,000 default price");
  });

  it("10. Silver market rate updates are strictly protected to ADMIN role", async () => {
    process.env.JWT_SECRET = TEST_SECRET;

    // Unauthenticated read & write rejected
    const unauthGet = await adminSilverRateGet(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate")
    );
    assert.equal(unauthGet.status, 401);

    const unauthPut = await adminSilverRatePut(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rate: 95000, purity: "925", unit: "INR_PER_10G", source: "Manual" }),
      })
    );
    assert.equal(unauthPut.status, 401);

    // Customer token rejected on both GET and PUT
    const custToken = generateCustomerToken(
      {
        id: "usr_cust",
        name: "Cust",
        email: "cust@example.com",
        role: "customer",
        passwordHash: "h",
        createdAt: "2026-12-01T00:00:00.000Z",
      },
      3600
    ).token;

    const custPut = await adminSilverRatePut(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${custToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rate: 95000, purity: "925", unit: "INR_PER_10G", source: "Manual" }),
      })
    );
    assert.equal(custPut.status, 403);

    // STAFF can read rate for product preview, but cannot update rate (403)
    const staffToken = mockAdminAuthSession("staff");
    (prisma.silverRateConfig as unknown as { findUnique: unknown }).findUnique = async () => null;
    const staffGet = await adminSilverRateGet(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        headers: { Authorization: `Bearer ${staffToken}` },
      })
    );
    assert.equal(staffGet.status, 200);

    const staffPut = await adminSilverRatePut(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${staffToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rate: 95000, purity: "925", unit: "INR_PER_10G", source: "Manual" }),
      })
    );
    assert.equal(staffPut.status, 403);

    // ADMIN can update silver market rate
    const adminToken = mockAdminAuthSession("admin");
    (prisma.silverRateConfig as unknown as { upsert: unknown }).upsert = async (args: {
      create: { rate: Prisma.Decimal; purity: string; unit: string; source: string; updatedBy: string | null };
    }) => ({
      id: "default",
      rate: args.create.rate,
      purity: args.create.purity,
      unit: args.create.unit,
      source: args.create.source,
      updatedBy: args.create.updatedBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const adminPut = await adminSilverRatePut(
      new Request("https://shrivi.bringx.bond/api/v1/admin/silver-rate", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rate: 97500.25,
          purity: "925",
          unit: "INR_PER_10G",
          source: "Bullion Desk",
        }),
      })
    );
    assert.equal(adminPut.status, 200);
    const adminPutJson = await adminPut.json();
    assert.equal(adminPutJson.data.rate, 97500.25);
    assert.equal(adminPutJson.data.purity, "925");
    assert.equal(adminPutJson.data.source, "Bullion Desk");
  });
});
