"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Package, Search, Truck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr, isPlaceholderTrackingUrl } from "@/lib/catalog-mapper";
import { readOrderReceiptToken } from "@/lib/razorpay-checkout";
import type { Order } from "@/server/types/api";

export default function TrackOrderPage() {
  const { user } = useStore();
  const [orderIdInput, setOrderIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = orderIdInput.trim();
    if (!cleanId) return;

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const receiptToken = !user ? readOrderReceiptToken(cleanId) : undefined;
      const res = await shriviApi.orders.get(cleanId, receiptToken);
      if (res.success && res.data) {
        setOrder(res.data);
      } else {
        setError(
          res.status === 401 || res.status === 403
            ? "To protect your privacy, order status can only be viewed while signed in to the ordering account or on the browser session where this guest order was placed."
            : res.error || "Order not found."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-md md:px-2xl py-xl md:py-2xl">
      <div className="border-b border-outline pb-lg mb-xl">
        <span className="font-label text-label-md uppercase text-primary tracking-widest block mb-xs">
          Customer Care
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Track Your Order
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-xs">
          Check live status and courier tracking details for your SHRIVI order.
        </p>
      </div>

      <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-xl flex flex-col gap-md">
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-grey absolute left-md top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              placeholder="Enter Order Reference (e.g. ORD-2026-123456)"
              aria-label="Order reference number"
              className="w-full bg-surface border border-outline rounded-sm pl-10 pr-md py-sm text-body-md focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-on-primary hover:bg-primary-hover px-xl py-sm rounded-sm font-label text-label-md uppercase tracking-widest disabled:opacity-60"
          >
            {loading ? "Checking..." : "Track Order"}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-sm text-xs text-on-surface-variant pt-xs border-t border-outline">
          <span>
            {user
              ? `Signed in as ${user.email}`
              : "Have an account? Sign in to view your complete order history."}
          </span>
          <Link
            href={user ? "/account/orders" : "/login?redirect=/account/orders"}
            className="font-label text-label-sm uppercase text-primary hover:underline"
          >
            {user ? "Go to My Orders →" : "Sign In to My Orders →"}
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-lg bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-sm">
          <p className="font-body text-body-sm text-error">{error}</p>
          <div className="flex flex-wrap gap-sm">
            {!user && (
              <Link
                href="/login?redirect=/account/orders"
                className="bg-primary text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/contact"
              className="border border-primary text-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider"
            >
              Contact Care Team
            </Link>
          </div>
        </div>
      )}

      {order && (
        <div className="mt-lg bg-surface-container border border-outline rounded-sm p-lg md:p-xl flex flex-col gap-md">
          <div className="flex flex-wrap items-center justify-between gap-sm border-b border-outline pb-md">
            <div className="flex items-center gap-sm">
              <Package className="w-5 h-5 text-primary shrink-0" />
              <div>
                <h2 className="font-title text-title-md text-on-surface tabular-nums">
                  Order #{order.id}
                </h2>
                <p className="font-body text-xs text-on-surface-variant">
                  {order.orderStatus.toUpperCase()} · Payment{" "}
                  {order.paymentStatus.toUpperCase()} · {formatInr(order.totalAmount)}
                </p>
              </div>
            </div>
            <Link
              href={`/order-confirmation?orderId=${encodeURIComponent(order.id)}`}
              className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider"
            >
              Full Summary
            </Link>
          </div>

          <div className="bg-surface border border-outline rounded-sm p-md">
            <h3 className="font-label text-label-sm uppercase text-primary tracking-wider mb-xs">
              Shipping Address
            </h3>
            <p className="font-body text-body-sm text-on-surface font-medium">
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
          </div>

          {order.courier?.trackingNumber ? (
            <div className="bg-surface border border-outline rounded-sm p-md flex flex-wrap items-center justify-between gap-sm">
              <div className="flex items-center gap-sm">
                <Truck className="w-4 h-4 text-primary shrink-0" />
                <div className="font-body text-body-sm">
                  <p className="text-on-surface font-medium">
                    {order.courier.name}
                  </p>
                  <p className="text-on-surface-variant text-xs tabular-nums">
                    Tracking #{order.courier.trackingNumber}
                  </p>
                </div>
              </div>
              {order.courier.trackingUrl &&
                order.courier.trackingUrl.startsWith("https://") && (
                  <a
                    href={order.courier.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-primary text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider"
                  >
                    {isPlaceholderTrackingUrl(order.courier.trackingUrl)
                      ? "Demo Tracking Link →"
                      : "Track Shipment →"}
                  </a>
                )}
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              Courier tracking details will appear here once your order is dispatched.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
