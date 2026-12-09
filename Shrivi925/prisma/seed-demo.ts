/**
 * SHRIVI Local QA Private Owner Demo Data Seeder (Idempotent & Strictly Fictional)
 *
 * Protected by strict local QA DB identity guard (127.0.0.1:5432 / shrivi_qa_test / shrivi_qa).
 * Seeds synthetic demo data only (`@demo.shrivi.invalid`, `ORD-DEMO-*`, `DEMO-SLV-*`, `90000xxxxx`).
 * Preserves existing business/QA records cleanly and never contacts Neon or payment gateways.
 *
 * Run via:
 *   npm run qa:seed-demo
 */

import {
  AddressType,
  DiscountType,
  OrderStatus,
  PaymentStatus,
  Prisma,
  PrismaClient,
  ProductStatus,
} from "@prisma/client";
import { assertSafeDatabaseIdentity } from "./db-safety-guard.mjs";

const prisma = new PrismaClient();

const DEMO_CATEGORIES = [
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

const DEMO_PRODUCTS = [
  {
    id: "shr-demo-001",
    slug: "demo-lunar-solitaire-ring",
    sku: "DEMO-SLV-001",
    name: "[DEMO] Lunar Solitaire 925 Ring",
    categorySlug: "rings",
    collection: "timeless-classics",
    badge: "Bestseller",
    price: 2000,
    originalPrice: 2899,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 18,
    image: "/images/demo/ring-solitaire.jpg",
    isNewArrival: false,
    isBestseller: true,
  },
  {
    id: "shr-demo-002",
    slug: "demo-celestial-drop-earrings",
    sku: "DEMO-SLV-002",
    name: "[DEMO] Celestial Zircon Drop Earrings",
    categorySlug: "earrings",
    collection: "everyday-elegance",
    badge: "New",
    price: 2400,
    originalPrice: 3200,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 4,
    image: "/images/demo/cat-earrings.jpg",
    isNewArrival: true,
    isBestseller: true,
  },
  {
    id: "shr-demo-003",
    slug: "demo-regal-link-chain",
    sku: "DEMO-SLV-003",
    name: "[DEMO] Regal Curb Silver Chain",
    categorySlug: "necklaces",
    collection: "statement-silver",
    badge: "Silver Synced",
    price: 4500,
    originalPrice: 5400,
    matchSilverPrice: true,
    referenceSilverRate: "86363.64",
    stock: 9,
    image: "/images/demo/cat-chains.jpg",
    isNewArrival: false,
    isBestseller: true,
  },
  {
    id: "shr-demo-004",
    slug: "demo-atelier-tennis-bracelet",
    sku: "DEMO-SLV-004",
    name: "[DEMO] Atelier Tennis Silver Bracelet",
    categorySlug: "bracelets",
    collection: "timeless-classics",
    badge: null,
    price: 3600,
    originalPrice: 4499,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 6,
    image: "/images/demo/cat-bracelets.jpg",
    isNewArrival: false,
    isBestseller: false,
  },
  {
    id: "shr-demo-005",
    slug: "demo-aura-pendant-set",
    sku: "DEMO-SLV-005",
    name: "[DEMO] Aura Halo Pendant",
    categorySlug: "pendants",
    collection: "everyday-elegance",
    badge: null,
    price: 1800,
    originalPrice: 2399,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 22,
    image: "/images/demo/cat-pendants.jpg",
    isNewArrival: true,
    isBestseller: false,
  },
  {
    id: "shr-demo-006",
    slug: "demo-heritage-oxidised-payal",
    sku: "DEMO-SLV-006",
    name: "[DEMO] Heritage Bell Silver Payal",
    categorySlug: "anklets",
    collection: "statement-silver",
    badge: "Limited",
    price: 3100,
    originalPrice: 3999,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 3,
    image: "/images/demo/cat-anklets.jpg",
    isNewArrival: false,
    isBestseller: false,
  },
  {
    id: "shr-demo-007",
    slug: "demo-signet-silver-kada",
    sku: "DEMO-SLV-007",
    name: "[DEMO] Signet Hammered 925 Kada",
    categorySlug: "men",
    collection: "modern-essentials",
    badge: null,
    price: 4200,
    originalPrice: 4999,
    matchSilverPrice: true,
    referenceSilverRate: "90000.00",
    stock: 11,
    image: "/images/demo/cat-men.jpg",
    isNewArrival: true,
    isBestseller: false,
  },
  {
    id: "shr-demo-008",
    slug: "demo-bridal-choker-suite",
    sku: "DEMO-SLV-008",
    name: "[DEMO] Bridal Kundan Silver Set",
    categorySlug: "sets",
    collection: "statement-silver",
    badge: "Fixed Price",
    price: 8999,
    originalPrice: 10999,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 5,
    image: "/images/demo/cat-sets.jpg",
    isNewArrival: false,
    isBestseller: true,
  },
  {
    id: "shr-demo-009",
    slug: "demo-everyday-studs-classic",
    sku: "DEMO-SLV-009",
    name: "[DEMO] Minimal Pearl Stud Earrings",
    categorySlug: "earrings",
    collection: "everyday-elegance",
    badge: null,
    price: 1299,
    originalPrice: 1799,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 28,
    image: "/images/demo/cat-earrings.jpg",
    isNewArrival: false,
    isBestseller: false,
  },
  {
    id: "shr-demo-010",
    slug: "demo-duo-promise-band",
    sku: "DEMO-SLV-010",
    name: "[DEMO] Classic Couple 925 Band",
    categorySlug: "rings",
    collection: "timeless-classics",
    badge: null,
    price: 1699,
    originalPrice: 2199,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 16,
    image: "/images/demo/cat-rings.jpg",
    isNewArrival: false,
    isBestseller: false,
  },
  {
    id: "shr-demo-011",
    slug: "demo-atelier-charm-bangle",
    sku: "DEMO-SLV-011",
    name: "[DEMO] Sculpted Charm Silver Bangle",
    categorySlug: "bracelets",
    collection: "modern-essentials",
    badge: null,
    price: 2799,
    originalPrice: 3499,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 0,
    image: "/images/demo/cat-bracelets.jpg",
    isNewArrival: false,
    isBestseller: false,
  },
  {
    id: "shr-demo-012",
    slug: "demo-box-chain-minimal",
    sku: "DEMO-SLV-012",
    name: "[DEMO] Rhodium Box Link Chain",
    categorySlug: "necklaces",
    collection: "modern-essentials",
    badge: null,
    price: 1599,
    originalPrice: 1999,
    matchSilverPrice: false,
    referenceSilverRate: null,
    stock: 24,
    image: "/images/demo/cat-chains.jpg",
    isNewArrival: true,
    isBestseller: false,
  },
] as const;

const DEMO_CUSTOMERS = [
  {
    id: "cust_demo_01",
    name: "Aarav Kulkarni [DEMO]",
    email: "aarav.kulkarni@demo.shrivi.invalid",
    phone: "+919000000001",
    street: "101 Demo Enclave, Sample Nagar",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
  },
  {
    id: "cust_demo_02",
    name: "Meera Deshmukh [DEMO]",
    email: "meera.deshmukh@demo.shrivi.invalid",
    phone: "+919000000002",
    street: "202 Synthetic Heights, Demo Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
  },
  {
    id: "cust_demo_03",
    name: "Kabir Nair [DEMO]",
    email: "kabir.nair@demo.shrivi.invalid",
    phone: "+919000000003",
    street: "303 Preview Arcade, Demo Layout",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
  },
  {
    id: "cust_demo_04",
    name: "Diya Sharma [DEMO]",
    email: "diya.sharma@demo.shrivi.invalid",
    phone: "+919000000004",
    street: "404 Showcase Villas, Model Town",
    city: "Jaipur",
    state: "Rajasthan",
    pincode: "302001",
  },
  {
    id: "cust_demo_05",
    name: "Rohan Iyer [DEMO]",
    email: "rohan.iyer@demo.shrivi.invalid",
    phone: "+919000000005",
    street: "505 Sandbox Park, Sample Street",
    city: "Chennai",
    state: "Tamil Nadu",
    pincode: "600001",
  },
  {
    id: "cust_demo_06",
    name: "Tara Menon [DEMO]",
    email: "tara.menon@demo.shrivi.invalid",
    phone: "+919000000006",
    street: "606 Staging Court, Demo Cross",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500001",
  },
] as const;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  const verified = await assertSafeDatabaseIdentity(prisma, {
    operation: "prisma/seed-demo.ts",
    requireLocalQa: true,
  });
  console.log(
    `Verified QA database target: ${verified.hostname}:${verified.port}/${verified.database} (role: ${verified.role})`
  );

  // 1. Seed initial SilverRateConfig only if absent (never clobber admin rate edits)
  await prisma.silverRateConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      rate: new Prisma.Decimal("95000.00"),
      purity: "925",
      unit: "INR_PER_10G",
      source: "Demo Bullion Desk (Fictional)",
      updatedBy: "demo-seeder",
    },
  });

  // 2. Ensure base categories exist without altering pre-existing rows
  for (const cat of DEMO_CATEGORIES) {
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
  const categoryRows = await prisma.category.findMany({ select: { id: true, slug: true } });
  const catIdBySlug = new Map(categoryRows.map((c) => [c.slug, c.id]));

  // 3. Ensure coupons exist idempotently
  await prisma.coupon.upsert({
    where: { code: "SHRIVI200" },
    update: {},
    create: {
      code: "SHRIVI200",
      discountType: DiscountType.FLAT,
      discountValue: 200,
      minOrderValue: 1499,
      isActive: true,
      validUntil: new Date("2027-12-31T23:59:59.000Z"),
    },
  });
  await prisma.coupon.upsert({
    where: { code: "DEMO15" },
    update: {},
    create: {
      code: "DEMO15",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 15,
      minOrderValue: 1999,
      maxDiscount: 750,
      isActive: true,
      validUntil: new Date("2027-12-31T23:59:59.000Z"),
    },
  });

  // 4. Upsert synthetic demo products (preserving any existing client/QA products)
  let productsCreated = 0;
  for (const item of DEMO_PRODUCTS) {
    const existing = await prisma.product.findFirst({
      where: { OR: [{ id: item.id }, { slug: item.slug }, { sku: item.sku }] },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.product.create({
      data: {
        id: item.id,
        slug: item.slug,
        name: item.name,
        sku: item.sku,
        categoryId: catIdBySlug.get(item.categorySlug) ?? null,
        categorySlug: item.categorySlug,
        collection: item.collection,
        badge: item.badge,
        price: item.price,
        originalPrice: item.originalPrice,
        matchSilverPrice: item.matchSilverPrice,
        referenceSilverRate: item.referenceSilverRate
          ? new Prisma.Decimal(item.referenceSilverRate)
          : null,
        stock: item.stock,
        image: item.image,
        gallery: [item.image],
        description:
          "Synthetic 925 sterling silver demonstration product created strictly for private admin walkthroughs.",
        specifications: {
          metal: "925 Sterling Silver",
          purity: "92.5% Pure Silver",
          plating: "Rhodium Anti-Tarnish Coating",
          weight: "3.5 grams (demo sample)",
          stone: "AAA+ Cubic Zirconia",
          hallmark: "Demo Sample Record",
        },
        finishOptions: ["925 Sterling Silver", "18K Rose Gold Vermeil"],
        sizeOptions: ["Free Size / Adjustable"],
        status: ProductStatus.ACTIVE,
        isNewArrival: item.isNewArrival,
        isBestseller: item.isBestseller,
        rating: 4.8,
        reviewCount: 4,
      },
    });
    productsCreated += 1;
  }

  // 5. Upsert synthetic demo customers & addresses
  let customersCreated = 0;
  for (const cust of DEMO_CUSTOMERS) {
    const existing = await prisma.customer.findUnique({
      where: { email: cust.email },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.customer.create({
      data: {
        id: cust.id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        status: "active",
        addresses: {
          create: {
            id: `addr_${cust.id}`,
            type: AddressType.HOME,
            isDefault: true,
            street: cust.street,
            city: cust.city,
            state: cust.state,
            pincode: cust.pincode,
            country: "India",
          },
        },
      },
    });
    customersCreated += 1;
  }

  // 6. Seed 9 synthetic demo orders covering all lifecycle & payment states
  const DEMO_ORDERS = [
    {
      id: "ORD-DEMO-1001",
      customerIndex: 0,
      daysAgo: 12,
      productId: "shr-demo-001",
      productName: "[DEMO] Lunar Solitaire 925 Ring",
      productImage: "/images/demo/ring-solitaire.jpg",
      qty: 1,
      unitPrice: 1955, // Historical snapshot from prior silver rate
      discount: 0,
      paymentMethod: "Razorpay Test (UPI)",
      paymentStatus: PaymentStatus.PAID,
      orderStatus: OrderStatus.DELIVERED,
      courierName: "BlueDart Demo",
      trackingNumber: "DEMO-BD-1001",
      trackingUrl: "https://example.invalid/track/DEMO-BD-1001",
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1001",
      gatewayPaymentId: "pay_demo_1001",
      txStatus: "SUCCESS",
    },
    {
      id: "ORD-DEMO-1002",
      customerIndex: 0,
      daysAgo: 6,
      productId: "shr-demo-003",
      productName: "[DEMO] Regal Curb Silver Chain",
      productImage: "/images/demo/cat-chains.jpg",
      qty: 1,
      unitPrice: 4950,
      discount: 200,
      couponCode: "SHRIVI200",
      paymentMethod: "Razorpay Test (Card)",
      paymentStatus: PaymentStatus.PAID,
      orderStatus: OrderStatus.SHIPPED,
      courierName: "Delhivery Demo",
      trackingNumber: "DEMO-DL-1002",
      trackingUrl: "https://example.invalid/track/DEMO-DL-1002",
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1002",
      gatewayPaymentId: "pay_demo_1002",
      txStatus: "SUCCESS",
    },
    {
      id: "ORD-DEMO-1003",
      customerIndex: 0,
      daysAgo: 2,
      productId: "shr-demo-005",
      productName: "[DEMO] Aura Halo Pendant",
      productImage: "/images/demo/cat-pendants.jpg",
      qty: 1,
      unitPrice: 1900,
      discount: 0,
      paymentMethod: "Cash on Delivery",
      paymentStatus: PaymentStatus.PENDING,
      orderStatus: OrderStatus.PROCESSING,
      gateway: "COD",
      txStatus: "CREATED",
    },
    {
      id: "ORD-DEMO-1004",
      customerIndex: 1,
      daysAgo: 9,
      productId: "shr-demo-008",
      productName: "[DEMO] Bridal Kundan Silver Set",
      productImage: "/images/demo/cat-sets.jpg",
      qty: 1,
      unitPrice: 8999,
      discount: 750,
      couponCode: "DEMO15",
      paymentMethod: "Razorpay Test (Netbanking)",
      paymentStatus: PaymentStatus.PAID,
      orderStatus: OrderStatus.DELIVERED,
      courierName: "BlueDart Demo",
      trackingNumber: "DEMO-BD-1004",
      trackingUrl: "https://example.invalid/track/DEMO-BD-1004",
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1004",
      gatewayPaymentId: "pay_demo_1004",
      txStatus: "SUCCESS",
    },
    {
      id: "ORD-DEMO-1005",
      customerIndex: 2,
      daysAgo: 4,
      productId: "shr-demo-002",
      productName: "[DEMO] Celestial Zircon Drop Earrings",
      productImage: "/images/demo/cat-earrings.jpg",
      qty: 2,
      unitPrice: 2533,
      discount: 200,
      couponCode: "SHRIVI200",
      paymentMethod: "Cash on Delivery",
      paymentStatus: PaymentStatus.PENDING,
      orderStatus: OrderStatus.CONFIRMED,
      gateway: "COD",
      txStatus: "CREATED",
    },
    {
      id: "ORD-DEMO-1006",
      customerIndex: 3,
      daysAgo: 3,
      productId: "shr-demo-004",
      productName: "[DEMO] Atelier Tennis Silver Bracelet",
      productImage: "/images/demo/cat-bracelets.jpg",
      qty: 1,
      unitPrice: 3800,
      discount: 0,
      paymentMethod: "Razorpay Test (UPI)",
      paymentStatus: PaymentStatus.FAILED,
      orderStatus: OrderStatus.PENDING,
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1006",
      txStatus: "FAILED_GATEWAY",
    },
    {
      id: "ORD-DEMO-1007",
      customerIndex: 4,
      daysAgo: 5,
      productId: "shr-demo-007",
      productName: "[DEMO] Signet Hammered 925 Kada",
      productImage: "/images/demo/cat-men.jpg",
      qty: 1,
      unitPrice: 4433,
      discount: 0,
      paymentMethod: "Razorpay Test (Card)",
      paymentStatus: PaymentStatus.REFUNDED,
      orderStatus: OrderStatus.CANCELLED,
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1007",
      gatewayPaymentId: "pay_demo_1007",
      txStatus: "REFUNDED",
    },
    {
      id: "ORD-DEMO-1008",
      customerIndex: 1,
      daysAgo: 1,
      productId: "shr-demo-006",
      productName: "[DEMO] Heritage Bell Silver Payal",
      productImage: "/images/demo/cat-anklets.jpg",
      qty: 1,
      unitPrice: 3272,
      discount: 0,
      paymentMethod: "Razorpay Test (UPI)",
      paymentStatus: PaymentStatus.PAID,
      orderStatus: OrderStatus.CONFIRMED,
      gateway: "RAZORPAY",
      gatewayOrderId: "order_demo_1008",
      gatewayPaymentId: "pay_demo_1008",
      txStatus: "SUCCESS",
    },
    {
      id: "ORD-DEMO-1009",
      customerIndex: 5,
      daysAgo: 0,
      productId: "shr-demo-009",
      productName: "[DEMO] Minimal Pearl Stud Earrings",
      productImage: "/images/demo/cat-earrings.jpg",
      qty: 2,
      unitPrice: 1299,
      discount: 0,
      paymentMethod: "Cash on Delivery",
      paymentStatus: PaymentStatus.PENDING,
      orderStatus: OrderStatus.CONFIRMED,
      gateway: "COD",
      txStatus: "CREATED",
    },
  ];

  let ordersCreated = 0;
  let transactionsCreated = 0;
  for (const o of DEMO_ORDERS) {
    const existingOrder = await prisma.order.findUnique({
      where: { id: o.id },
      select: { id: true },
    });
    if (existingOrder) continue;

    const cust = DEMO_CUSTOMERS[o.customerIndex];
    const subtotal = o.unitPrice * o.qty;
    const taxable = Math.max(0, subtotal - o.discount);
    const tax = Math.round(taxable * 0.03);
    const totalAmount = taxable + tax;
    const createdAt = daysAgo(o.daysAgo);

    await prisma.order.create({
      data: {
        id: o.id,
        customerId: cust.id,
        customerName: cust.name,
        customerEmail: cust.email,
        customerPhone: cust.phone,
        shippingStreet: cust.street,
        shippingCity: cust.city,
        shippingState: cust.state,
        shippingPincode: cust.pincode,
        shippingCountry: "India",
        subtotal,
        discount: o.discount,
        tax,
        shippingFee: 0,
        totalAmount,
        couponCode: o.couponCode ?? null,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        paymentId: o.gatewayPaymentId ?? null,
        razorpayOrderId: o.gatewayOrderId ?? null,
        orderStatus: o.orderStatus,
        courierName: o.courierName ?? null,
        trackingNumber: o.trackingNumber ?? null,
        trackingUrl: o.trackingUrl ?? null,
        notes: "Synthetic demo order created for owner walkthrough.",
        createdAt,
        items: {
          create: [
            {
              productId: o.productId,
              productName: o.productName,
              productImage: o.productImage,
              quantity: o.qty,
              unitPrice: o.unitPrice,
              totalPrice: subtotal,
              finish: "925 Sterling Silver",
              size: "Free Size / Adjustable",
            },
          ],
        },
        transactions: {
          create: [
            {
              id: `pay_tx_demo_${o.id}`,
              gateway: o.gateway,
              gatewayOrderId: o.gatewayOrderId ?? null,
              gatewayPaymentId: o.gatewayPaymentId ?? null,
              amount: totalAmount,
              currency: "INR",
              status: o.txStatus,
              createdAt,
            },
          ],
        },
      },
    });
    ordersCreated += 1;
    transactionsCreated += 1;
  }

  // 7. Recompute demo customers' totalOrders & totalSpent from non-cancelled/non-failed orders
  for (const cust of DEMO_CUSTOMERS) {
    const activeOrders = await prisma.order.findMany({
      where: {
        customerId: cust.id,
        orderStatus: { not: OrderStatus.CANCELLED },
        paymentStatus: { notIn: [PaymentStatus.FAILED, PaymentStatus.REFUNDED] },
      },
      select: { totalAmount: true },
    });
    await prisma.customer.update({
      where: { id: cust.id },
      data: {
        totalOrders: activeOrders.length,
        totalSpent: activeOrders.reduce((sum, row) => sum + row.totalAmount, 0),
      },
    });
  }

  // 8. Seed initial synthetic inventory adjustments idempotently
  const DEMO_ADJUSTMENTS = [
    {
      id: "inv_adj_demo_01",
      productId: "shr-demo-002",
      previousStock: 10,
      newStock: 4,
      delta: -6,
      reason: "Demo boutique dispatch batch",
      adjustedBy: "demo-seeder",
    },
    {
      id: "inv_adj_demo_02",
      productId: "shr-demo-006",
      previousStock: 8,
      newStock: 3,
      delta: -5,
      reason: "Demo festive allocation",
      adjustedBy: "demo-seeder",
    },
    {
      id: "inv_adj_demo_03",
      productId: "shr-demo-011",
      previousStock: 4,
      newStock: 0,
      delta: -4,
      reason: "Demo stock depleted awaiting restock",
      adjustedBy: "demo-seeder",
    },
  ];

  let adjustmentsCreated = 0;
  for (const adj of DEMO_ADJUSTMENTS) {
    const existing = await prisma.inventoryAdjustment.findUnique({
      where: { id: adj.id },
      select: { id: true },
    });
    if (existing) continue;
    await prisma.inventoryAdjustment.create({ data: adj });
    adjustmentsCreated += 1;
  }

  // 9. Sync Category.productCount from active DB products
  const counts = await prisma.product.groupBy({
    by: ["categorySlug"],
    where: { status: ProductStatus.ACTIVE },
    _count: { _all: true },
  });
  const countMap = new Map(counts.map((c) => [c.categorySlug, c._count._all]));
  for (const cat of categoryRows) {
    await prisma.category.update({
      where: { id: cat.id },
      data: { productCount: countMap.get(cat.slug) ?? 0 },
    });
  }

  console.log(
    JSON.stringify(
      {
        status: "DEMO_SEED_COMPLETED",
        productsCreated,
        customersCreated,
        ordersCreated,
        transactionsCreated,
        adjustmentsCreated,
      },
      null,
      2
    )
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Demo seed aborted: ${message}`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
