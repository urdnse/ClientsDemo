"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Package, Truck } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr, isPlaceholderTrackingUrl } from "@/lib/catalog-mapper";
import type { Order, OrderStatus } from "@/server/types/api";

type OrderFilterTab = "all" | "processing" | "shipped" | "delivered" | "cancelled";

const ORDER_TABS: Array<{ key: OrderFilterTab; label: string }> = [
  { key: "all", label: "All Orders" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function matchesOrderTab(status: OrderStatus, tab: OrderFilterTab): boolean {
  if (tab === "all") return true;
  if (tab === "processing") {
    return status === "pending" || status === "confirmed" || status === "processing";
  }
  return status === tab;
}

export default function MyOrdersPage() {
  const { user, products } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<OrderFilterTab>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await shriviApi.orders.list();
    if (!res.success || !Array.isArray(res.data)) {
      setError(res.error || "Unable to load your orders.");
      setOrders([]);
    } else {
      setOrders(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadOrders();
  }, [user, loadOrders]);

  const filteredOrders = useMemo(
    () => orders.filter((order) => matchesOrderTab(order.orderStatus, activeTab)),
    [orders, activeTab]
  );

  const getProductHref = (productId: string) => {
    const match = products.find((p) => p.id === productId);
    return `/products/${match?.slug || productId}`;
  };

  return (
    <AccountShell
      title="My Orders"
      subtitle="View and track your SHRIVI jewellery orders."
    >
      <div className="flex flex-col gap-md">
        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex flex-wrap items-center gap-xs border-b border-outline pb-sm"
        >
          {ORDER_TABS.map((tab) => {
            const count = orders.filter((o) => matchesOrderTab(o.orderStatus, tab.key)).length;
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors border ${
                  selected
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface text-on-surface-variant border-outline hover:border-primary/50"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex flex-col gap-md">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 bg-surface-container border border-outline rounded-sm animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="bg-surface-container border border-outline rounded-sm p-lg text-center">
            <p className="font-body text-body-sm text-error mb-md">{error}</p>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase"
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-surface-container border border-outline rounded-sm p-xl text-center">
            <Package className="w-8 h-8 text-muted-grey mx-auto mb-sm" />
            <p className="font-title text-title-md text-on-surface">
              You haven&apos;t placed any orders yet
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs mb-md">
              Discover hallmarked 925 sterling silver pieces crafted for everyday radiance.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-sm">
              <Link
                href="/collections"
                className="inline-block bg-primary text-on-primary hover:bg-primary-hover px-xl py-sm rounded-sm font-label text-label-sm uppercase tracking-widest"
              >
                Shop Silver Jewellery
              </Link>
              <Link
                href="/track-order"
                className="inline-block border border-outline text-on-surface hover:border-primary px-lg py-sm rounded-sm font-label text-label-sm uppercase tracking-wider"
              >
                Track a Guest Order
              </Link>
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-surface-container border border-outline rounded-sm p-xl text-center">
            <Package className="w-7 h-7 text-muted-grey mx-auto mb-sm" />
            <p className="font-title text-title-md text-on-surface">
              No {ORDER_TABS.find((t) => t.key === activeTab)?.label.toLowerCase()} found
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className="mt-md border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider"
            >
              Show All Orders
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-md">
            {filteredOrders.map((order) => (
              <article
                key={order.id}
                className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col gap-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sm pb-md border-b border-outline">
                  <div>
                    <p className="font-title text-title-md text-on-surface tabular-nums">
                      Order #{order.id}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {order.paymentMethod} · Total{" "}
                      <span className="font-medium text-on-surface tabular-nums">
                        {formatInr(order.totalAmount)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-xs">
                    <span className="bg-surface-container-low text-on-surface-variant border border-outline px-sm py-xs rounded-sm font-label text-[11px] uppercase">
                      Payment: {order.paymentStatus}
                    </span>
                    <span className="bg-surface-container-low text-primary px-sm py-xs rounded-sm font-label text-label-sm uppercase">
                      {order.orderStatus}
                    </span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-xs rounded-sm font-label text-label-sm uppercase tracking-wider transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                  {order.items.map((item, index) => (
                    <Link
                      key={`${item.productId}-${index}`}
                      href={getProductHref(item.productId)}
                      className="flex items-center gap-sm hover:opacity-90"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 object-cover rounded-sm border border-outline shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-title text-body-md text-on-surface truncate">
                          {item.name}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          Qty: {item.quantity} · {formatInr(item.totalPrice)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="pt-sm border-t border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-xs text-xs text-on-surface-variant">
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                    <span>
                      {order.shippingAddress.name} · {order.shippingAddress.street},{" "}
                      {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                      {order.shippingAddress.pincode}
                    </span>
                  </div>
                  {order.courier?.trackingNumber && (
                    <div className="flex items-center gap-1.5 text-on-surface">
                      <Truck className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>
                        {order.courier.name} · #{order.courier.trackingNumber}
                      </span>
                      {order.courier.trackingUrl &&
                        !isPlaceholderTrackingUrl(order.courier.trackingUrl) && (
                          <a
                            href={order.courier.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline ml-1"
                          >
                            Track
                          </a>
                        )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AccountShell>
  );
}
