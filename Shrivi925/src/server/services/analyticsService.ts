/**
 * SHRIVI Real Database Business Analytics Service
 *
 * Derives revenue, order, product, category, customer, payment, and coupon
 * analytics strictly from PostgreSQL aggregate queries and minimal projections.
 * All date range cutoffs and daily buckets operate consistently in UTC.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import type { AnalyticsDateRangeKey } from "../validation/apiValidation";

export interface AnalyticsDailyPoint {
  date: string; // YYYY-MM-DD (UTC)
  label: string;
  orders: number;
  cancelledOrders: number;
  grossRevenue: number;
  paidRevenue: number;
}

export interface AnalyticsTopProduct {
  productId: string | null;
  slug: string | null;
  name: string;
  categorySlug: string | null;
  categoryName: string;
  unitsSold: number;
  revenue: number;
  currentStock: number | null;
}

export interface AnalyticsCategoryPerformance {
  categorySlug: string;
  categoryName: string;
  isActive: boolean;
  unitsSold: number;
  revenue: number;
  sharePercent: number;
}

export interface AnalyticsBreakdownItem {
  label: string;
  count: number;
  amount: number;
  sharePercent: number;
}

export interface AnalyticsGatewayItem {
  gateway: string;
  status: string;
  count: number;
  amount: number;
}

export interface AnalyticsCouponPerformance {
  code: string;
  ordersCount: number;
  totalDiscount: number;
  revenueGenerated: number;
}

export interface AnalyticsReport {
  period: {
    range: AnalyticsDateRangeKey;
    timezone: "UTC";
    from: string | null;
    to: string;
  };
  revenue: {
    grossRevenue: number;
    paidRevenue: number;
    pendingPaymentAmount: number;
    refundedAmount: number;
    averageOrderValue: number;
    revenueOrderCount: number;
    definitionNote: string;
  };
  orders: {
    totalOrders: number;
    successfulOrders: number;
    pendingOrders: number;
    failedOrders: number;
    cancelledOrders: number;
    deliveredOrders: number;
    cancellationRate: number;
  };
  trends: AnalyticsDailyPoint[];
  products: {
    topProducts: AnalyticsTopProduct[];
    categoryPerformance: AnalyticsCategoryPerformance[];
    totalUnitsSold: number;
    inventorySummary: {
      totalCatalogProducts: number;
      activeProducts: number;
      totalStockUnits: number;
      lowStockCount: number;
      outOfStockCount: number;
    };
  };
  customers: {
    totalCustomers: number;
    newCustomersInPeriod: number;
    orderingCustomersInPeriod: number;
    repeatCustomersInPeriod: number;
    repeatCustomerRate: number;
    repeatRateDefinition: string;
  };
  payments: {
    methodDistribution: AnalyticsBreakdownItem[];
    statusDistribution: AnalyticsBreakdownItem[];
    gatewayTransactions: AnalyticsGatewayItem[];
    coupons: {
      activeCatalogCoupons: number;
      discountedOrdersCount: number;
      totalDiscountGranted: number;
      topCoupons: AnalyticsCouponPerformance[];
    };
  };
  telemetryNote: string;
}

function getUtcRangeBoundary(range: AnalyticsDateRangeKey, now: Date): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() - (days - 1),
      0,
      0,
      0,
      0
    )
  );
}

function formatUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatUtcDayLabel(dayKey: string): string {
  const parsed = new Date(`${dayKey}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return dayKey;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function roundPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export class AnalyticsService {
  public static async getAnalytics(
    range: AnalyticsDateRangeKey,
    now: Date = new Date()
  ): Promise<AnalyticsReport> {
    const fromDate = getUtcRangeBoundary(range, now);
    const createdAtFilter: Prisma.OrderWhereInput = fromDate
      ? { createdAt: { gte: fromDate, lte: now } }
      : {};
    const txDateFilter: Prisma.PaymentTransactionWhereInput = fromDate
      ? { createdAt: { gte: fromDate, lte: now } }
      : {};
    const customerDateFilter: Prisma.CustomerWhereInput = fromDate
      ? { createdAt: { gte: fromDate, lte: now } }
      : {};

    const revenueEligibleOrderWhere: Prisma.OrderWhereInput = {
      ...createdAtFilter,
      orderStatus: { not: "CANCELLED" },
      paymentStatus: { in: ["PAID", "PENDING"] },
    };

    const [
      orderStatusGroups,
      trendRows,
      productItemGroups,
      catalogProducts,
      catalogCategories,
      lowStockCount,
      outOfStockCount,
      totalCustomers,
      newCustomersInPeriod,
      customerEmailOrderGroups,
      paymentMethodGroups,
      gatewayTxGroups,
      couponOrderGroups,
      activeCatalogCoupons,
    ] = await Promise.all([
      prisma.order.groupBy({
        by: ["orderStatus", "paymentStatus"],
        where: createdAtFilter,
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        where: createdAtFilter,
        select: {
          createdAt: true,
          totalAmount: true,
          orderStatus: true,
          paymentStatus: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.orderItem.groupBy({
        by: ["productId", "productName"],
        where: { order: revenueEligibleOrderWhere },
        _sum: { quantity: true, totalPrice: true },
      }),
      prisma.product.findMany({
        where: { status: { not: "ARCHIVED" } },
        select: {
          id: true,
          slug: true,
          categorySlug: true,
          stock: true,
          status: true,
        },
      }),
      prisma.category.findMany({
        select: {
          slug: true,
          name: true,
          isActive: true,
        },
      }),
      prisma.product.count({
        where: { status: { not: "ARCHIVED" }, stock: { gt: 0, lte: 5 } },
      }),
      prisma.product.count({
        where: { status: { not: "ARCHIVED" }, stock: { lte: 0 } },
      }),
      prisma.customer.count(),
      prisma.customer.count({ where: customerDateFilter }),
      prisma.order.groupBy({
        by: ["customerEmail"],
        where: revenueEligibleOrderWhere,
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ["paymentMethod"],
        where: revenueEligibleOrderWhere,
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      prisma.paymentTransaction.groupBy({
        by: ["gateway", "status"],
        where: txDateFilter,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.order.groupBy({
        by: ["couponCode"],
        where: {
          ...revenueEligibleOrderWhere,
          couponCode: { not: null },
        },
        _count: { _all: true },
        _sum: { discount: true, totalAmount: true },
      }),
      prisma.coupon.count({ where: { isActive: true } }),
    ]);

    // 1. Order & Revenue Summary (non-cancelled, non-failed/non-refunded = gross booked revenue)
    let totalOrders = 0;
    let successfulOrders = 0;
    let pendingOrders = 0;
    let failedOrders = 0;
    let cancelledOrders = 0;
    let deliveredOrders = 0;
    let paidRevenue = 0;
    let pendingPaymentAmount = 0;
    let refundedAmount = 0;
    let refundedOrders = 0;

    for (const grp of orderStatusGroups) {
      const cnt = grp._count._all;
      const amt = grp._sum.totalAmount || 0;
      totalOrders += cnt;

      if (grp.orderStatus === "CANCELLED") {
        cancelledOrders += cnt;
        if (grp.paymentStatus === "REFUNDED") {
          refundedAmount += amt;
          refundedOrders += cnt;
        }
        continue;
      }

      if (grp.orderStatus === "DELIVERED") {
        deliveredOrders += cnt;
      }

      if (grp.paymentStatus === "PAID") {
        successfulOrders += cnt;
        paidRevenue += amt;
      } else if (grp.paymentStatus === "PENDING") {
        pendingOrders += cnt;
        pendingPaymentAmount += amt;
      } else if (grp.paymentStatus === "FAILED") {
        failedOrders += cnt;
      } else if (grp.paymentStatus === "REFUNDED") {
        refundedAmount += amt;
        refundedOrders += cnt;
      }
    }

    const revenueOrderCount = successfulOrders + pendingOrders;
    const grossRevenue = paidRevenue + pendingPaymentAmount;
    const averageOrderValue =
      revenueOrderCount > 0 ? Math.round(grossRevenue / revenueOrderCount) : 0;
    const cancellationRate = roundPercent(cancelledOrders, totalOrders);

    // 2. Daily Trend Buckets (UTC)
    const trendMap = new Map<string, AnalyticsDailyPoint>();
    if (fromDate) {
      const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      for (let i = 0; i < days; i++) {
        const d = new Date(
          Date.UTC(
            fromDate.getUTCFullYear(),
            fromDate.getUTCMonth(),
            fromDate.getUTCDate() + i
          )
        );
        const key = formatUtcDayKey(d);
        trendMap.set(key, {
          date: key,
          label: formatUtcDayLabel(key),
          orders: 0,
          cancelledOrders: 0,
          grossRevenue: 0,
          paidRevenue: 0,
        });
      }
    }

    for (const row of trendRows) {
      const key = formatUtcDayKey(row.createdAt);
      let bucket = trendMap.get(key);
      if (!bucket) {
        bucket = {
          date: key,
          label: formatUtcDayLabel(key),
          orders: 0,
          cancelledOrders: 0,
          grossRevenue: 0,
          paidRevenue: 0,
        };
        trendMap.set(key, bucket);
      }

      bucket.orders += 1;
      if (row.orderStatus === "CANCELLED") {
        bucket.cancelledOrders += 1;
        continue;
      }
      if (row.paymentStatus === "PAID") {
        bucket.grossRevenue += row.totalAmount;
        bucket.paidRevenue += row.totalAmount;
      } else if (row.paymentStatus === "PENDING") {
        bucket.grossRevenue += row.totalAmount;
      }
    }

    const trends = Array.from(trendMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    // 3. Product, Category & Inventory Aggregation
    const productById = new Map(catalogProducts.map((p) => [p.id, p]));
    const categoryBySlug = new Map(catalogCategories.map((c) => [c.slug, c]));

    const missingProductIds = Array.from(
      new Set(
        productItemGroups
          .map((g) => g.productId)
          .filter((id): id is string => id !== null && id !== "" && !productById.has(id))
      )
    );
    if (missingProductIds.length > 0) {
      const archivedProducts = await prisma.product.findMany({
        where: { id: { in: missingProductIds } },
        select: {
          id: true,
          slug: true,
          categorySlug: true,
          stock: true,
          status: true,
        },
      });
      for (const ap of archivedProducts) {
        productById.set(ap.id, ap);
      }
    }

    let totalUnitsSold = 0;
    let totalAttributedProductRevenue = 0;
    const categoryAgg = new Map<
      string,
      {
        categorySlug: string;
        categoryName: string;
        isActive: boolean;
        unitsSold: number;
        revenue: number;
      }
    >();

    const allSoldProducts: AnalyticsTopProduct[] = [];

    for (const item of productItemGroups) {
      const unitsSold = item._sum.quantity || 0;
      const revenue = item._sum.totalPrice || 0;
      totalUnitsSold += unitsSold;
      totalAttributedProductRevenue += revenue;

      const product = item.productId ? productById.get(item.productId) : undefined;
      const categorySlug = product?.categorySlug || "unassigned";
      const category = product?.categorySlug
        ? categoryBySlug.get(product.categorySlug)
        : undefined;
      const categoryName = category?.name || (product?.categorySlug ? product.categorySlug : "Unassigned / Removed");

      allSoldProducts.push({
        productId: item.productId,
        slug: product?.slug ?? null,
        name: item.productName,
        categorySlug: product?.categorySlug ?? null,
        categoryName,
        unitsSold,
        revenue,
        currentStock: product ? product.stock : null,
      });

      const existingCat = categoryAgg.get(categorySlug);
      if (existingCat) {
        existingCat.unitsSold += unitsSold;
        existingCat.revenue += revenue;
      } else {
        categoryAgg.set(categorySlug, {
          categorySlug,
          categoryName,
          isActive: category ? category.isActive : false,
          unitsSold,
          revenue,
        });
      }
    }

    const topProducts = allSoldProducts
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
      .slice(0, 10);

    const categoryPerformance: AnalyticsCategoryPerformance[] = Array.from(
      categoryAgg.values()
    )
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
      .map((c) => ({
        ...c,
        sharePercent: roundPercent(c.revenue, totalAttributedProductRevenue),
      }));

    const activeProducts = catalogProducts.filter((p) => p.status === "ACTIVE").length;
    const totalStockUnits = catalogProducts.reduce((sum, p) => sum + (p.stock || 0), 0);

    // 4. Customer Repeat Rate (strictly anonymized; zero customer emails returned)
    const orderingCustomersInPeriod = customerEmailOrderGroups.length;
    const repeatCustomersInPeriod = customerEmailOrderGroups.filter(
      (grp) => grp._count._all >= 2
    ).length;
    const repeatCustomerRate = roundPercent(
      repeatCustomersInPeriod,
      orderingCustomersInPeriod
    );

    // 5. Payment Method, Payment Status, Gateway Transactions & Coupons
    const nonCancelledCount = totalOrders - cancelledOrders;
    const methodDistribution: AnalyticsBreakdownItem[] = paymentMethodGroups
      .map((grp) => ({
        label: grp.paymentMethod,
        count: grp._count._all,
        amount: grp._sum.totalAmount || 0,
        sharePercent: roundPercent(grp._count._all, nonCancelledCount),
      }))
      .sort((a, b) => b.count - a.count);

    const statusDistribution: AnalyticsBreakdownItem[] = [
      {
        label: "Paid",
        count: successfulOrders,
        amount: paidRevenue,
        sharePercent: roundPercent(successfulOrders, totalOrders),
      },
      {
        label: "Pending",
        count: pendingOrders,
        amount: pendingPaymentAmount,
        sharePercent: roundPercent(pendingOrders, totalOrders),
      },
      {
        label: "Failed",
        count: failedOrders,
        amount: 0,
        sharePercent: roundPercent(failedOrders, totalOrders),
      },
      {
        label: "Refunded",
        count: refundedOrders,
        amount: refundedAmount,
        sharePercent: roundPercent(refundedOrders, totalOrders),
      },
    ].filter((s) => s.count > 0);

    const gatewayTransactions: AnalyticsGatewayItem[] = gatewayTxGroups
      .map((grp) => ({
        gateway: grp.gateway,
        status: grp.status,
        count: grp._count._all,
        amount: grp._sum.amount || 0,
      }))
      .sort((a, b) => b.count - a.count);

    let discountedOrdersCount = 0;
    let totalDiscountGranted = 0;
    const topCoupons: AnalyticsCouponPerformance[] = [];
    for (const grp of couponOrderGroups) {
      if (!grp.couponCode) continue;
      const cnt = grp._count._all;
      const discount = grp._sum.discount || 0;
      const rev = grp._sum.totalAmount || 0;
      discountedOrdersCount += cnt;
      totalDiscountGranted += discount;
      topCoupons.push({
        code: grp.couponCode,
        ordersCount: cnt,
        totalDiscount: discount,
        revenueGenerated: rev,
      });
    }
    topCoupons.sort(
      (a, b) => b.ordersCount - a.ordersCount || b.totalDiscount - a.totalDiscount
    );

    return {
      period: {
        range,
        timezone: "UTC",
        from: fromDate ? fromDate.toISOString() : null,
        to: now.toISOString(),
      },
      revenue: {
        grossRevenue,
        paidRevenue,
        pendingPaymentAmount,
        refundedAmount,
        averageOrderValue,
        revenueOrderCount,
        definitionNote:
          "Excludes cancelled, failed, and refunded orders. Gross revenue = Paid + Pending (including COD); Paid revenue = collected PAID orders only.",
      },
      orders: {
        totalOrders,
        successfulOrders,
        pendingOrders,
        failedOrders,
        cancelledOrders,
        deliveredOrders,
        cancellationRate,
      },
      trends,
      products: {
        topProducts,
        categoryPerformance,
        totalUnitsSold,
        inventorySummary: {
          totalCatalogProducts: catalogProducts.length,
          activeProducts,
          totalStockUnits,
          lowStockCount,
          outOfStockCount,
        },
      },
      customers: {
        totalCustomers,
        newCustomersInPeriod,
        orderingCustomersInPeriod,
        repeatCustomersInPeriod,
        repeatCustomerRate,
        repeatRateDefinition:
          "Distinct ordering emails with >= 2 non-cancelled, non-failed orders divided by total distinct ordering emails in the selected UTC range.",
      },
      payments: {
        methodDistribution,
        statusDistribution,
        gatewayTransactions,
        coupons: {
          activeCatalogCoupons,
          discountedOrdersCount,
          totalDiscountGranted,
          topCoupons: topCoupons.slice(0, 10),
        },
      },
      telemetryNote:
        "Storefront sessions, page views, cart additions, and visitor conversion rates are not tracked in PostgreSQL telemetry and are intentionally omitted.",
    };
  }
}
