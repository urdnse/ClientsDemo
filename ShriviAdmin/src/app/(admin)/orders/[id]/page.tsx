"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  adminApi,
  type AdminOrder,
  type AdminOrderStatus,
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

const TIMELINE_STEPS: AdminOrderStatus[] = [
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

function isCodPaymentMethod(method?: string): boolean {
  const lower = (method || "").trim().toLowerCase();
  return lower.includes("cash") || /\bcod\b/.test(lower);
}

export default function OrderDetailPage() {
  const params = useParams();
  const { can } = useAdminAuth();
  const orderId = params?.id as string;

  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<AdminOrderStatus>("confirmed");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showCodConfirm, setShowCodConfirm] = useState(false);
  const [confirmingCod, setConfirmingCod] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.orders.get(orderId);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load order details.");
      setLoading(false);
      return;
    }
    setOrder(res.data);
    setSelectedStatus(res.data.orderStatus);
    setCourierName(res.data.courier?.name || "");
    setTrackingNumber(res.data.courier?.trackingNumber || "");
    setTrackingUrl(res.data.courier?.trackingUrl || "");
    setLoading(false);
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleUpdateStatus = async () => {
    if (!order) return;
    if (
      selectedStatus === "cancelled" &&
      !confirm(
        `Cancel Order #${order.id}? This will atomically restore product inventory and cannot be undone.`
      )
    ) {
      return;
    }

    const courierValidation = validateCourierFormInput({
      courierName,
      trackingNumber,
      trackingUrl,
    });
    if (!courierValidation.valid) {
      setError(courierValidation.error);
      return;
    }

    const hadExistingTrackingUrl = Boolean(order.courier?.trackingUrl);
    const shouldClearTrackingUrl =
      hadExistingTrackingUrl && Boolean(courierValidation.courier) && !trackingUrl.trim();

    setUpdating(true);
    setError(null);
    setNotice(null);

    const res = await adminApi.orders.updateStatus(
      order.id,
      selectedStatus,
      courierValidation.courier,
      shouldClearTrackingUrl ? { clearTrackingUrl: true } : undefined
    );
    setUpdating(false);

    if (!res.success || !res.data) {
      setError(res.error || "Failed to update order status.");
      return;
    }

    setOrder(res.data);
    setSelectedStatus(res.data.orderStatus);
    setNotice(
      `Order #${res.data.id} updated to ${ORDER_STATUS_LABELS[res.data.orderStatus]}.`
    );
  };

  const handleConfirmCodPayment = async () => {
    if (!order || confirmingCod) return;
    setConfirmingCod(true);
    setError(null);
    setNotice(null);

    const res = await adminApi.orders.confirmCodPayment(order.id);
    setConfirmingCod(false);

    if (!res.success || !res.data) {
      setError(res.error || "Failed to confirm COD payment collection.");
      return;
    }

    setOrder(res.data);
    setShowCodConfirm(false);
    setNotice(
      res.message || `COD payment confirmed for Order #${res.data.id}. Payment status is now PAID.`
    );
  };

  if (loading) {
    return <div className="p-8 text-xs text-outline">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="p-8 max-w-xl flex flex-col gap-3">
        <div role="alert" className="p-4 rounded-xl bg-error-container/30 border border-error/50 text-error text-xs">
          {error || "Order not found."}
        </div>
        <Link href="/orders" className="text-xs text-primary font-semibold hover:underline">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const allowedTargets = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] || [];
  const activeStepIndex = TIMELINE_STEPS.indexOf(order.orderStatus);
  const canConfirmCodPayment =
    can("payments:write") &&
    isCodPaymentMethod(order.paymentMethod) &&
    order.paymentStatus === "pending" &&
    order.orderStatus !== "cancelled";

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-container-high/60 pb-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-tabular-data text-outline">
            <Link href="/orders" className="hover:text-primary transition-colors">
              Orders
            </Link>
            <span>/</span>
            <span className="text-primary font-bold">{order.id}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold">
              Order #{order.id}
            </h1>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold ${getOrderStatusBadgeClass(
                order.orderStatus
              )}`}
            >
              {ORDER_STATUS_LABELS[order.orderStatus]}
            </span>
          </div>
          <p className="font-body-md text-sm text-on-surface-variant">
            Placed on {formatAdminDate(order.createdAt)} via {order.paymentMethod} • Payment:{" "}
            <span className="text-primary font-semibold uppercase">{order.paymentStatus}</span>
          </p>
        </div>

        <Link
          href="/orders"
          className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold transition-all self-start md:self-auto"
        >
          Back to Orders
        </Link>
      </div>

      {notice && (
        <div className="rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl p-3.5 bg-error-container/30 border border-error/50 text-error text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Purchased Items */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">diamond</span>
              <span>Purchased Items ({order.items.length})</span>
            </h2>

            <div className="flex flex-col gap-3">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="p-4 rounded-xl bg-surface-container flex items-center justify-between gap-4 border border-surface-container-high"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative w-14 h-14 rounded-lg bg-surface-container-high overflow-hidden shrink-0 border border-primary/20">
                      <Image
                        src={item.image || "/images/demo/ring-solitaire.jpg"}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title-md text-sm text-on-surface font-bold truncate">
                        {item.name}
                      </span>
                      <span className="text-xs text-outline font-tabular-data">
                        {formatInr(item.unitPrice)} × {item.quantity}
                        {item.finish ? ` • ${item.finish}` : ""}
                        {item.size ? ` • ${item.size}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-bold text-on-surface font-tabular-data">
                      {formatInr(item.totalPrice)}
                    </div>
                    <div className="text-xs text-outline">Qty: {item.quantity}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-surface-container-high/60 pt-4 flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-outline">
                <span>Subtotal</span>
                <span className="font-tabular-data text-on-surface">{formatInr(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <span className="font-tabular-data">-{formatInr(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-outline">
                <span>GST (3%)</span>
                <span className="font-tabular-data text-on-surface">{formatInr(order.tax)}</span>
              </div>
              <div className="flex justify-between text-outline">
                <span>Shipping Fee</span>
                <span className="font-tabular-data text-on-surface">
                  {order.shippingFee === 0 ? "Free" : formatInr(order.shippingFee)}
                </span>
              </div>
              <div className="border-t border-surface-container-high/40 pt-2 flex justify-between text-sm font-bold text-on-surface">
                <span>Total Order Value</span>
                <span className="font-tabular-data text-primary text-base">
                  {formatInr(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Shipping & Delivery Info */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
              <span>Shipping & Delivery Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-surface-container flex flex-col gap-1 border border-surface-container-high">
                <span className="text-outline uppercase font-semibold">Courier Partner</span>
                <span className="text-on-surface font-bold text-sm">
                  {order.courier?.name || "Not assigned"}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-surface-container flex flex-col gap-1 border border-surface-container-high">
                <span className="text-outline uppercase font-semibold">Tracking Code (AWB)</span>
                <span className="text-primary font-tabular-data font-bold text-sm">
                  {order.courier?.trackingNumber || "—"}
                </span>
              </div>
            </div>

            {order.orderStatus === "cancelled" ? (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
                This order was cancelled. Any linked stock has been restored to inventory.
              </div>
            ) : (
              <div className="pt-2">
                <h3 className="text-xs uppercase font-semibold text-outline mb-3">Order Status Progression</h3>
                <div className="flex items-center justify-between text-xs font-tabular-data">
                  {TIMELINE_STEPS.map((st, idx) => (
                    <div key={st} className="flex flex-col items-center gap-1.5 flex-1 text-center">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          activeStepIndex >= idx
                            ? "bg-primary text-on-primary ring-2 ring-primary/40"
                            : "bg-surface-container text-outline"
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <span className="text-[11px] font-semibold text-on-surface">
                        {ORDER_STATUS_LABELS[st]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">person</span>
              <span>Customer Details</span>
            </h3>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Name</span>
                <span className="text-sm font-bold text-on-surface">{order.customer.name}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Email</span>
                <span className="text-on-surface font-medium">{order.customer.email}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Phone</span>
                <span className="text-on-surface font-medium font-tabular-data">{order.customer.phone}</span>
              </div>
              <div className="flex flex-col pt-2 border-t border-surface-container-high">
                <span className="text-outline uppercase font-semibold">Shipping Address</span>
                <span className="text-on-surface font-medium leading-relaxed mt-0.5">
                  {order.shippingAddress.street}, {order.shippingAddress.city},{" "}
                  {order.shippingAddress.state} {order.shippingAddress.pincode},{" "}
                  {order.shippingAddress.country}
                </span>
              </div>
              {order.notes && (
                <div className="flex flex-col pt-2 border-t border-surface-container-high">
                  <span className="text-outline uppercase font-semibold">Order Notes</span>
                  <span className="text-on-surface-variant mt-0.5">{order.notes}</span>
                </div>
              )}
            </div>
          </div>

          {canConfirmCodPayment && (
            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-primary/30 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                  COD Payment Collection
                </h3>
                <span className="px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 text-[10px] font-bold uppercase">
                  Pending
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Confirm cash collection ({formatInr(order.totalAmount)}) only after the courier or
                settlement report verifies COD payment receipt.
              </p>

              {!showCodConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowCodConfirm(true)}
                  className="w-full py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold transition-all"
                >
                  Confirm COD Payment Collected
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-surface-container border border-primary/40 flex flex-col gap-2.5">
                  <p className="text-xs text-on-surface font-medium leading-relaxed">
                    Confirm that <span className="text-primary font-bold">{formatInr(order.totalAmount)}</span>{" "}
                    COD payment was collected for Order #{order.id}? This marks the payment as{" "}
                    <span className="font-bold">PAID</span> and records an immutable audit entry.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={confirmingCod}
                      onClick={() => void handleConfirmCodPayment()}
                      className="flex-1 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold transition-all"
                    >
                      {confirmingCod ? "Confirming..." : "Yes, Confirm Paid"}
                    </button>
                    <button
                      type="button"
                      disabled={confirmingCod}
                      onClick={() => setShowCodConfirm(false)}
                      className="px-3 py-2 rounded-lg bg-surface-container-high text-xs text-on-surface font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {order.codAudit && (
            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-emerald-500/30 flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title-md text-sm text-on-surface font-bold">
                  COD Payment Audit
                </h3>
                <span className="px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 text-[10px] font-bold uppercase">
                  Paid
                </span>
              </div>
              <p className="text-on-surface-variant">
                Confirmed on {formatAdminDate(order.codAudit.confirmedAt)}
              </p>
              {order.codAudit.confirmedByEmail && (
                <p className="text-outline">
                  Confirmed by {order.codAudit.confirmedByEmail}
                  {order.codAudit.confirmedByRole ? ` (${order.codAudit.confirmedByRole})` : ""}
                </p>
              )}
            </div>
          )}

          {can("orders:write") && (
            <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Update Order Status</h3>

              {allowedTargets.length === 0 ? (
                <p className="text-xs text-outline">
                  Cancelled orders are terminal and cannot be modified further.
                </p>
              ) : (
                <>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as AdminOrderStatus)}
                    className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
                  >
                    {allowedTargets.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  {(selectedStatus === "processing" ||
                    selectedStatus === "shipped" ||
                    Boolean(order.courier)) && (
                    <div className="flex flex-col gap-2 pt-1">
                      <input
                        type="text"
                        value={courierName}
                        onChange={(e) => setCourierName(e.target.value)}
                        placeholder="Courier name (e.g. BlueDart)"
                        maxLength={80}
                        className="w-full bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none"
                      />
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="AWB Tracking Number"
                        maxLength={64}
                        className="w-full bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                      />
                      <input
                        type="url"
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        placeholder="Tracking URL (https://...)"
                        maxLength={500}
                        className="w-full bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none"
                      />
                    </div>
                  )}

                  {isSafeHttpsTrackingUrl(order.courier?.trackingUrl) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <a
                        href={order.courier?.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:underline"
                      >
                        <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        <span>
                          {isPlaceholderTrackingUrl(order.courier?.trackingUrl)
                            ? "Open Demo Tracking Link"
                            : "Open Courier Tracking Link"}
                        </span>
                      </a>
                      {isPlaceholderTrackingUrl(order.courier?.trackingUrl) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 text-[10px] font-semibold uppercase">
                          Demo Placeholder
                        </span>
                      )}
                    </div>
                  )}

                  {selectedStatus === "cancelled" && (
                    <p className="text-[11px] text-rose-400">
                      Cancelling restores item quantities into PostgreSQL inventory atomically.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => void handleUpdateStatus()}
                    className="w-full py-2.5 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold transition-all"
                  >
                    {updating ? "Updating..." : "Save Order Status"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
