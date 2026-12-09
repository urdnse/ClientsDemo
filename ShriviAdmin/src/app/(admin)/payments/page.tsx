"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminPaymentLedgerEntry,
  type AdminPaymentLedgerSummary,
  type AdminPaymentStatus,
} from "@/lib/api-client";
import { formatAdminDate, formatInr } from "@/lib/admin-formatters";
import { downloadCsvFile } from "@/lib/csv-export";

type StatusFilter = "all" | "paid" | "pending" | "failed" | "refunded" | "created";
type GatewayFilter = "ALL" | "RAZORPAY" | "COD" | "NONE";

const STATUS_TABS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "paid", label: "Paid" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
  { key: "created", label: "Initiated" },
];

const GATEWAY_OPTIONS: Array<{ key: GatewayFilter; label: string }> = [
  { key: "ALL", label: "All Gateways" },
  { key: "RAZORPAY", label: "Razorpay" },
  { key: "COD", label: "Cash on Delivery" },
  { key: "NONE", label: "Uninitiated" },
];

const PAGE_SIZE = 15;

const EMPTY_SUMMARY: AdminPaymentLedgerSummary = {
  totalPaidAmount: 0,
  paidOrdersCount: 0,
  totalPendingAmount: 0,
  pendingOrdersCount: 0,
  failedCount: 0,
  refundedAmount: 0,
  refundedCount: 0,
  codOrdersCount: 0,
  gatewayTransactionsCount: 0,
};

function getPaymentBadgeClass(status: AdminPaymentStatus): string {
  switch (status) {
    case "paid":
      return "bg-emerald-950/80 text-emerald-300";
    case "pending":
      return "bg-amber-950/80 text-amber-300";
    case "failed":
      return "bg-rose-950/80 text-rose-300";
    case "refunded":
      return "bg-sky-950/80 text-sky-300";
  }
}

function getTxStatusBadgeClass(txStatus: string | null): string {
  if (!txStatus) return "bg-surface-container text-outline";
  const upper = txStatus.toUpperCase();
  if (upper === "SUCCESS") return "bg-emerald-950/60 text-emerald-300";
  if (upper === "CREATED") return "bg-amber-950/60 text-amber-300";
  if (upper.startsWith("FAILED")) return "bg-rose-950/60 text-rose-300";
  if (upper === "REFUNDED") return "bg-sky-950/60 text-sky-300";
  return "bg-surface-container text-on-surface-variant";
}

export default function PaymentsPage() {
  const [entries, setEntries] = useState<AdminPaymentLedgerEntry[]>([]);
  const [summary, setSummary] = useState<AdminPaymentLedgerSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [gatewayFilter, setGatewayFilter] = useState<GatewayFilter>("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("Start date cannot be later than end date.");
      setLoading(false);
      return;
    }

    const res = await adminApi.payments.list({
      search: debouncedSearch || undefined,
      status: statusFilter === "all" ? undefined : statusFilter,
      gateway: gatewayFilter === "ALL" ? undefined : gatewayFilter,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      limit: PAGE_SIZE,
    });

    if (!res.success || !res.data) {
      setError(res.error || "Unable to load payment ledger records.");
      setLoading(false);
      return;
    }

    setEntries(res.data);
    setTotal(res.meta?.total ?? res.data.length);
    setTotalPages(Math.max(1, res.meta?.totalPages ?? 1));
    if (res.meta?.summary) {
      setSummary(res.meta.summary);
    }
    setLoading(false);
  }, [debouncedSearch, statusFilter, gatewayFilter, dateFrom, dateTo, page]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleExportCsv = () => {
    if (entries.length === 0) {
      setNotice("No payment records match the current filters to export.");
      return;
    }

    downloadCsvFile(
      "shrivi-payments-ledger.csv",
      [
        "Record Type",
        "Transaction ID",
        "Order ID",
        "Customer Name",
        "Gateway",
        "Gateway Order Ref",
        "Gateway Payment Ref",
        "Method",
        "Amount",
        "Currency",
        "Order Payment Status",
        "Gateway Status",
        "Created At",
        "Updated At",
      ],
      entries.map((entry) => [
        entry.recordType,
        entry.transactionId || "",
        entry.orderId,
        entry.customerName,
        entry.gateway,
        entry.gatewayOrderId || "",
        entry.gatewayPaymentId || "",
        entry.paymentMethod,
        entry.amount,
        entry.currency,
        entry.paymentStatus,
        entry.transactionStatus || "",
        entry.createdAt,
        entry.updatedAt,
      ])
    );
    setNotice(`Exported ${entries.length} ledger entry(s) to CSV.`);
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setGatewayFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== "all" ||
    gatewayFilter !== "ALL" ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Read-Only Financial Ledger
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">PostgreSQL Payment Records</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Payments Ledger
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Verified gateway transactions, COD order settlements, and payment reconciliation records.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => void loadPayments()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || entries.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
            <span>Export CSV Statement</span>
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
            onClick={() => void loadPayments()}
            className="px-3 py-1 rounded bg-error text-on-error font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Database-Derived Summary Cards */}
      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
            Settled / Paid
          </span>
          <div className="text-xl font-bold font-tabular-data text-emerald-300 mt-1">
            {formatInr(summary.totalPaidAmount)}
          </div>
          <span className="text-xs text-outline mt-1 font-tabular-data">
            {summary.paidOrdersCount} paid order{summary.paidOrdersCount === 1 ? "" : "s"}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
            Pending / COD
          </span>
          <div className="text-xl font-bold font-tabular-data text-amber-300 mt-1">
            {formatInr(summary.totalPendingAmount)}
          </div>
          <span className="text-xs text-outline mt-1 font-tabular-data">
            {summary.pendingOrdersCount} pending ({summary.codOrdersCount} COD)
          </span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-rose-400 font-semibold">
            Failed Payments
          </span>
          <div className="text-xl font-bold font-tabular-data text-rose-300 mt-1">
            {summary.failedCount}
          </div>
          <span className="text-xs text-outline mt-1">
            Orders in failed payment state
          </span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">
            Gateway Records
          </span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">
            {summary.gatewayTransactionsCount}
          </div>
          <span className="text-xs text-outline mt-1 font-tabular-data">
            {summary.refundedCount > 0
              ? `${summary.refundedCount} refunded (${formatInr(summary.refundedAmount)})`
              : "0 refunded orders"}
          </span>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="relative z-10 rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                search
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search order ID, tx ID, pay_xxx, order_xxx, or customer..."
                className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by payment gateway"
                value={gatewayFilter}
                onChange={(e) => {
                  setGatewayFilter(e.target.value as GatewayFilter);
                  setPage(1);
                }}
                className="bg-surface-container text-on-surface text-xs font-semibold px-3 py-2 rounded-lg border border-surface-container-high outline-none"
              >
                {GATEWAY_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <input
                aria-label="Filter from date"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="bg-surface-container text-on-surface text-xs px-2.5 py-2 rounded-lg border border-surface-container-high outline-none font-tabular-data"
              />
              <span className="text-xs text-outline">to</span>
              <input
                aria-label="Filter to date"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="bg-surface-container text-on-surface text-xs px-2.5 py-2 rounded-lg border border-surface-container-high outline-none font-tabular-data"
              />

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-primary font-semibold"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content States */}
        {loading ? (
          <div className="p-10 text-center text-xs text-outline">
            Loading payment ledger records...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-outline text-[28px]">
              account_balance_wallet
            </span>
            <span className="text-sm font-semibold text-on-surface">
              No payment records match the current filters
            </span>
            <span className="text-xs text-outline">
              Adjust search criteria, gateway selection, or date boundaries to inspect other records.
            </span>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                    <th className="py-space-sm px-space-md">Transaction &amp; Gateway Refs</th>
                    <th className="py-space-sm px-space-md">Order</th>
                    <th className="py-space-sm px-space-md">Gateway &amp; Method</th>
                    <th className="py-space-sm px-space-md">Timestamps</th>
                    <th className="py-space-sm px-space-md text-right">Amount</th>
                    <th className="py-space-sm px-space-md text-right">Statuses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-high/40">
                  {entries.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-container/60 transition-colors">
                      <td className="py-space-md px-space-md">
                        <div className="flex flex-col gap-0.5">
                          {item.transactionId ? (
                            <span className="font-tabular-data text-xs text-primary font-bold">
                              {item.transactionId}
                            </span>
                          ) : (
                            <span className="text-xs text-outline italic">
                              No gateway tx (Order ledger)
                            </span>
                          )}
                          {item.gatewayPaymentId && (
                            <span className="font-tabular-data text-[11px] text-on-surface-variant">
                              Pay: {item.gatewayPaymentId}
                            </span>
                          )}
                          {item.gatewayOrderId && (
                            <span className="font-tabular-data text-[11px] text-outline">
                              Ref: {item.gatewayOrderId}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-space-md px-space-md">
                        <div className="flex flex-col">
                          <Link
                            href={`/orders/${encodeURIComponent(item.orderId)}`}
                            className="font-tabular-data text-xs text-on-surface font-semibold hover:text-primary hover:underline"
                          >
                            {item.orderId}
                          </Link>
                          <span className="text-[11px] text-on-surface-variant">
                            {item.customerName}
                          </span>
                          <span className="text-[10px] uppercase text-outline">
                            Order: {item.orderStatus}
                          </span>
                        </div>
                      </td>

                      <td className="py-space-md px-space-md text-xs">
                        <div className="flex flex-col items-start gap-1">
                          <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface font-semibold font-tabular-data text-[11px]">
                            {item.gateway}
                          </span>
                          <span className="text-[11px] text-outline">{item.paymentMethod}</span>
                        </div>
                      </td>

                      <td className="py-space-md px-space-md text-[11px] text-outline font-tabular-data">
                        <div className="flex flex-col">
                          <span>Created: {formatAdminDate(item.createdAt)}</span>
                          <span>Updated: {formatAdminDate(item.updatedAt)}</span>
                        </div>
                      </td>

                      <td className="py-space-md px-space-md text-right font-tabular-data">
                        <div className="text-sm font-bold text-on-surface">
                          {formatInr(item.amount)}
                        </div>
                        <div className="text-[10px] text-outline uppercase">{item.currency}</div>
                      </td>

                      <td className="py-space-md px-space-md text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${getPaymentBadgeClass(
                              item.paymentStatus
                            )}`}
                          >
                            {item.paymentStatus}
                          </span>
                          {item.transactionStatus && (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-medium font-tabular-data ${getTxStatusBadgeClass(
                                item.transactionStatus
                              )}`}
                            >
                              TX: {item.transactionStatus}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-surface-container-high/40">
              {entries.map((item) => (
                <div key={item.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <Link
                        href={`/orders/${encodeURIComponent(item.orderId)}`}
                        className="font-tabular-data text-xs font-bold text-primary hover:underline"
                      >
                        {item.orderId}
                      </Link>
                      <span className="text-xs text-on-surface font-medium">
                        {item.customerName}
                      </span>
                    </div>
                    <div className="text-right font-tabular-data">
                      <div className="text-sm font-bold text-on-surface">
                        {formatInr(item.amount)}
                      </div>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${getPaymentBadgeClass(
                          item.paymentStatus
                        )}`}
                      >
                        {item.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface font-semibold font-tabular-data">
                      {item.gateway}
                    </span>
                    <span className="text-outline">{item.paymentMethod}</span>
                    {item.transactionStatus && (
                      <span
                        className={`px-2 py-0.5 rounded font-tabular-data ${getTxStatusBadgeClass(
                          item.transactionStatus
                        )}`}
                      >
                        {item.transactionStatus}
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] text-outline font-tabular-data flex flex-col gap-0.5">
                    <span>
                      TX: {item.transactionId || "— (Order entry)"}
                      {item.gatewayPaymentId ? ` • Pay: ${item.gatewayPaymentId}` : ""}
                    </span>
                    <span>
                      Created {formatAdminDate(item.createdAt)} • Updated{" "}
                      {formatAdminDate(item.updatedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-surface-container-high/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-outline">
          <span className="font-tabular-data">
            Showing page {page} of {totalPages} ({total} matching payment record
            {total === 1 ? "" : "s"})
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="px-3 py-1.5 rounded-lg bg-surface-container border border-surface-container-high text-on-surface disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              className="px-3 py-1.5 rounded-lg bg-surface-container border border-surface-container-high text-on-surface disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
