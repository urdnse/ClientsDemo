"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  RefreshCw,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr, isPlaceholderTrackingUrl } from "@/lib/catalog-mapper";
import {
  clearPendingOnlineOrder,
  executeRazorpayOrderPayment,
  isCodPaymentMethod,
  readOrderReceiptToken,
  readPendingOnlineOrder,
  verifyStoredPaymentOrReconcile,
  type OnlinePaymentPhase,
} from "@/lib/razorpay-checkout";
import type { Order } from "@/server/types/api";

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams?.get("orderId") || "";
  const { user, authLoading, clearCart, refreshCatalog, showToast } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentPhase, setPaymentPhase] = useState<OnlinePaymentPhase>("idle");
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);

  const getReceiptToken = useCallback((): string | undefined => {
    if (user || !orderId) return undefined;
    return readOrderReceiptToken(orderId);
  }, [user, orderId]);

  const fetchOrderState = useCallback(async () => {
    if (!orderId) return null;
    const receiptToken = getReceiptToken();
    const res = await shriviApi.orders.get(orderId, receiptToken);
    if (res.success && res.data) {
      setOrder(res.data);
      setError(null);
      if (res.data.paymentStatus === "paid") {
        const savedPending = readPendingOnlineOrder();
        if (savedPending?.orderId === res.data.id) {
          clearPendingOnlineOrder();
          clearCart();
          void refreshCatalog();
        }
      }
      return res.data;
    }
    setOrder(null);
    setError(res.error || "Unable to retrieve order confirmation.");
    return null;
  }, [orderId, getReceiptToken, clearCart, refreshCatalog]);

  useEffect(() => {
    if (authLoading) return;
    if (!orderId) {
      setError("No order reference was provided.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    shriviApi.orders
      .get(orderId, getReceiptToken())
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setOrder(res.data);
          if (res.data.paymentStatus === "paid") {
            const savedPending = readPendingOnlineOrder();
            if (savedPending?.orderId === res.data.id) {
              clearPendingOnlineOrder();
              clearCart();
              void refreshCatalog();
            }
          }
        } else {
          setOrder(null);
          setError(res.error || "Unable to retrieve order confirmation.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId, authLoading, getReceiptToken, clearCart, refreshCatalog]);

  const handleCompletePayment = async () => {
    if (!order || paymentPhase !== "idle") return;
    setPaymentActionError(null);

    try {
      const result = await executeRazorpayOrderPayment({
        orderId: order.id,
        receiptToken: getReceiptToken(),
        customer: {
          name: order.customer.name,
          email: order.customer.email,
          phone: order.customer.phone,
        },
        onPhaseChange: setPaymentPhase,
      });

      if (result.outcome === "paid") {
        clearPendingOnlineOrder();
        clearCart();
        void refreshCatalog();
        showToast("Payment verified! Order confirmed.");
        await fetchOrderState();
        return;
      }

      if (result.outcome === "dismissed") {
        const msg =
          "Razorpay payment window was closed before completion. Please retry when ready.";
        setPaymentActionError(msg);
        await fetchOrderState();
        return;
      }

      setPaymentActionError(result.errorMessage);
      showToast(result.errorMessage);
      await fetchOrderState();
    } finally {
      setPaymentPhase("idle");
    }
  };

  const handleRefreshPaymentStatus = async () => {
    if (!order || paymentPhase !== "idle") return;
    setPaymentActionError(null);

    try {
      const savedPending = readPendingOnlineOrder();
      const reconciliation = await verifyStoredPaymentOrReconcile({
        orderId: order.id,
        receiptToken: getReceiptToken(),
        lastPaymentResponse:
          savedPending?.orderId === order.id
            ? savedPending.lastPaymentResponse
            : undefined,
        amountInPaise:
          savedPending?.orderId === order.id
            ? savedPending.amountInPaise
            : undefined,
        currency:
          savedPending?.orderId === order.id ? savedPending.currency : undefined,
        onPhaseChange: setPaymentPhase,
      });

      if (reconciliation.outcome === "paid") {
        clearPendingOnlineOrder();
        clearCart();
        void refreshCatalog();
        showToast("Payment confirmed!");
      } else {
        setPaymentActionError(reconciliation.errorMessage);
      }

      await fetchOrderState();
    } finally {
      setPaymentPhase("idle");
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl">
        <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl animate-pulse space-y-md">
          <div className="h-12 w-12 bg-surface-container-low rounded-full mx-auto" />
          <div className="h-8 w-64 bg-surface-container-low rounded mx-auto" />
          <div className="h-32 w-full bg-surface-container-low rounded" />
        </div>
      </div>
    );
  }

  if (!order || error) {
    return (
      <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl">
        <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl text-center flex flex-col items-center gap-md">
          <PackageCheck className="w-12 h-12 text-muted-grey" strokeWidth={1.5} />
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Order Confirmation Unavailable
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-lg">
            {error || "Please sign in to inspect your persisted order details."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
            <Link
              href={user ? "/account/orders" : "/login?redirect=/account/orders"}
              className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
            >
              {user ? "View My Orders" : "Sign In"}
            </Link>
            <Link
              href="/collections"
              className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isCod = isCodPaymentMethod(order.paymentMethod);
  const isCancelled = order.orderStatus === "cancelled";
  const isPaidOnline = !isCod && order.paymentStatus === "paid";
  const needsOnlinePayment =
    !isCod &&
    !isCancelled &&
    (order.paymentStatus === "pending" || order.paymentStatus === "failed");

  return (
    <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl">
      <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl text-center flex flex-col items-center gap-md">
        {isCancelled ? (
          <>
            <AlertTriangle className="w-12 h-12 text-error" strokeWidth={1.5} />
            <span className="font-label text-label-md uppercase tracking-widest text-error">
              Order Cancelled
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Your SHRIVI Order Has Been Cancelled
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-lg">
              Order #{order.id} is marked as cancelled. Please place a new order if you would still like these pieces.
            </p>
          </>
        ) : needsOnlinePayment ? (
          <>
            {order.paymentStatus === "failed" ? (
              <AlertTriangle className="w-12 h-12 text-error" strokeWidth={1.5} />
            ) : (
              <Clock className="w-12 h-12 text-amber-600" strokeWidth={1.5} />
            )}
            <span
              className={`font-label text-label-md uppercase tracking-widest ${
                order.paymentStatus === "failed" ? "text-error" : "text-amber-700"
              }`}
            >
              {order.paymentStatus === "failed" ? "Payment Failed" : "Payment Pending"}
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {order.paymentStatus === "failed"
                ? "Complete Your Payment to Confirm Order"
                : "Awaiting Online Payment Confirmation"}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-lg">
              Order #{order.id} has been saved for {order.customer.name}, but online payment is not yet verified. Complete payment via Razorpay to confirm dispatch.
            </p>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-12 h-12 text-success" strokeWidth={1.5} />
            <span className="font-label text-label-md uppercase tracking-widest text-primary">
              {isPaidOnline ? "Payment Verified & Confirmed" : "Order Confirmed"}
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              {isPaidOnline
                ? "Payment Verified & Your Order Is Confirmed"
                : "Your SHRIVI Order Is Confirmed"}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-lg">
              Thank you for choosing SHRIVI, {order.customer.name}. Your order has been recorded and will be packaged
              in our signature gift box with an official BIS Hallmark certificate.
            </p>
          </>
        )}

        {needsOnlinePayment && (
          <div className="w-full bg-surface-container-low border border-outline rounded-sm p-md flex flex-col items-center gap-sm">
            {paymentActionError && (
              <p className="font-body text-xs text-error">{paymentActionError}</p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-sm">
              <button
                type="button"
                onClick={handleCompletePayment}
                disabled={paymentPhase !== "idle"}
                className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-sm rounded-sm font-label text-label-md uppercase tracking-widest disabled:opacity-60"
              >
                {paymentPhase === "initializing_gateway"
                  ? "Initializing Razorpay..."
                  : paymentPhase === "modal_open"
                  ? "Awaiting Razorpay Checkout..."
                  : paymentPhase === "verifying_payment"
                  ? "Verifying Payment..."
                  : `${
                      order.paymentStatus === "failed"
                        ? "Retry Payment"
                        : "Complete Payment"
                    } · ${formatInr(order.totalAmount)}`}
              </button>
              <button
                type="button"
                onClick={handleRefreshPaymentStatus}
                disabled={paymentPhase !== "idle"}
                className="border border-outline text-on-surface hover:border-primary hover:text-primary px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider disabled:opacity-50 inline-flex items-center gap-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Payment Status
              </button>
            </div>
          </div>
        )}

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-md text-left border-y border-outline py-lg my-sm">
          <div>
            <h2 className="font-label text-label-md uppercase text-primary mb-xs">
              Delivery &amp; Payment
            </h2>
            <p className="font-body text-body-sm text-on-surface">
              {order.shippingAddress.name}
              {order.shippingAddress.phone ? ` · ${order.shippingAddress.phone}` : ""}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              {order.shippingAddress.street}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.pincode}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              {order.shippingAddress.country}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              Payment: {order.paymentMethod} ({order.paymentStatus.toUpperCase()})
            </p>
            {order.paymentId && (
              <p className="font-body text-xs text-success mt-xs tabular-nums">
                Payment Ref: {order.paymentId}
              </p>
            )}
            {order.courier?.trackingNumber && (
              <p className="font-body text-xs text-primary mt-xs">
                Courier: {order.courier.name} · #{order.courier.trackingNumber}
                {order.courier.trackingUrl &&
                  order.courier.trackingUrl.startsWith("https://") && (
                    <>
                      {" · "}
                      <a
                        href={order.courier.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-primary-hover"
                      >
                        {isPlaceholderTrackingUrl(order.courier.trackingUrl)
                          ? "Track Package (Demo Link)"
                          : "Track Package"}
                      </a>
                    </>
                  )}
              </p>
            )}
          </div>
          <div>
            <h2 className="font-label text-label-md uppercase text-primary mb-xs">
              Order Summary
            </h2>
            <p className="font-body text-body-sm text-on-surface tabular-nums">
              Reference: #{order.id}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums mt-xs">
              Subtotal: {formatInr(order.subtotal)}
              {order.discount > 0 ? ` · Discount: -${formatInr(order.discount)}` : ""}
              {` · GST: ${formatInr(order.tax)}`}
            </p>
            <p className="font-body text-body-md text-primary font-semibold tabular-nums mt-xs">
              Order Total: {formatInr(order.totalAmount)}
            </p>
          </div>
        </div>

        <div className="w-full text-left flex flex-col gap-xs border-b border-outline pb-md">
          {order.items.map((item, idx) => (
            <div key={`${item.productId}-${idx}`} className="flex justify-between font-body text-body-sm">
              <span className="text-on-surface">
                {item.name} × {item.quantity}
              </span>
              <span className="tabular-nums text-on-surface-variant">
                {formatInr(item.totalPrice)}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
          <Link
            href={
              user
                ? `/account/orders/${order.id}`
                : `/login?redirect=${encodeURIComponent(`/account/orders/${order.id}`)}`
            }
            className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            View Order Details
          </Link>
          <Link
            href="/collections"
            className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-xl py-md rounded-sm font-label text-label-md uppercase tracking-widest"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl text-center text-body-sm text-on-surface-variant">
          Loading order confirmation...
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
