import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { Prisma } from "@prisma/client";
import { validateShippingAddress } from "../src/lib/shipping-address";
import { OrderService } from "../src/server/services/orderService";
import { serverDb } from "../src/server/db/database";
import { prisma } from "../src/server/db/prisma";
import { generateAdminToken, generateToken } from "../src/server/auth/tokens";
import { hasPermission } from "../src/server/auth/permissions";
import { POST as confirmCodPost } from "../src/app/api/v1/orders/[id]/confirm-cod-payment/route";

const TEST_SECRET = "test_shrivi_order_cod_jwt_secret_minimum_32_characters";
const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_TRANSACTION = prisma.$transaction.bind(prisma);
const ORIGINAL_ADMIN_SESSION_FIND = prisma.adminSession.findUnique.bind(prisma.adminSession);
const ORIGINAL_ADMIN_SESSION_UPDATE = prisma.adminSession.updateMany.bind(prisma.adminSession);
const ORIGINAL_CUSTOMER_FIND_MANY = prisma.customer.findMany.bind(prisma.customer);
const ORIGINAL_CUSTOMER_COUNT = prisma.customer.count.bind(prisma.customer);
const ORIGINAL_CUSTOMER_AGG = prisma.customer.aggregate.bind(prisma.customer);

function restoreEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) delete process.env[key];
  }
  for (const [key, val] of Object.entries(ORIGINAL_ENV)) {
    process.env[key] = val;
  }
}

function mockSessionLookup(role: "ADMIN" | "STAFF", email: string, tokenId: string) {
  prisma.adminSession.findUnique = (async () => ({
    id: "sess_test",
    tokenId,
    userId: `user_${role.toLowerCase()}`,
    expiresAt: new Date(Date.now() + 3600_000),
    revokedAt: null,
    user: {
      id: `user_${role.toLowerCase()}`,
      name: `Test ${role}`,
      email,
      role,
      phone: "9876543210",
      createdAt: new Date(),
    },
  })) as unknown as typeof prisma.adminSession.findUnique;

  prisma.adminSession.updateMany = (async () => ({ count: 1 })) as unknown as typeof prisma.adminSession.updateMany;
}

describe("SHRIVI Shipping Address Validation, Customer Latest Address & COD Confirmation", () => {
  afterEach(() => {
    restoreEnv();
    prisma.$transaction = ORIGINAL_TRANSACTION;
    prisma.adminSession.findUnique = ORIGINAL_ADMIN_SESSION_FIND;
    prisma.adminSession.updateMany = ORIGINAL_ADMIN_SESSION_UPDATE;
    prisma.customer.findMany = ORIGINAL_CUSTOMER_FIND_MANY;
    prisma.customer.count = ORIGINAL_CUSTOMER_COUNT;
    prisma.customer.aggregate = ORIGINAL_CUSTOMER_AGG;
  });

  it("accepts a valid Indian shipping address without truncating or replacing fields", () => {
    const res = validateShippingAddress({
      street: "42B, Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400050",
      country: "India",
    });
    assert.equal(res.valid, true);
    if (res.valid) {
      assert.deepEqual(res.address, {
        street: "42B, Linking Road, Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050",
        country: "India",
      });
    }
  });

  it("rejects 1-character street/city/state, invalid Indian PIN codes, and missing country in OrderService.createOrder", async () => {
    const baseInput = {
      customer: { name: "Asha", email: "asha@example.com", phone: "9876543210" },
      items: [{ productId: "shr-001", quantity: 1 }],
      paymentMethod: "Cash on Delivery",
    };

    const shortStreet = await OrderService.createOrder({
      ...baseInput,
      shippingAddress: {
        name: "Asha",
        phone: "9876543210",
        street: "1",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "India",
      },
    });
    assert.match(shortStreet.error || "", /Street address/i);

    const shortCity = await OrderService.createOrder({
      ...baseInput,
      shippingAddress: {
        name: "Asha",
        phone: "9876543210",
        street: "12 MG Road",
        city: "A",
        state: "Maharashtra",
        pincode: "400001",
        country: "India",
      },
    });
    assert.match(shortCity.error || "", /City/i);

    const badPin = await OrderService.createOrder({
      ...baseInput,
      shippingAddress: {
        name: "Asha",
        phone: "9876543210",
        street: "12 MG Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "000123",
        country: "India",
      },
    });
    assert.match(badPin.error || "", /PIN code/i);

    const missingCountry = await OrderService.createOrder({
      ...baseInput,
      shippingAddress: {
        name: "Asha",
        phone: "9876543210",
        street: "12 MG Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "",
      },
    });
    assert.match(missingCountry.error || "", /Country/i);
  });

  it("populates latestOrderAddress on Customer DTO while keeping saved addresses separate and handling zero-order customers", async () => {
    process.env.DATABASE_URL = "postgresql://shrivi_qa:pass@127.0.0.1:5432/shrivi_qa_test";

    prisma.customer.findMany = (async () => [
      {
        id: "cust_1",
        name: "Guest Buyer",
        email: "guest@example.com",
        phone: "9876543210",
        totalOrders: 1,
        totalSpent: 1441,
        status: "active",
        createdAt: new Date("2026-12-08T06:52:55Z"),
        updatedAt: new Date("2026-12-08T06:52:55Z"),
        addresses: [],
        orders: [
          {
            id: "ORD-2026-113190",
            createdAt: new Date("2026-12-08T06:52:55Z"),
            shippingStreet: "12 MG Road",
            shippingCity: "Mumbai",
            shippingState: "Maharashtra",
            shippingPincode: "400001",
            shippingCountry: "India",
          },
        ],
      },
      {
        id: "cust_2",
        name: "Zero Orders User",
        email: "zero@example.com",
        phone: "9876543211",
        totalOrders: 0,
        totalSpent: 0,
        status: "active",
        createdAt: new Date("2026-12-08T06:55:00Z"),
        updatedAt: new Date("2026-12-08T06:55:00Z"),
        addresses: [],
        orders: [],
      },
    ]) as unknown as typeof prisma.customer.findMany;
    prisma.customer.count = (async () => 2) as typeof prisma.customer.count;
    prisma.customer.aggregate = (async () => ({
      _count: { _all: 2 },
      _avg: { totalSpent: 720 },
    })) as unknown as typeof prisma.customer.aggregate;

    const result = await serverDb.getCustomersPaginated({ page: 1, limit: 25 });
    assert.equal(result.customers.length, 2);
    assert.equal(result.customers[0].addresses.length, 0);
    assert.deepEqual(result.customers[0].latestOrderAddress, {
      orderId: "ORD-2026-113190",
      orderCreatedAt: "2026-12-08T06:52:55.000Z",
      street: "12 MG Road",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400001",
      country: "India",
    });
    assert.equal(result.customers[1].latestOrderAddress, null);
  });

  it("delivering a COD order does not automatically change paymentStatus to PAID", async () => {
    let updatedData: Record<string, unknown> | null = null;
    const baseRow = {
      id: "ORD-2026-999001",
      customerId: "cust_1",
      customerName: "Test Buyer",
      customerEmail: "buyer@example.com",
      customerPhone: "9876543210",
      shippingStreet: "12 MG Road",
      shippingCity: "Mumbai",
      shippingState: "Maharashtra",
      shippingPincode: "400001",
      shippingCountry: "India",
      subtotal: 1399,
      discount: 0,
      tax: 42,
      shippingFee: 0,
      totalAmount: 1441,
      couponCode: null,
      paymentStatus: "PENDING",
      paymentMethod: "Cash on Delivery",
      paymentId: null,
      razorpayOrderId: null,
      orderStatus: "SHIPPED",
      courierName: "BlueDart",
      trackingNumber: "BD123456",
      trackingUrl: null,
      notes: null,
      createdAt: new Date("2026-12-08T06:52:55Z"),
      updatedAt: new Date("2026-12-08T06:52:55Z"),
      items: [],
    };

    prisma.$transaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        order: {
          findUnique: async () => ({
            ...baseRow,
            orderStatus: updatedData ? "DELIVERED" : "SHIPPED",
          }),
          update: async (args: { data: Record<string, unknown> }) => {
            updatedData = args.data;
            return baseRow;
          },
        },
      };
      return fn(tx);
    }) as unknown as typeof prisma.$transaction;

    const updated = await OrderService.updateOrderStatus(
      "ORD-2026-999001",
      "delivered",
      undefined,
      "qa-admin@shrivi.test"
    );
    assert.ok(updated);
    assert.equal(updated.orderStatus, "delivered");
    assert.equal(updated.paymentStatus, "pending");
    assert.equal((updatedData as { paymentStatus?: unknown } | null)?.paymentStatus, undefined);
  });

  it("enforces ADMIN-only authorization, blocks Razorpay/already-PAID orders, and creates audit trail on COD confirmation", async () => {
    process.env.JWT_SECRET = TEST_SECRET;

    assert.equal(hasPermission("admin", "payments:write"), true);
    assert.equal(hasPermission("staff", "payments:write"), false);
    assert.equal(hasPermission("customer", "payments:write"), false);

    // 1. Unauthenticated request -> 401
    const unauthRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-1/confirm-cod-payment", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "ORD-1" }) }
    );
    assert.equal(unauthRes.status, 401);

    // 2. Customer token -> 403
    const custToken = generateToken({
      id: "cust_user_1",
      name: "Customer",
      email: "customer@example.com",
      passwordHash: "hash_not_used",
      role: "customer",
      createdAt: new Date().toISOString(),
    });
    const custRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-1/confirm-cod-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${custToken}` },
      }),
      { params: Promise.resolve({ id: "ORD-1" }) }
    );
    assert.equal(custRes.status, 403);

    // 3. STAFF admin session -> 403
    const staffToken = generateAdminToken(
      {
        id: "user_staff",
        name: "Staff",
        email: "staff@shrivi.test",
        passwordHash: "hash_not_used",
        role: "staff",
        createdAt: new Date().toISOString(),
      },
      3600
    );
    mockSessionLookup("STAFF", "staff@shrivi.test", staffToken.tokenId);
    const staffRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-1/confirm-cod-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${staffToken.token}` },
      }),
      { params: Promise.resolve({ id: "ORD-1" }) }
    );
    assert.equal(staffRes.status, 403);

    // 4. ADMIN session with Razorpay order -> 409
    const adminToken = generateAdminToken(
      {
        id: "user_admin",
        name: "Admin",
        email: "qa-admin@shrivi.test",
        passwordHash: "hash_not_used",
        role: "admin",
        createdAt: new Date().toISOString(),
      },
      3600
    );
    mockSessionLookup("ADMIN", "qa-admin@shrivi.test", adminToken.tokenId);

    const makeOrderRow = (overrides: Record<string, unknown> = {}) => ({
      id: "ORD-2026-113190",
      customerId: "cust_1",
      customerName: "QA Buyer",
      customerEmail: "qa@example.com",
      customerPhone: "9876543210",
      shippingStreet: "12 MG Road",
      shippingCity: "Mumbai",
      shippingState: "Maharashtra",
      shippingPincode: "400001",
      shippingCountry: "India",
      subtotal: 1399,
      discount: 0,
      tax: 42,
      shippingFee: 0,
      totalAmount: 1441,
      couponCode: null,
      paymentStatus: "PENDING",
      paymentMethod: "Cash on Delivery",
      paymentId: null,
      razorpayOrderId: null,
      orderStatus: "DELIVERED",
      courierName: null,
      trackingNumber: null,
      trackingUrl: null,
      notes: null,
      createdAt: new Date("2026-12-08T06:52:55Z"),
      updatedAt: new Date("2026-12-08T06:52:55Z"),
      items: [],
      ...overrides,
    });

    prisma.$transaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        order: {
          findUnique: async () =>
            makeOrderRow({ paymentMethod: "Razorpay Online (UPI / Cards / NetBanking)" }),
        },
      };
      return fn(tx);
    }) as unknown as typeof prisma.$transaction;

    const razorpayRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-2026-113190/confirm-cod-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken.token}` },
      }),
      { params: Promise.resolve({ id: "ORD-2026-113190" }) }
    );
    assert.equal(razorpayRes.status, 409);

    // 5. ADMIN session with already-PAID COD order -> 409
    prisma.$transaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        order: {
          findUnique: async () => makeOrderRow({ paymentStatus: "PAID" }),
        },
      };
      return fn(tx);
    }) as unknown as typeof prisma.$transaction;

    const alreadyPaidRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-2026-113190/confirm-cod-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken.token}` },
      }),
      { params: Promise.resolve({ id: "ORD-2026-113190" }) }
    );
    assert.equal(alreadyPaidRes.status, 409);

    // 6. ADMIN session with eligible PENDING COD order -> 200 + audit record
    let currentPaymentStatus = "PENDING";
    let createdAuditTx: Record<string, unknown> | null = null;
    prisma.$transaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        order: {
          findUnique: async () =>
            makeOrderRow({
              paymentStatus: currentPaymentStatus,
              paymentId: currentPaymentStatus === "PAID" ? "COD-ORD-2026-113190" : null,
            }),
          updateMany: async () => {
            if (currentPaymentStatus !== "PENDING") return { count: 0 };
            currentPaymentStatus = "PAID";
            return { count: 1 };
          },
        },
        paymentTransaction: {
          create: async (args: { data: Record<string, unknown> }) => {
            createdAuditTx = args.data;
            return { id: "ptx_cod_1", ...args.data };
          },
        },
      };
      return fn(tx);
    }) as unknown as typeof prisma.$transaction;

    const successRes = await confirmCodPost(
      new Request("http://127.0.0.1:3000/api/v1/orders/ORD-2026-113190/confirm-cod-payment", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken.token}` },
      }),
      { params: Promise.resolve({ id: "ORD-2026-113190" }) }
    );
    assert.equal(successRes.status, 200);
    const body = (await successRes.json()) as {
      success: boolean;
      data: { paymentStatus: string; paymentId: string; codAudit: { confirmedByEmail: string } };
      audit: { transactionId: string; confirmedByEmail: string; confirmedAt: string };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.paymentStatus, "paid");
    assert.equal(body.data.paymentId, "COD-ORD-2026-113190");
    assert.equal(body.audit.confirmedByEmail, "qa-admin@shrivi.test");
    assert.ok(createdAuditTx);
    assert.equal((createdAuditTx as { gateway: string }).gateway, "COD");
    assert.equal((createdAuditTx as { status: string }).status, "SUCCESS");
    assert.equal(
      ((createdAuditTx as { rawPayload: { event: string } }).rawPayload).event,
      "COD_PAYMENT_CONFIRMED"
    );
    // Prevent unused import lint warning
    assert.equal(typeof Prisma.Decimal, "function");
  });
});
