import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateAddToCart } from "../src/lib/cart-utils";
import {
  buildProductAccordions,
  getVerifiedPurityBadge,
  isValidIndianPincode,
} from "../src/lib/product-content";
import { prisma } from "../src/server/db/prisma";
import { OrderService } from "../src/server/services/orderService";
import type { CartItem, Product } from "../src/types";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod_1",
    slug: "test-ring",
    name: "Test Silver Ring",
    sku: "SHR-TEST-001",
    category: "rings",
    collection: "everyday-elegance",
    priceDisplay: "₹2,499",
    illustrativeAmount: 2499,
    stock: 5,
    status: "active",
    image: "https://res.cloudinary.com/demo/image/upload/test.jpg",
    gallery: ["https://res.cloudinary.com/demo/image/upload/test.jpg"],
    description: "Test product",
    finishOptions: ["Silver"],
    sizeOptions: ["6", "7"],
    specifications: {
      metal: "925 Sterling Silver",
      purity: "925 BIS Hallmarked",
      plating: "Rhodium",
      stone: "Cubic Zirconia",
    },
    ...overrides,
  };
}

describe("Phase 2.1 Fix 1 (C-03): evaluateAddToCart synchronous stock validation", () => {
  it("adds available stock and returns ok: true with updated cart", () => {
    const product = makeProduct({ stock: 3 });
    const res = evaluateAddToCart([], product, 2, "Silver", "6");
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.nextCart.length, 1);
      assert.equal(res.nextCart[0].quantity, 2);
      assert.match(res.message, /added to bag/i);
    }
  });

  it("rejects zero stock and unavailable products", () => {
    const outOfStock = makeProduct({ stock: 0 });
    const r1 = evaluateAddToCart([], outOfStock, 1);
    assert.equal(r1.ok, false);
    if (!r1.ok) assert.equal(r1.reason, "out_of_stock");

    const draft = makeProduct({ status: "draft", stock: 5 });
    const r2 = evaluateAddToCart([], draft, 1);
    assert.equal(r2.ok, false);
    if (!r2.ok) assert.equal(r2.reason, "unavailable");
  });

  it("rejects invalid quantities and quantities exceeding available stock across variants", () => {
    const product = makeProduct({ stock: 3 });
    const invalid = evaluateAddToCart([], product, 0);
    assert.equal(invalid.ok, false);
    if (!invalid.ok) assert.equal(invalid.reason, "invalid_quantity");

    const existingCart: CartItem[] = [
      { product, quantity: 2, selectedFinish: "Silver", selectedSize: "6" },
    ];
    const exceedDifferentSize = evaluateAddToCart(existingCart, product, 2, "Silver", "7");
    assert.equal(exceedDifferentSize.ok, false);
    if (!exceedDifferentSize.ok) assert.equal(exceedDifferentSize.reason, "exceeds_stock");
  });

  it("increments existing matching cart line when stock permits", () => {
    const product = makeProduct({ stock: 4 });
    const existingCart: CartItem[] = [
      { product, quantity: 1, selectedFinish: "Silver", selectedSize: "6" },
    ];
    const res = evaluateAddToCart(existingCart, product, 2, "Silver", "6");
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.nextCart.length, 1);
      assert.equal(res.nextCart[0].quantity, 3);
    }
  });
});

describe("Phase 2.1 Fix 3 (F-02): PDP Indian PIN validation", () => {
  it("accepts valid 6-digit Indian PIN codes and rejects invalid inputs", () => {
    assert.equal(isValidIndianPincode("560001"), true);
    assert.equal(isValidIndianPincode("110001"), true);
    assert.equal(isValidIndianPincode("000001"), false);
    assert.equal(isValidIndianPincode("abcdef"), false);
    assert.equal(isValidIndianPincode("12345"), false);
    assert.equal(isValidIndianPincode("1234567"), false);
    assert.equal(isValidIndianPincode(""), false);
  });
});

describe("Phase 2.1 Fix 4 (A-04): Conditional product specification claims", () => {
  it("includes verified specs and certification wording when explicitly provided", () => {
    const product = makeProduct();
    const accordions = buildProductAccordions(product);
    const details = accordions.find((a) => a.id === "details")!;
    const packaging = accordions.find((a) => a.id === "packaging")!;
    assert.match(details.content, /925 Sterling Silver/);
    assert.match(details.content, /Rhodium/);
    assert.match(packaging.content, /purity documentation/i);

    const badge = getVerifiedPurityBadge(product);
    assert.equal(badge.title, "925 BIS Hallmarked");
    assert.equal(badge.subtitle, "925 Sterling Silver");
  });

  it("renders partial specs without inventing missing fields or hallmark claims", () => {
    const partial = makeProduct({
      specifications: { metal: "Sterling Silver" },
    });
    const accordions = buildProductAccordions(partial);
    const details = accordions.find((a) => a.id === "details")!;
    const packaging = accordions.find((a) => a.id === "packaging")!;
    assert.match(details.content, /Sterling Silver/);
    assert.doesNotMatch(details.content, /rhodium|zirconia|925/i);
    assert.doesNotMatch(packaging.content, /BIS Hallmark Certificate/i);
    assert.equal(getVerifiedPurityBadge(partial).title, "Sterling Silver");
  });

  it("uses neutral wording when specifications are missing or placeholders", () => {
    const missing = makeProduct({
      specifications: { metal: "TBD", purity: "unverified", plating: "N/A", stone: "" },
    });
    const accordions = buildProductAccordions(missing);
    const details = accordions.find((a) => a.id === "details")!;
    const packaging = accordions.find((a) => a.id === "packaging")!;
    assert.match(details.content, /currently being verified/i);
    assert.doesNotMatch(details.content, /925|rhodium|zirconia|bis/i);
    assert.doesNotMatch(packaging.content, /BIS Hallmark Certificate/i);
    assert.deepEqual(getVerifiedPurityBadge(missing), {
      title: "Quality Checked",
      subtitle: "SHRIVI Studio",
    });
  });
});

describe("Phase 2.1 Fix 2 (G-02): Durable DB-backed checkout idempotency", () => {
  it("replays identical requests, rejects payload mismatches with 409, and rolls back cleanly on failures", async () => {
    const origTransaction = prisma.$transaction.bind(prisma);
    const origIdemFind = prisma.orderIdempotencyKey.findUnique.bind(prisma.orderIdempotencyKey);
    const origIdemDeleteMany = prisma.orderIdempotencyKey.deleteMany.bind(prisma.orderIdempotencyKey);
    const origOrderFind = prisma.order.findUnique.bind(prisma.order);

    const idemStore = new Map<
      string,
      { id: string; keyHash: string; requestHash: string; orderId: string; expiresAt: Date }
    >();
    const orderStore = new Map<string, Record<string, unknown>>();
    let orderSeq = 0;
    let shouldFailNextTx = false;

    const baseInput = {
      customer: { name: "Asha Rao", email: "asha@example.test", phone: "9876543210" },
      items: [{ productId: "prod_1", quantity: 1, finish: "Silver", size: "6" }],
      shippingAddress: {
        name: "Asha Rao",
        phone: "9876543210",
        street: "12 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
      },
      paymentMethod: "Cash on Delivery",
      idempotencyKey: "idem-test-001",
    };

    try {
      (prisma.orderIdempotencyKey as unknown as { findUnique: unknown }).findUnique = async ({
        where,
      }: {
        where: { keyHash: string };
      }) => idemStore.get(where.keyHash) ?? null;

      (prisma.orderIdempotencyKey as unknown as { deleteMany: unknown }).deleteMany = async () => ({
        count: 0,
      });

      (prisma.order as unknown as { findUnique: unknown }).findUnique = async ({
        where,
      }: {
        where: { id: string };
      }) => orderStore.get(where.id) ?? null;

      (prisma as unknown as { $transaction: unknown }).$transaction = async (
        fn: (tx: unknown) => Promise<unknown>
      ) => {
        if (shouldFailNextTx) {
          shouldFailNextTx = false;
          throw new Error("Simulated stock failure");
        }
        const pendingIdem: Array<{
          id: string;
          keyHash: string;
          requestHash: string;
          orderId: string;
          expiresAt: Date;
        }> = [];
        const tx = {
          silverRateConfig: { findUnique: async () => null },
          product: {
            findFirst: async () => ({
              id: "prod_1",
              name: "Test Silver Ring",
              price: 2499,
              stock: 5,
              status: "ACTIVE",
              image: "https://res.cloudinary.com/demo/image/upload/test.jpg",
              finishOptions: ["Silver"],
              sizeOptions: ["6"],
              matchSilverPrice: false,
              referenceSilverRate: null,
            }),
            findUnique: async () => ({
              id: "prod_1",
              name: "Test Silver Ring",
              price: 2499,
              stock: 5,
              status: "ACTIVE",
              image: "https://res.cloudinary.com/demo/image/upload/test.jpg",
              finishOptions: ["Silver"],
              sizeOptions: ["6"],
              matchSilverPrice: false,
              referenceSilverRate: null,
            }),
            updateMany: async () => ({ count: 1 }),
          },
          inventoryAdjustment: { create: async () => ({}) },
          customer: {
            upsert: async () => ({ id: "cust_1" }),
          },
          order: {
            create: async ({ data }: { data: Record<string, unknown> }) => {
              orderSeq += 1;
              const now = new Date();
              const row = {
                ...data,
                id: `ORD-TEST-${orderSeq}`,
                createdAt: now,
                updatedAt: now,
                items: [
                  {
                    productId: "prod_1",
                    productName: "Test Silver Ring",
                    productImage: "https://res.cloudinary.com/demo/image/upload/test.jpg",
                    quantity: 1,
                    unitPrice: 2499,
                    totalPrice: 2499,
                    finish: "Silver",
                    size: "6",
                  },
                ],
              };
              orderStore.set(row.id, row);
              return row;
            },
          },
          orderIdempotencyKey: {
            create: async ({
              data,
            }: {
              data: { keyHash: string; requestHash: string; orderId: string; expiresAt: Date };
            }) => {
              if (idemStore.has(data.keyHash)) {
                const err = new Error("Unique constraint failed") as Error & { code: string };
                err.code = "P2002";
                throw err;
              }
              const rec = { id: `idem_${pendingIdem.length + 1}`, ...data };
              pendingIdem.push(rec);
              return rec;
            },
          },
        };
        const out = await fn(tx);
        for (const rec of pendingIdem) {
          idemStore.set(rec.keyHash, rec);
        }
        return out;
      };

      // 1. Failed transaction leaves no stuck idempotency record
      shouldFailNextTx = true;
      const failed = await OrderService.createOrder(baseInput);
      assert.match(failed.error || "", /Simulated stock failure/);
      assert.equal(idemStore.size, 0);

      // 2. Retry after failure succeeds
      const firstOk = await OrderService.createOrder(baseInput);
      assert.ok(firstOk.order?.id, firstOk.error);
      assert.equal(idemStore.size, 1);
      assert.equal(orderSeq, 1);

      // 3. Repeated identical request replays existing order without creating a duplicate
      const replay = await OrderService.createOrder(baseInput);
      assert.equal(replay.idempotentReplay, true);
      assert.equal(replay.order?.id, firstOk.order?.id);
      assert.equal(orderSeq, 1);

      // 4. Same key with a different payload returns 409 Conflict
      const conflict = await OrderService.createOrder({
        ...baseInput,
        items: [{ productId: "prod_1", quantity: 2, finish: "Silver", size: "6" }],
      });
      assert.equal(conflict.status, 409);
      assert.match(conflict.error || "", /different order request payload/i);

      // 5. Independent idempotency key creates a new order
      const secondOk = await OrderService.createOrder({
        ...baseInput,
        idempotencyKey: "idem-test-002",
      });
      assert.ok(secondOk.order?.id);
      assert.notEqual(secondOk.order?.id, firstOk.order?.id);
      assert.equal(orderSeq, 2);
    } finally {
      (prisma as unknown as { $transaction: typeof prisma.$transaction }).$transaction = origTransaction;
      (prisma.orderIdempotencyKey as unknown as { findUnique: typeof prisma.orderIdempotencyKey.findUnique }).findUnique =
        origIdemFind;
      (prisma.orderIdempotencyKey as unknown as { deleteMany: typeof prisma.orderIdempotencyKey.deleteMany }).deleteMany =
        origIdemDeleteMany;
      (prisma.order as unknown as { findUnique: typeof prisma.order.findUnique }).findUnique = origOrderFind;
    }
  });
});
