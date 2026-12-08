"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminAnalyticsRange,
  type AdminAnalyticsReport,
} from "@/lib/api-client";
import { formatAdminDate, formatInr } from "@/lib/admin-formatters";
import { downloadCsvFile } from "@/lib/csv-export";

const RANGE_OPTIONS: Array<{ key: AdminAnalyticsRange; label: string }> = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
  { key: "all", label: "All Time" },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState<AdminAnalyticsRange>("30d");
  const [report, setReport] = useState<AdminAnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (selectedRange: AdminAnalyticsRange) => {
    setLoading(true);
    setError(null);

    const res = await adminApi.analytics.get(selectedRange);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load store analytics from database.");
      setLoading(false);
      return;
    }

    setReport(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAnalytics(range);
  }, [range, loadAnalytics]);

  const handleExportCsv = () => {
    if (!report || report.trends.length === 0) {
      setNotice("No analytics trend records exist in the selected range to export.");
      return;
    }

    downloadCsvFile(
      `shrivi-analytics-${report.period.range}.csv`,
      ["UTC Date", "Total Orders", "Cancelled Orders", "Gross Revenue (INR)", "Paid Revenue (INR)"],
      report.trends.map((point) => [
        point.date,
        point.orders,
        point.cancelledOrders,
        point.grossRevenue,
        point.paidRevenue,
      ])
    );
    setNotice(`Exported ${report.trends.length} daily analytics rows for ${report.period.range} (UTC).`);
  };

  const maxTrendRevenue = report
    ? Math.max(1, ...report.trends.map((t) => t.grossRevenue))
    : 1;
  const maxTrendOrders = report
    ? Math.max(1, ...report.trends.map((t) => t.orders))
    : 1;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              PostgreSQL Business Intelligence
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">UTC Date Boundaries</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Store Analytics
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Verified revenue, order lifecycle, category, customer retention, payment, and coupon metrics directly from PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-surface-container-high">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  range === opt.key
                    ? "bg-primary text-on-primary shadow"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics(range)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={loading || !report || report.trends.length === 0}
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">analytics</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="relative z-10 rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="relative z-10 rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadAnalytics(range)}
            className="px-3 py-1 rounded bg-error text-on-error font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-12 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 text-center text-xs text-outline">
          Computing database analytics for selected period...
        </div>
      ) : !report ? null : (
        <>
          {/* Period Metadata & Telemetry Scope Callout */}
          <div className="relative z-10 p-4 rounded-xl bg-surface-container-low/80 border border-surface-container-high/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-on-surface-variant">
              <span className="font-semibold text-on-surface">Period Window (UTC):</span>
              <span className="font-tabular-data text-primary">
                {report.period.from ? formatAdminDate(report.period.from) : "Inception"} —{" "}
                {formatAdminDate(report.period.to)}
              </span>
              <span className="text-outline">•</span>
              <span className="text-outline">{report.revenue.definitionNote}</span>
            </div>
            <span className="text-[11px] text-outline shrink-0">
              Traffic/Conversion telemetry: Not tracked in DB
            </span>
          </div>

          {/* Revenue KPI Cards */}
          <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
              <span className="text-xs uppercase tracking-wider text-outline font-semibold">
                Gross Booked Revenue
              </span>
              <div className="text-2xl font-bold font-tabular-data text-primary mt-1">
                {formatInr(report.revenue.grossRevenue)}
              </div>
              <span className="text-xs text-outline mt-1 font-tabular-data">
                Across {report.revenue.revenueOrderCount} active order
                {report.revenue.revenueOrderCount === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
              <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                Collected Paid Revenue
              </span>
              <div className="text-2xl font-bold font-tabular-data text-emerald-300 mt-1">
                {formatInr(report.revenue.paidRevenue)}
              </div>
              <span className="text-xs text-outline mt-1 font-tabular-data">
                {report.orders.successfulOrders} paid order
                {report.orders.successfulOrders === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
              <span className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                Pending Payment (incl. COD)
              </span>
              <div className="text-2xl font-bold font-tabular-data text-amber-300 mt-1">
                {formatInr(report.revenue.pendingPaymentAmount)}
              </div>
              <span className="text-xs text-outline mt-1 font-tabular-data">
                {report.orders.pendingOrders} pending order
                {report.orders.pendingOrders === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
              <span className="text-xs uppercase tracking-wider text-outline font-semibold">
                Average Order Value
              </span>
              <div className="text-2xl font-bold font-tabular-data text-on-surface mt-1">
                {report.revenue.revenueOrderCount > 0
                  ? formatInr(report.revenue.averageOrderValue)
                  : "—"}
              </div>
              <span className="text-xs text-outline mt-1 font-tabular-data">
                {report.revenue.refundedAmount > 0
                  ? `Refunded: ${formatInr(report.revenue.refundedAmount)}`
                  : "Excludes cancelled & failed"}
              </span>
            </div>
          </div>

          {/* Order Lifecycle & Customer Retention Row */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Orders Summary */}
            <div className="lg:col-span-2 p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Order Statistics
                </h2>
                <span className="text-xs text-outline font-tabular-data">
                  Total in period: {report.orders.totalOrders}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Paid Orders</div>
                  <div className="text-lg font-bold text-emerald-300 font-tabular-data mt-0.5">
                    {report.orders.successfulOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Pending / COD</div>
                  <div className="text-lg font-bold text-amber-300 font-tabular-data mt-0.5">
                    {report.orders.pendingOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Delivered</div>
                  <div className="text-lg font-bold text-on-surface font-tabular-data mt-0.5">
                    {report.orders.deliveredOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Failed Payment</div>
                  <div className="text-lg font-bold text-rose-300 font-tabular-data mt-0.5">
                    {report.orders.failedOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Cancelled Orders</div>
                  <div className="text-lg font-bold text-rose-400 font-tabular-data mt-0.5">
                    {report.orders.cancelledOrders}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container border border-surface-container-high">
                  <div className="text-outline">Cancellation Rate</div>
                  <div className="text-lg font-bold text-on-surface font-tabular-data mt-0.5">
                    {report.orders.totalOrders > 0 ? `${report.orders.cancellationRate}%` : "—"}
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Metrics */}
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Customer Metrics
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">Total Customers</div>
                    <div className="text-lg font-bold text-on-surface font-tabular-data mt-0.5">
                      {report.customers.totalCustomers}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">New in Period</div>
                    <div className="text-lg font-bold text-primary font-tabular-data mt-0.5">
                      {report.customers.newCustomersInPeriod}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">Repeat Buyers</div>
                    <div className="text-lg font-bold text-emerald-300 font-tabular-data mt-0.5">
                      {report.customers.repeatCustomersInPeriod}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-surface-container">
                    <div className="text-outline">Repeat Rate</div>
                    <div className="text-lg font-bold text-emerald-300 font-tabular-data mt-0.5">
                      {report.customers.orderingCustomersInPeriod > 0
                        ? `${report.customers.repeatCustomerRate}%`
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-outline leading-relaxed">
                {report.customers.repeatRateDefinition}
              </p>
            </div>
          </div>

          {/* Daily Revenue & Order Trend Charts */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Daily Revenue Trend (UTC)
                </h2>
                <span className="text-[11px] text-outline">Gross vs Paid</span>
              </div>

              {report.trends.length === 0 ? (
                <p className="text-xs text-outline py-6 text-center">
                  No orders recorded during this window.
                </p>
              ) : (
                <div className="flex items-end gap-1.5 h-44 pt-4 overflow-x-auto">
                  {report.trends.slice(-30).map((point) => {
                    const grossHeight = Math.round(
                      (point.grossRevenue / maxTrendRevenue) * 100
                    );
                    const paidHeight = Math.round(
                      (point.paidRevenue / maxTrendRevenue) * 100
                    );
                    return (
                      <div
                        key={point.date}
                        title={`${point.date} — Gross: ${formatInr(
                          point.grossRevenue
                        )}, Paid: ${formatInr(point.paidRevenue)}`}
                        className="flex-1 min-w-[14px] flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <div className="w-full max-w-[22px] h-32 bg-surface-container rounded-t flex items-end justify-center relative overflow-hidden">
                          <div
                            className="w-full bg-primary/35 rounded-t transition-all"
                            style={{ height: `${grossHeight}%` }}
                          />
                          <div
                            className="w-full bg-emerald-400/80 rounded-t absolute bottom-0 transition-all"
                            style={{ height: `${paidHeight}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-outline font-tabular-data truncate max-w-full">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Daily Order Volume (UTC)
                </h2>
                <span className="text-[11px] text-outline">Orders Placed</span>
              </div>

              {report.trends.length === 0 ? (
                <p className="text-xs text-outline py-6 text-center">
                  No orders recorded during this window.
                </p>
              ) : (
                <div className="flex items-end gap-1.5 h-44 pt-4 overflow-x-auto">
                  {report.trends.slice(-30).map((point) => {
                    const barHeight = Math.round((point.orders / maxTrendOrders) * 100);
                    return (
                      <div
                        key={point.date}
                        title={`${point.date} — ${point.orders} order(s), ${point.cancelledOrders} cancelled`}
                        className="flex-1 min-w-[14px] flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className="text-[9px] font-tabular-data text-on-surface-variant">
                          {point.orders > 0 ? point.orders : ""}
                        </span>
                        <div className="w-full max-w-[22px] h-28 bg-surface-container rounded-t flex items-end overflow-hidden">
                          <div
                            className="w-full bg-secondary rounded-t transition-all"
                            style={{ height: `${barHeight}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-outline font-tabular-data truncate max-w-full">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Top Products & Category Performance */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Products */}
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Top-Selling Products
                </h2>
                <span className="text-xs text-outline font-tabular-data">
                  {report.products.totalUnitsSold} units sold
                </span>
              </div>

              {report.products.topProducts.length === 0 ? (
                <p className="text-xs text-outline py-6 text-center">
                  No product sales recorded in the selected window.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5 text-xs">
                  {report.products.topProducts.map((prod, idx) => (
                    <div
                      key={`${prod.productId ?? prod.name}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-container border border-surface-container-high/60"
                    >
                      <div className="flex flex-col min-w-0">
                        {prod.productId ? (
                          <Link
                            href={`/products/${encodeURIComponent(prod.productId)}`}
                            className="font-semibold text-on-surface hover:text-primary truncate"
                          >
                            {idx + 1}. {prod.name}
                          </Link>
                        ) : (
                          <span className="font-semibold text-on-surface truncate">
                            {idx + 1}. {prod.name}
                          </span>
                        )}
                        <span className="text-[11px] text-outline">
                          {prod.categoryName} •{" "}
                          {prod.currentStock !== null
                            ? `Stock: ${prod.currentStock}`
                            : "Removed from catalog"}
                        </span>
                      </div>
                      <div className="text-right shrink-0 font-tabular-data">
                        <div className="font-bold text-primary">{formatInr(prod.revenue)}</div>
                        <div className="text-[11px] text-outline">
                          {prod.unitsSold} unit{prod.unitsSold === 1 ? "" : "s"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-surface-container-high/50 grid grid-cols-3 gap-2 text-xs font-tabular-data">
                <div className="p-2.5 rounded-lg bg-surface-container/60">
                  <div className="text-[10px] uppercase text-outline">Active Catalog</div>
                  <div className="font-bold text-on-surface">
                    {report.products.inventorySummary.activeProducts} /{" "}
                    {report.products.inventorySummary.totalCatalogProducts}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-surface-container/60">
                  <div className="text-[10px] uppercase text-outline">Total Stock Units</div>
                  <div className="font-bold text-on-surface">
                    {report.products.inventorySummary.totalStockUnits}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-surface-container/60">
                  <div className="text-[10px] uppercase text-outline">Low / Out Stock</div>
                  <div className="font-bold text-amber-300">
                    {report.products.inventorySummary.lowStockCount} /{" "}
                    {report.products.inventorySummary.outOfStockCount}
                  </div>
                </div>
              </div>
            </div>

            {/* Category Performance */}
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <h2 className="font-title-lg text-base text-on-surface font-bold">
                Category Performance
              </h2>

              {report.products.categoryPerformance.length === 0 ? (
                <p className="text-xs text-outline py-6 text-center">
                  No category sales recorded in the selected window.
                </p>
              ) : (
                <div className="flex flex-col gap-3 text-xs">
                  {report.products.categoryPerformance.map((cat) => (
                    <div
                      key={cat.categorySlug}
                      className="p-3 rounded-lg bg-surface-container flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-on-surface">
                          {cat.categoryName}{" "}
                          {!cat.isActive && (
                            <span className="text-[10px] text-outline font-normal">(Inactive/Removed)</span>
                          )}
                        </span>
                        <span className="font-tabular-data font-bold text-primary">
                          {formatInr(cat.revenue)} ({cat.sharePercent}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${Math.min(100, Math.max(2, cat.sharePercent))}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-outline font-tabular-data">
                        {cat.unitsSold} unit{cat.unitsSold === 1 ? "" : "s"} sold
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Payment Distribution & Coupon Performance */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Distribution */}
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <h2 className="font-title-lg text-base text-on-surface font-bold">
                Payment Method &amp; Gateway Breakdown
              </h2>

              {report.payments.methodDistribution.length === 0 ? (
                <p className="text-xs text-outline">No non-cancelled orders in this period.</p>
              ) : (
                <div className="flex flex-col gap-2 text-xs">
                  {report.payments.methodDistribution.map((method) => (
                    <div
                      key={method.label}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container"
                    >
                      <span className="font-semibold text-on-surface">{method.label}</span>
                      <span className="font-tabular-data text-on-surface-variant">
                        {method.count} order{method.count === 1 ? "" : "s"} ({method.sharePercent}%) •{" "}
                        <strong className="text-primary">{formatInr(method.amount)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-surface-container-high/50">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-outline mb-2">
                  Gateway Transactions (Excludes COD)
                </h3>
                {report.payments.gatewayTransactions.length === 0 ? (
                  <p className="text-xs text-outline">
                    No gateway transactions recorded in this window.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {report.payments.gatewayTransactions.map((tx) => (
                      <div
                        key={`${tx.gateway}-${tx.status}`}
                        className="px-3 py-1.5 rounded-lg bg-surface-container border border-surface-container-high text-xs font-tabular-data"
                      >
                        <span className="font-bold text-on-surface">{tx.gateway}</span>{" "}
                        <span className="text-primary">{tx.status}</span>: {tx.count} (
                        {formatInr(tx.amount)})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Coupon Performance */}
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-base text-on-surface font-bold">
                  Coupon &amp; Discount Performance
                </h2>
                <span className="text-xs text-outline font-tabular-data">
                  {report.payments.coupons.activeCatalogCoupons} active coupons
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-surface-container">
                  <div className="text-outline">Discounted Orders</div>
                  <div className="text-lg font-bold text-on-surface font-tabular-data mt-0.5">
                    {report.payments.coupons.discountedOrdersCount}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-surface-container">
                  <div className="text-outline">Total Discount Granted</div>
                  <div className="text-lg font-bold text-primary font-tabular-data mt-0.5">
                    {formatInr(report.payments.coupons.totalDiscountGranted)}
                  </div>
                </div>
              </div>

              {report.payments.coupons.topCoupons.length === 0 ? (
                <p className="text-xs text-outline">
                  No coupon-backed non-cancelled orders in this period.
                </p>
              ) : (
                <div className="flex flex-col gap-2 text-xs">
                  {report.payments.coupons.topCoupons.map((c) => (
                    <div
                      key={c.code}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container"
                    >
                      <span className="font-tabular-data font-bold text-primary">{c.code}</span>
                      <span className="font-tabular-data text-on-surface-variant">
                        {c.ordersCount} use{c.ordersCount === 1 ? "" : "s"} • Discount:{" "}
                        {formatInr(c.totalDiscount)} • Sales:{" "}
                        <strong className="text-on-surface">{formatInr(c.revenueGenerated)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-outline pt-1">{report.telemetryNote}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
