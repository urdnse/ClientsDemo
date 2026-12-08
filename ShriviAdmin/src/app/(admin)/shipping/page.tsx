"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminOrder,
  type AdminOrderStatus,
  type AdminShippingSummary,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import {
  ALLOWED_ORDER_TRANSITIONS,
  formatAdminDate,
  formatInr,
  getOrderStatusBadgeClass,
  isPlaceholderTrackingUrl,
  isSafeHttpsTrackingUrl,
  ORDER_STATUS_LABELS,
  validateCourierFormInput,
} from "@/lib/admin-formatters";
import { downloadCsvFile } from "@/lib/csv-export";

type ShippingFilterKey =
  | "all"
  | "needs_dispatch"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

const FILTER_TABS: Array<{ key: ShippingFilterKey; label: string }> = [
  { key: "all", label: "All Shipments" },
  { key: "needs_dispatch", label: "Needs Dispatch" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "In Transit" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

const PAGE_SIZE = 10;

const EMPTY_SUMMARY: AdminShippingSummary = {
  totalOrders: 0,
  awaitingDispatch: 0,
  inTransit: 0,
  delivered: 0,
  cancelled: 0,
  withCourierCount: 0,
  carriers: [],
};

export default function ShippingPage() {
  const { can } = useAdminAuth();
  const canEditShipping = can("orders:write");

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [summary, setSummary] = useState<AdminShippingSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<ShippingFilterKey>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [draftStatus, setDraftStatus] = useState<AdminOrderStatus>("shipped");
  const [draftCourierName, setDraftCourierName] = useState("");
  const [draftTrackingNumber, setDraftTrackingNumber] = useState("");
  const [draftTrackingUrl, setDraftTrackingUrl] = useState("");
  const [clearUrlChecked, setClearUrlChecked] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);

    const res = await adminApi.orders.list({
      status: selectedFilter === "all" ? undefined : selectedFilter,
      search: debouncedSearch || undefined,
      page,
      limit: PAGE_SIZE,
    });

    if (!res.success || !res.data) {
      setError(res.error || "Unable to load shipping and order tracking records.");
      setLoading(false);
      return;
    }

    setOrders(res.data);
    setTotal(res.meta?.total ?? res.data.length);
    setTotalPages(Math.max(1, res.meta?.totalPages ?? 1));
    if (res.meta?.shippingSummary) {
      setSummary(res.meta.shippingSummary);
    }
    setLoading(false);
  }, [selectedFilter, debouncedSearch, page]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const handleFilterChange = (filter: ShippingFilterKey) => {
    setSelectedFilter(filter);
    setPage(1);
  };

  const openTrackingEditor = (order: AdminOrder) => {
    setEditingOrder(order);
    setDraftStatus(order.orderStatus);
    setDraftCourierName(order.courier?.name || "");
    setDraftTrackingNumber(order.courier?.trackingNumber || "");
    setDraftTrackingUrl(order.courier?.trackingUrl || "");
    setClearUrlChecked(false);
    setModalError(null);
  };

  const closeTrackingEditor = () => {
    if (saving) return;
    setEditingOrder(null);
    setModalError(null);
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !canEditShipping) return;

    setModalError(null);

    const hasCourierInput =
      draftCourierName.trim().length > 0 ||
      draftTrackingNumber.trim().length > 0 ||
      draftTrackingUrl.trim().length > 0;

    if (!hasCourierInput && draftStatus === "shipped" && !editingOrder.courier) {
      setModalError("Enter courier name and AWB tracking number before marking shipped.");
      return;
    }

    if (hasCourierInput) {
      const validation = validateCourierFormInput({
        courierName: draftCourierName,
        trackingNumber: draftTrackingNumber,
        trackingUrl: clearUrlChecked ? "" : draftTrackingUrl,
      });
      if (!validation.valid) {
        setModalError(validation.error);
        return;
      }

      setSaving(true);
      const res = await adminApi.orders.updateTracking(editingOrder.id, {
        status: draftStatus,
        courier: validation.courier,
        clearTrackingUrl:
          clearUrlChecked && Boolean(editingOrder.courier?.trackingUrl),
      });
      setSaving(false);

      if (!res.success || !res.data) {
        setModalError(res.error || "Failed to update shipping tracking details.");
        return;
      }

      setEditingOrder(null);
      setNotice(
        `Tracking updated for Order #${res.data.id} (${ORDER_STATUS_LABELS[res.data.orderStatus]}).`
      );
      await loadShipments();
      return;
    }

    if (draftStatus === editingOrder.orderStatus && !clearUrlChecked) {
      setModalError("Update the status or enter courier tracking details before saving.");
      return;
    }

    setSaving(true);
    const res = await adminApi.orders.updateTracking(editingOrder.id, {
      status: draftStatus,
      ...(clearUrlChecked && editingOrder.courier?.trackingUrl
        ? { clearTrackingUrl: true }
        : {}),
    });
    setSaving(false);

    if (!res.success || !res.data) {
      setModalError(res.error || "Failed to update shipping status.");
      return;
    }

    setEditingOrder(null);
    setNotice(
      `Order #${res.data.id} updated to ${ORDER_STATUS_LABELS[res.data.orderStatus]}.`
    );
    await loadShipments();
  };

  const handleExportCsv = () => {
    if (orders.length === 0) {
      setNotice("No shipment rows match the current filter to export.");
      return;
    }

    downloadCsvFile(
      "shrivi-shipping-manifest.csv",
      [
        "Order ID",
        "Placed At",
        "Customer",
        "Phone",
        "City",
        "State",
        "Pincode",
        "Order Status",
        "Courier",
        "Tracking Number",
        "Tracking URL",
        "Total (INR)",
      ],
      orders.map((order) => [
        order.id,
        order.createdAt,
        order.customer.name,
        order.customer.phone,
        order.shippingAddress.city,
        order.shippingAddress.state,
        order.shippingAddress.pincode,
        order.orderStatus,
        order.courier?.name || "",
        order.courier?.trackingNumber || "",
        order.courier?.trackingUrl || "",
        order.totalAmount,
      ])
    );
    setNotice(`Exported ${orders.length} shipment record(s) to CSV.`);
  };

  const allowedEditorStatuses = editingOrder
    ? ALLOWED_ORDER_TRANSITIONS[editingOrder.orderStatus] || []
    : [];

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 right-1/4 w-[480px] h-[480px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Logistics &amp; Fulfillment
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl md:text-[32px] font-bold tracking-tight text-on-surface leading-tight">
            Shipping &amp; Tracking
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage real order dispatches, assign insured couriers, and update live AWB tracking links.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => void loadShipments()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container border border-surface-container-high hover:border-primary/40 text-xs text-on-surface font-semibold transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || orders.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed font-semibold text-xs shadow-lg shadow-black/20 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Export Manifest CSV</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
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
            onClick={() => void loadShipments()}
            className="px-3 py-1 rounded bg-error text-on-error font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Database-Derived Summary KPIs */}
      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">
            Needs Dispatch
          </span>
          <span className="text-2xl font-bold text-amber-300 font-tabular-data">
            {summary.awaitingDispatch}
          </span>
          <span className="text-[11px] text-outline">Pending, Confirmed &amp; Processing</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">
            In Transit
          </span>
          <span className="text-2xl font-bold text-sky-300 font-tabular-data">
            {summary.inTransit}
          </span>
          <span className="text-[11px] text-outline">Dispatched orders</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">
            Delivered
          </span>
          <span className="text-2xl font-bold text-emerald-300 font-tabular-data">
            {summary.delivered}
          </span>
          <span className="text-[11px] text-outline">Completed deliveries</span>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">
            With Courier Assigned
          </span>
          <span className="text-2xl font-bold text-primary font-tabular-data">
            {summary.withCourierCount}
          </span>
          <span className="text-[11px] text-outline">
            Across {summary.carriers.length} courier{summary.carriers.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Real Active Carriers Breakdown */}
      <div className="relative z-10 p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">local_shipping</span>
            <span>Courier Assignments in Database</span>
          </h2>
          <span className="text-[11px] text-outline font-tabular-data">
            Total orders: {summary.totalOrders}
          </span>
        </div>

        {summary.carriers.length === 0 ? (
          <p className="text-xs text-outline">
            No active orders have courier tracking assigned yet. Select an order below to assign a courier.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {summary.carriers.map((carrier) => (
              <div
                key={carrier.name}
                className="px-3 py-1.5 rounded-lg bg-surface-container border border-surface-container-high flex items-center gap-2 text-xs"
              >
                <span className="font-semibold text-on-surface">{carrier.name}</span>
                <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-bold font-tabular-data text-[11px]">
                  {carrier.count}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters & Search */}
      <div className="relative z-10 flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
        <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-xl border border-surface-container-high overflow-x-auto max-w-full">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleFilterChange(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedFilter === tab.key
                  ? "bg-primary text-on-primary shadow"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full lg:w-96 flex items-center bg-surface-container-low px-4 py-2.5 rounded-xl border border-surface-container-high focus-within:border-primary/50 transition-colors">
          <span className="material-symbols-outlined text-outline text-[18px] mr-2">search</span>
          <input
            type="text"
            placeholder="Search order ID, tracking #, courier, customer, city..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="bg-transparent border-none outline-none text-xs text-on-surface w-full placeholder:text-outline"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="text-xs text-outline hover:text-on-surface ml-2"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Shipments Table */}
      <div className="relative z-10 rounded-xl bg-surface-container-low/90 backdrop-blur-md border border-surface-container-high/60 shadow-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-outline">Loading shipment records...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-outline text-[28px]">inventory_2</span>
            <span className="text-sm font-semibold text-on-surface">
              No shipments match the selected filter
            </span>
            <span className="text-xs text-outline">
              Adjust your search query or status filter to inspect other orders.
            </span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-container-high bg-surface-container/40 text-outline text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-4 px-5">Order &amp; Value</th>
                  <th className="py-4 px-5">Recipient &amp; Destination</th>
                  <th className="py-4 px-5">Courier &amp; AWB</th>
                  <th className="py-4 px-5">Tracking Link</th>
                  <th className="py-4 px-5">Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/40 text-sm">
                {orders.map((order) => {
                  const hasSafeUrl = isSafeHttpsTrackingUrl(order.courier?.trackingUrl);
                  const isCancelled = order.orderStatus === "cancelled";

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-surface-container-high/30 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex flex-col">
                          <Link
                            href={`/orders/${encodeURIComponent(order.id)}`}
                            className="font-tabular-data text-sm font-bold text-primary hover:underline"
                          >
                            {order.id}
                          </Link>
                          <span className="text-xs text-on-surface font-tabular-data">
                            {formatInr(order.totalAmount)} • {order.items.length} item
                            {order.items.length === 1 ? "" : "s"}
                          </span>
                          <span className="text-[11px] text-outline">
                            {formatAdminDate(order.createdAt)}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex flex-col max-w-[240px]">
                          <span className="font-semibold text-on-surface truncate">
                            {order.customer.name}
                          </span>
                          <span className="text-xs text-on-surface-variant truncate">
                            {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                            {order.shippingAddress.pincode}
                          </span>
                          <span className="text-[11px] text-outline font-tabular-data">
                            {order.customer.phone}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        {order.courier?.name || order.courier?.trackingNumber ? (
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-on-surface">
                              {order.courier.name}
                            </span>
                            <span className="font-tabular-data text-xs text-primary">
                              {order.courier.trackingNumber || "Pending AWB"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-outline italic">Not assigned</span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-xs">
                        {hasSafeUrl ? (
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={order.courier?.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                            >
                              <span className="material-symbols-outlined text-[15px]">
                                open_in_new
                              </span>
                              <span>
                                {isPlaceholderTrackingUrl(order.courier?.trackingUrl)
                                  ? "Demo Track"
                                  : "Track"}
                              </span>
                            </a>
                            {isPlaceholderTrackingUrl(order.courier?.trackingUrl) && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 text-[10px] font-semibold uppercase">
                                Demo
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-outline">—</span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <span
                          className={`inline-block px-2.5 py-1 rounded text-[11px] font-bold ${getOrderStatusBadgeClass(
                            order.orderStatus
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[order.orderStatus]}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canEditShipping && !isCancelled && (
                            <button
                              type="button"
                              onClick={() => openTrackingEditor(order)}
                              className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-primary/20 text-on-surface hover:text-primary border border-surface-container-high text-xs font-semibold transition-all cursor-pointer"
                            >
                              {order.courier?.trackingNumber ? "Edit Tracking" : "Add Tracking"}
                            </button>
                          )}
                          <Link
                            href={`/orders/${encodeURIComponent(order.id)}`}
                            className="px-2.5 py-1.5 rounded-lg bg-surface-container/60 hover:bg-surface-container text-xs text-on-surface-variant font-medium transition-colors"
                          >
                            Order
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-surface-container-high/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-outline">
          <span className="font-tabular-data">
            Showing page {page} of {totalPages} ({total} matching order{total === 1 ? "" : "s"})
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

      {/* Edit Tracking Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-tracking-heading"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface-container-low border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="edit-tracking-heading"
                  className="font-title-lg text-base font-bold text-on-surface"
                >
                  Shipping Tracking — #{editingOrder.id}
                </h2>
                <p className="text-xs text-outline mt-0.5">
                  {editingOrder.customer.name} • {editingOrder.shippingAddress.city},{" "}
                  {editingOrder.shippingAddress.pincode}
                </p>
              </div>
              <button
                type="button"
                onClick={closeTrackingEditor}
                className="text-outline hover:text-on-surface text-xs font-semibold"
              >
                Close
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="rounded-lg p-3 bg-error-container/30 border border-error/50 text-error text-xs"
              >
                {modalError}
              </div>
            )}

            <form onSubmit={(e) => void handleSaveTracking(e)} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                  Fulfillment Status
                </label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as AdminOrderStatus)}
                  className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none"
                >
                  {allowedEditorStatuses
                    .filter((st) => st !== "cancelled")
                    .map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                </select>
                <span className="text-[11px] text-outline">
                  To cancel an order and restore inventory, open the Order detail page.
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                  Courier Name
                </label>
                <input
                  type="text"
                  value={draftCourierName}
                  onChange={(e) => setDraftCourierName(e.target.value)}
                  placeholder="e.g. BlueDart, Delhivery, Sequel"
                  maxLength={80}
                  className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                  AWB Tracking Number
                </label>
                <input
                  type="text"
                  value={draftTrackingNumber}
                  onChange={(e) => setDraftTrackingNumber(e.target.value)}
                  placeholder="e.g. BD-9988776655"
                  maxLength={64}
                  className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                  Tracking URL (HTTPS optional)
                </label>
                <input
                  type="url"
                  disabled={clearUrlChecked}
                  value={clearUrlChecked ? "" : draftTrackingUrl}
                  onChange={(e) => setDraftTrackingUrl(e.target.value)}
                  placeholder="https://track.courier.example/awb/... (demo placeholder)"
                  maxLength={500}
                  className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none disabled:opacity-50"
                />
                {editingOrder.courier?.trackingUrl && (
                  <label className="inline-flex items-center gap-2 text-[11px] text-on-surface-variant mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clearUrlChecked}
                      onChange={(e) => setClearUrlChecked(e.target.checked)}
                    />
                    <span>Clear saved tracking link</span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high/60">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeTrackingEditor}
                  className="px-4 py-2 rounded-lg bg-surface-container text-xs text-on-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Tracking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
