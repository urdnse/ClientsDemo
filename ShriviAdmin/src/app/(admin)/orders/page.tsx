"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { adminApi, type AdminOrder } from "@/lib/api-client";
import { downloadCsvFile } from "@/lib/csv-export";
import {
  formatAdminDate,
  formatInr,
  getOrderStatusBadgeClass,
  isRevenueEligibleOrder,
  ORDER_STATUS_LABELS,
} from "@/lib/admin-formatters";

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.orders.list();
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load orders.");
      setLoading(false);
      return;
    }
    setOrders(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q) ||
        o.shippingAddress.city.toLowerCase().includes(q) ||
        o.items.some((item) => item.name.toLowerCase().includes(q));
      const matchesStatus =
        selectedStatus === "All" ||
        o.orderStatus === selectedStatus.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, selectedStatus]);

  const metrics = useMemo(() => {
    const nonCancelledRevenue = orders
      .filter(isRevenueEligibleOrder)
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    return {
      total: orders.length,
      nonCancelledRevenue,
      awaiting: orders.filter(
        (o) => o.orderStatus === "pending" || o.orderStatus === "confirmed"
      ).length,
      processing: orders.filter((o) => o.orderStatus === "processing").length,
      shipped: orders.filter((o) => o.orderStatus === "shipped").length,
      delivered: orders.filter((o) => o.orderStatus === "delivered").length,
    };
  }, [orders]);

  const handleExportCsv = () => {
    downloadCsvFile(
      "shrivi-orders.csv",
      ["Order ID", "Date", "Customer Name", "Email", "City", "Payment", "Payment Status", "Order Status", "Total (INR)"],
      filteredOrders.map((o) => [
        o.id,
        o.createdAt,
        o.customer.name,
        o.customer.email,
        o.shippingAddress.city,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.totalAmount,
      ])
    );
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Fulfillment & Dispatch
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Order Management</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Orders
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Track live customer purchases, fulfillment stages, payment confirmations, and dispatches.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || filteredOrders.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">download</span>
          <span>Export Orders CSV</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* 5 SUMMARY METRICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Total Orders</span>
          <div className="text-lg font-bold font-tabular-data text-on-surface mt-1">
            {loading ? "—" : metrics.total}
          </div>
          <span className="text-[10px] text-primary mt-0.5">
            {loading ? "—" : `${formatInr(metrics.nonCancelledRevenue)} gross`}
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">Pending / Confirmed</span>
          <div className="text-lg font-bold font-tabular-data text-amber-400 mt-1">
            {loading ? "—" : metrics.awaiting}
          </div>
          <span className="text-[10px] text-outline mt-0.5">Awaiting processing</span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-primary font-semibold">Processing</span>
          <div className="text-lg font-bold font-tabular-data text-primary mt-1">
            {loading ? "—" : metrics.processing}
          </div>
          <span className="text-[10px] text-outline mt-0.5">In packaging</span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">Shipped</span>
          <div className="text-lg font-bold font-tabular-data text-sky-400 mt-1">
            {loading ? "—" : metrics.shipped}
          </div>
          <span className="text-[10px] text-outline mt-0.5">In transit</span>
        </div>
        <div className="p-3.5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between col-span-2 sm:col-span-1">
          <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">Delivered</span>
          <div className="text-lg font-bold font-tabular-data text-emerald-400 mt-1">
            {loading ? "—" : metrics.delivered}
          </div>
          <span className="text-[10px] text-outline mt-0.5">Completed</span>
        </div>
      </div>

      {/* Orders Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order ID, customer name, email, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
            {["All", "Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1 text-xs rounded-md font-semibold transition-all shrink-0 ${
                  selectedStatus === st
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* MOBILE CARDS */}
        <div className="md:hidden flex flex-col divide-y divide-surface-container-high/40">
          {loading ? (
            <div className="p-6 text-center text-xs text-outline">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-6 text-center text-xs text-outline">No matching orders found.</div>
          ) : (
            filteredOrders.map((order) => {
              const firstItem = order.items[0];
              const totalUnits = order.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <div key={order.id} className="p-4 flex flex-col gap-3 hover:bg-surface-container/40">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-tabular-data text-sm font-bold text-primary">
                        {order.id}
                      </span>
                      <span className="text-xs text-outline">{formatAdminDate(order.createdAt)}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${getOrderStatusBadgeClass(
                        order.orderStatus
                      )}`}
                    >
                      {ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-surface-container shrink-0 border border-surface-container-high">
                      <Image
                        src={firstItem?.image || "/images/demo/ring-solitaire.jpg"}
                        alt={firstItem?.name || order.id}
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-on-surface truncate">
                        {order.customer.name}
                      </span>
                      <span className="text-[11px] text-outline truncate">
                        {firstItem?.name || "Order Items"} ({totalUnits} qty)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-surface-container-high/40">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold font-tabular-data text-on-surface">
                        {formatInr(order.totalAmount)}
                      </span>
                      <span className="text-[10px] text-outline">({order.paymentMethod})</span>
                    </div>
                    <Link
                      href={`/orders/${order.id}`}
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-primary font-semibold border border-primary/20 flex items-center gap-1"
                    >
                      <span>View Details</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP TABLE */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Date</th>
                <th className="py-space-sm px-space-md text-right">Total Amount</th>
                <th className="py-space-sm px-space-md">Payment</th>
                <th className="py-space-sm px-space-md">Order Status</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container/60 transition-colors">
                    <td className="py-space-md px-space-md font-tabular-data text-body-sm text-primary font-bold">
                      {order.id}
                    </td>
                    <td className="py-space-md px-space-md">
                      <div className="flex flex-col min-w-0">
                        <span className="font-title-md text-body-md text-on-surface font-semibold truncate">
                          {order.customer.name}
                        </span>
                        <span className="text-xs text-outline truncate">
                          {order.shippingAddress.city}, {order.shippingAddress.state}
                        </span>
                      </div>
                    </td>
                    <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                      {formatAdminDate(order.createdAt)}
                    </td>
                    <td className="py-space-md px-space-md text-right font-tabular-data text-body-sm text-on-surface font-bold">
                      {formatInr(order.totalAmount)}
                    </td>
                    <td className="py-space-md px-space-md">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                        {order.paymentMethod} ({order.paymentStatus})
                      </span>
                    </td>
                    <td className="py-space-md px-space-md">
                      <span
                        className={`px-2 py-0.5 rounded font-label-md text-[11px] font-semibold ${getOrderStatusBadgeClass(
                          order.orderStatus
                        )}`}
                      >
                        {ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus}
                      </span>
                    </td>
                    <td className="py-space-md px-space-md text-right">
                      <Link
                        href={`/orders/${order.id}`}
                        className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-primary hover:text-primary-fixed font-semibold border border-primary/20 transition-all inline-flex items-center gap-1"
                      >
                        <span>View</span>
                        <span className="material-symbols-outlined text-[14px]">visibility</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
