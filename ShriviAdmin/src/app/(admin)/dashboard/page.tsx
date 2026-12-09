"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  adminApi,
  type AdminCategory,
  type AdminCustomer,
  type AdminInventorySummary,
  type AdminOrder,
  type AdminProduct,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { downloadCsvFile } from "@/lib/csv-export";
import {
  buildDailyRevenueSeries,
  formatInr,
  getOrderStatusBadgeClass,
  isRevenueEligibleOrder,
  ORDER_STATUS_LABELS,
} from "@/lib/admin-formatters";

type RangeOption = "Today" | "Last 7 Days" | "Last 30 Days" | "This Quarter" | "All Time";

function getRangeCutoff(range: RangeOption): number | null {
  const now = new Date();
  if (range === "All Time") return null;
  const start = new Date(now);
  if (range === "Today") {
    start.setHours(0, 0, 0, 0);
    return start.getTime();
  }
  const daysMap: Record<Exclude<RangeOption, "Today" | "All Time">, number> = {
    "Last 7 Days": 7,
    "Last 30 Days": 30,
    "This Quarter": 90,
  };
  start.setDate(now.getDate() - daysMap[range]);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
}

export default function DashboardOverviewPage() {
  const { user, can } = useAdminAuth();
  const [selectedRange, setSelectedRange] = useState<RangeOption>("Last 30 Days");
  const [showExportModal, setShowExportModal] = useState(false);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [inventorySummary, setInventorySummary] = useState<AdminInventorySummary | null>(null);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [ordersRes, productsRes, inventoryRes, customersRes, categoriesRes] =
      await Promise.all([
        adminApi.orders.list(),
        adminApi.products.list(),
        adminApi.inventory.getSummary(),
        adminApi.customers.list(),
        adminApi.categories.list(),
      ]);

    const firstFailure = [ordersRes, productsRes, inventoryRes, customersRes, categoriesRes].find(
      (r) => !r.success && r.status !== 403
    );
    if (firstFailure) {
      setError(firstFailure.error || "Unable to load store metrics.");
    }

    if (ordersRes.success && Array.isArray(ordersRes.data)) setOrders(ordersRes.data);
    if (productsRes.success && Array.isArray(productsRes.data)) setProducts(productsRes.data);
    if (inventoryRes.success && inventoryRes.data) setInventorySummary(inventoryRes.data);
    if (customersRes.success && Array.isArray(customersRes.data)) setCustomers(customersRes.data);
    if (categoriesRes.success && Array.isArray(categoriesRes.data)) setCategories(categoriesRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const categoryNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.slug, c.name);
    return map;
  }, [categories]);

  const rangedOrders = useMemo(() => {
    const cutoff = getRangeCutoff(selectedRange);
    if (cutoff === null) return orders;
    return orders.filter((o) => {
      const ts = new Date(o.createdAt).getTime();
      return Number.isFinite(ts) && ts >= cutoff;
    });
  }, [orders, selectedRange]);

  const revenueEligibleOrders = useMemo(
    () => rangedOrders.filter(isRevenueEligibleOrder),
    [rangedOrders]
  );

  const totalRevenue = useMemo(
    () => revenueEligibleOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    [revenueEligibleOrders]
  );

  const pendingDispatchCount = useMemo(
    () =>
      rangedOrders.filter(
        (o) =>
          o.orderStatus === "pending" ||
          o.orderStatus === "confirmed" ||
          o.orderStatus === "processing"
      ).length,
    [rangedOrders]
  );

  const activeProductsCount = useMemo(
    () => products.filter((p) => p.status === "active").length,
    [products]
  );

  const lowOrOutStockCount = useMemo(() => {
    if (inventorySummary?.stats) {
      return (
        inventorySummary.stats.lowStockCount + inventorySummary.stats.outOfStockCount
      );
    }
    return products.filter((p) => p.stock <= 10).length;
  }, [inventorySummary, products]);

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.stock <= 10 && p.status !== "archived")
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 4),
    [products]
  );

  const topProducts = useMemo(() => {
    const unitsByProductId = new Map<string, number>();
    for (const order of revenueEligibleOrders) {
      for (const item of order.items) {
        if (!item.productId) continue;
        unitsByProductId.set(
          item.productId,
          (unitsByProductId.get(item.productId) || 0) + item.quantity
        );
      }
    }

    return [...products]
      .filter((p) => p.status !== "archived")
      .map((product) => ({
        product,
        unitsSold: unitsByProductId.get(product.id) || 0,
      }))
      .sort((a, b) => {
        if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
        return (b.product.reviewCount || 0) - (a.product.reviewCount || 0);
      })
      .slice(0, 4);
  }, [revenueEligibleOrders, products]);

  const bucketCount = selectedRange === "Last 30 Days" || selectedRange === "This Quarter" ? 10 : 7;
  const revenueSeries = useMemo(
    () => buildDailyRevenueSeries(rangedOrders, bucketCount),
    [rangedOrders, bucketCount]
  );

  const chartGeometry = useMemo(() => {
    const maxRev = Math.max(...revenueSeries.map((b) => b.revenue), 0);
    if (revenueSeries.length === 0) {
      return { linePath: "", areaPath: "", points: [] as Array<{ x: number; y: number; label: string; revenue: number }>, maxRev: 0 };
    }
    const width = 600;
    const height = 180;
    const padTop = 20;
    const padBottom = 18;
    const usableH = height - padTop - padBottom;
    const points = revenueSeries.map((bucket, idx) => {
      const x = revenueSeries.length === 1 ? width / 2 : (idx / (revenueSeries.length - 1)) * width;
      const y =
        maxRev <= 0
          ? height - padBottom
          : padTop + usableH - (bucket.revenue / maxRev) * usableH;
      return { x, y, label: bucket.label, revenue: bucket.revenue };
    });

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      points.length > 0
        ? `${linePath} L${points[points.length - 1].x.toFixed(1)},200 L${points[0].x.toFixed(1)},200 Z`
        : "";

    return { linePath, areaPath, points, maxRev };
  }, [revenueSeries]);

  const handleDownloadCsv = () => {
    downloadCsvFile(
      `shrivi-orders-${selectedRange.toLowerCase().replace(/\s+/g, "-")}.csv`,
      ["Order ID", "Date", "Customer Name", "Email", "Status", "Payment Status", "Payment Method", "Total (INR)"],
      rangedOrders.map((o) => [
        o.id,
        o.createdAt,
        o.customer.name,
        o.customer.email,
        o.orderStatus,
        o.paymentStatus,
        o.paymentMethod,
        o.totalAmount,
      ])
    );
    setShowExportModal(false);
  };

  return (
    <div className="relative w-full overflow-hidden px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-xl">
      {/* Background Ambience */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 bg-secondary-container/20 rounded-full blur-[128px]"></div>
      <div className="pointer-events-none absolute top-1/3 -right-20 w-[30rem] h-[30rem] bg-primary/10 rounded-full blur-[140px]"></div>

      {/* Header Section */}
      <header className="relative flex flex-col md:flex-row md:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] tracking-wider uppercase border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Store Dashboard
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-on-surface-variant text-xs">SHRIVI Jewellery</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Welcome, {user?.name || "Admin"}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Live storefront orders, inventory levels, and catalog metrics from PostgreSQL.
          </p>
        </div>

        {/* Action Suite */}
        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <div className="relative inline-flex items-center gap-space-xs px-3 py-2 rounded-lg bg-surface-container-high text-on-surface shadow-sm border border-surface-container-highest">
            <span className="material-symbols-outlined text-[18px] text-primary">
              calendar_month
            </span>
            <select
              value={selectedRange}
              onChange={(e) => setSelectedRange(e.target.value as RangeOption)}
              className="bg-transparent text-on-surface font-semibold text-xs outline-none cursor-pointer"
            >
              <option value="Today" className="bg-surface-container text-on-surface">Today</option>
              <option value="Last 7 Days" className="bg-surface-container text-on-surface">Last 7 Days</option>
              <option value="Last 30 Days" className="bg-surface-container text-on-surface">Last 30 Days</option>
              <option value="This Quarter" className="bg-surface-container text-on-surface">This Quarter</option>
              <option value="All Time" className="bg-surface-container text-on-surface">All Time</option>
            </select>
          </div>

          <button
            onClick={() => setShowExportModal(true)}
            disabled={loading || rangedOrders.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-tertiary-fixed text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-[16px] text-outline">download</span>
            <span>Export CSV</span>
          </button>

          {can("products:write") && (
            <Link
              href="/products/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary-container/90 text-primary-fixed text-xs font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">add_circle</span>
              <span>Add Product</span>
            </Link>
          )}
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold hover:bg-surface-container-high"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 PRIMARY METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter">
        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Order Revenue
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                {loading ? "—" : formatInr(totalRevenue)}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="text-xs text-primary font-semibold font-tabular-data">
              {revenueEligibleOrders.length} active orders
            </span>
            <span className="text-xs text-outline">{selectedRange}</span>
          </div>
        </div>

        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Orders In Period
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                {loading ? "—" : rangedOrders.length}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="text-xs text-amber-400 font-semibold font-tabular-data">
              {pendingDispatchCount} awaiting dispatch
            </span>
            <span className="text-xs text-outline">{orders.length} total stored</span>
          </div>
        </div>

        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Products
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                {loading ? "—" : products.length}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-fixed shadow-inner">
              <span className="material-symbols-outlined text-[22px]">diamond</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="text-xs text-primary font-semibold">
              {activeProductsCount} Active
            </span>
            <span className="text-xs text-outline">{lowOrOutStockCount} Low / Out of stock</span>
          </div>
        </div>

        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Registered Customers
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                {loading ? "—" : customers.length}
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">group</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="text-xs text-emerald-400 font-semibold font-tabular-data">
              {customers.filter((c) => c.totalOrders > 0).length} with orders
            </span>
            <span className="text-xs text-outline">{categories.length} categories</span>
          </div>
        </div>
      </div>

      {/* REVENUE CHART & TOP PRODUCTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        <div className="lg:col-span-2 rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-surface-container-high/60">
            <div>
              <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Daily Revenue Trend</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Non-cancelled PostgreSQL order totals across recent days
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-primary font-medium font-tabular-data">
              Peak: {formatInr(chartGeometry.maxRev)}
            </span>
          </div>

          <div className="py-4">
            {chartGeometry.maxRev === 0 && !loading ? (
              <div className="h-52 flex flex-col items-center justify-center text-center text-xs text-outline gap-2 border border-dashed border-surface-container-high rounded-lg">
                <span className="material-symbols-outlined text-[28px] text-outline/60">bar_chart</span>
                <span>No non-cancelled order revenue recorded for this window yet.</span>
              </div>
            ) : (
              <div className="relative w-full h-52">
                <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e4c284" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#e4c284" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="40" x2="600" y2="40" stroke="#2d2926" strokeDasharray="3 3" />
                  <line x1="0" y1="90" x2="600" y2="90" stroke="#2d2926" strokeDasharray="3 3" />
                  <line x1="0" y1="140" x2="600" y2="140" stroke="#2d2926" strokeDasharray="3 3" />
                  {chartGeometry.areaPath && (
                    <path d={chartGeometry.areaPath} fill="url(#revenueGradient)" />
                  )}
                  {chartGeometry.linePath && (
                    <path
                      d={chartGeometry.linePath}
                      fill="none"
                      stroke="#e4c284"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {chartGeometry.points.map((pt, i) => (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r={i === chartGeometry.points.length - 1 ? 5 : 3.5}
                      fill={i === chartGeometry.points.length - 1 ? "#e4c284" : "#161310"}
                      stroke="#e4c284"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
              </div>
            )}
            <div className="flex justify-between gap-1 text-[10px] sm:text-[11px] font-tabular-data text-outline pt-2 overflow-hidden">
              {revenueSeries.map((bucket, idx) => (
                <span
                  key={bucket.label}
                  className={`truncate ${
                    idx === 0 || idx === revenueSeries.length - 1 || idx % 2 === 0
                      ? "inline"
                      : "hidden sm:inline"
                  }`}
                >
                  {bucket.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Top Ordered / Highlighted Products */}
        <div className="rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
              <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Top Catalog Pieces</h2>
              <Link href="/products" className="text-xs text-primary hover:underline font-semibold">
                View All
              </Link>
            </div>

            <div className="py-3 flex flex-col gap-3">
              {topProducts.length === 0 && !loading ? (
                <p className="text-xs text-outline py-6 text-center">No active catalog products yet.</p>
              ) : (
                topProducts.map(({ product, unitsSold }) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.id}`}
                    className="flex items-center justify-between gap-3 p-2 rounded-lg bg-surface-container/60 hover:bg-surface-container transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-surface-container-high border border-surface-container-highest shrink-0">
                        <Image
                          src={product.image || "/images/demo/ring-solitaire.jpg"}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-on-surface truncate">
                          {product.name}
                        </span>
                        <span className="text-[11px] text-outline font-tabular-data">
                          {categoryNameBySlug.get(product.category) || product.category} • {formatInr(product.price)}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-tabular-data font-semibold text-primary shrink-0">
                      {unitsSold > 0 ? `${unitsSold} sold` : `${product.stock} in stock`}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <Link
            href="/products"
            className="w-full py-2 px-3 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-center text-xs font-semibold border border-primary/20 transition-all flex items-center justify-center gap-1 mt-2"
          >
            <span>Manage Product Catalog</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </Link>
        </div>
      </div>

      {/* LOW STOCK ALERTS SECTION */}
      <div className="rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60">
        <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Low Stock Alerts</h2>
            <span className="text-xs text-outline hidden sm:inline">• Products with ≤ 10 units</span>
          </div>
          <Link href="/inventory" className="text-xs text-primary hover:underline font-semibold">
            View Inventory ({lowOrOutStockCount})
          </Link>
        </div>

        {lowStockProducts.length === 0 ? (
          <p className="text-xs text-outline py-4">All active products are well-stocked above threshold.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
            {lowStockProducts.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.id}`}
                className="p-3 rounded-xl bg-surface-container/60 border border-surface-container-high/80 flex items-center gap-3 hover:border-amber-400/40 transition-colors"
              >
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-surface-container-high shrink-0">
                  <Image
                    src={item.image || "/images/demo/ring-solitaire.jpg"}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-on-surface truncate">{item.name}</span>
                  <span className="text-[11px] text-outline">{item.sku}</span>
                  <span className="text-xs font-bold text-amber-400 font-tabular-data mt-0.5">
                    {item.stock} units remaining
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* RECENT ORDERS TABLE */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="p-space-md sm:p-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-container-high/60">
          <div>
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Recent Orders</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Latest customer purchases and fulfillment state
            </p>
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
          >
            <span>View All Orders ({orders.length})</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Items</th>
                <th className="py-space-sm px-space-md text-right">Amount (₹)</th>
                <th className="py-space-sm px-space-md">Payment</th>
                <th className="py-space-sm px-space-md">Status</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {rangedOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-space-md text-center text-xs text-outline">
                    {loading ? "Loading orders..." : "No orders recorded in this date range."}
                  </td>
                </tr>
              ) : (
                rangedOrders.slice(0, 5).map((order) => {
                  const firstItem = order.items[0];
                  return (
                    <tr key={order.id} className="hover:bg-surface-container-high/40 transition-colors group">
                      <td className="py-space-md px-space-md font-tabular-data text-body-sm text-primary font-semibold">
                        {order.id}
                      </td>
                      <td className="py-space-md px-space-md">
                        <div className="flex flex-col min-w-0">
                          <span className="font-title-md text-body-md text-on-surface truncate font-semibold">
                            {order.customer.name}
                          </span>
                          <span className="font-body-sm text-[11px] text-outline truncate">
                            {order.shippingAddress.city}
                          </span>
                        </div>
                      </td>
                      <td className="py-space-md px-space-md">
                        <div className="flex items-center gap-2.5">
                          <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-surface-container shrink-0 border border-surface-container-high">
                            <Image
                              src={firstItem?.image || "/images/demo/ring-solitaire.jpg"}
                              alt={firstItem?.name || order.id}
                              fill
                              className="object-cover"
                              sizes="32px"
                            />
                          </div>
                          <span className="truncate max-w-[220px] text-on-surface text-body-sm font-medium">
                            {firstItem?.name || "Order Items"}
                            {order.items.length > 1 ? ` +${order.items.length - 1} more` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="py-space-md px-space-md text-right font-tabular-data text-on-surface font-bold">
                        {formatInr(order.totalAmount)}
                      </td>
                      <td className="py-space-md px-space-md">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="py-space-md px-space-md">
                        <span
                          className={`px-2 py-0.5 rounded font-label-md text-label-md font-semibold ${getOrderStatusBadgeClass(
                            order.orderStatus
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus}
                        </span>
                      </td>
                      <td className="py-space-md px-space-md text-right">
                        <Link
                          href={`/orders/${order.id}`}
                          className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors inline-block"
                          title="View Order Details"
                        >
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Report Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Export Orders CSV</h3>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Export {rangedOrders.length} live order records for <strong className="text-on-surface">{selectedRange}</strong> as CSV.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-bold"
              >
                Download CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
