"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr } from "@/lib/catalog-mapper";
import type { Order, OrderStatus } from "@/server/types/api";

function buildTimeline(status: OrderStatus, createdAt: string) {
  const placedDate = new Date(createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  if (status === "cancelled") {
    return [
      { label: "Order Placed", date: placedDate, completed: true },
      { label: "Cancelled", date: "Order Cancelled", completed: true },
    ];
  }

  const rank: Record<Exclude<OrderStatus, "cancelled">, number> = {
    pending: 0,
    confirmed: 1,
    processing: 2,
    shipped: 3,
    delivered: 4,
  };
  const currentRank = rank[status] ?? 1;

  return [
    { label: "Order Placed", date: placedDate, completed: currentRank >= 1 },
    { label: "Hallmark Quality Check", date: currentRank >= 2 ? "Completed" : "In Queue", completed: currentRank >= 2 },
    { label: "Dispatched", date: currentRank >= 3 ? "Shipped" : "Pending Dispatch", completed: currentRank >= 3 },
    { label: "Delivered", date: currentRank >= 4 ? "Delivered" : "Estimated 3–5 Days", completed: currentRank >= 4 },
  ];
}

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const { user, products } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !id) return;
    let active = true;
    setLoading(true);
    setError(null);
    shriviApi.orders
      .get(id)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setOrder(res.data);
        } else {
          setOrder(null);
          setError(res.error || "Order not found");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, id]);

  const getProductHref = (productId: string) => {
    const match = products.find((p) => p.id === productId);
    return `/products/${match?.slug || productId}`;
  };

  if (loading) {
    return (
      <AccountShell title={`Order #${id}`} subtitle="Loading order details...">
        <div className="h-64 bg-surface-container border border-outline rounded-sm animate-pulse" />
      </AccountShell>
    );
  }

  if (!order || error) {
    return (
      <AccountShell title="Order Not Found" subtitle={error || "We could not locate this order."}>
        <div className="bg-surface-container border border-outline rounded-sm p-xl text-center">
          <p className="font-body text-body-sm text-on-surface-variant mb-md">
            {error || "This order does not exist or belongs to another account."}
          </p>
          <Link
            href="/account/orders"
            className="inline-block bg-primary text-on-primary px-xl py-sm rounded-sm font-label text-label-sm uppercase tracking-widest"
          >
            Back to My Orders
          </Link>
        </div>
      </AccountShell>
    );
  }

  const timeline = buildTimeline(order.orderStatus, order.createdAt);
  const placedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <AccountShell
      title={`Order #${order.id}`}
      subtitle={`Placed on ${placedDate} · ${order.orderStatus.toUpperCase()}`}
    >
      <div className="flex flex-col gap-lg">
        {/* Order Timeline */}
        <section className="bg-surface-container border border-outline rounded-sm p-lg">
          <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
            Order Timeline
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-md">
            {timeline.map((step) => (
              <div key={step.label} className="flex items-start gap-sm">
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-muted-grey shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-title text-body-md text-on-surface">
                    {step.label}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {step.date}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {order.courier?.trackingNumber && (
            <p className="font-body text-body-sm text-primary mt-md">
              Courier: {order.courier.name} · Tracking #{order.courier.trackingNumber}
            </p>
          )}
        </section>

        {/* Purchased Items */}
        <section className="bg-surface-container border border-outline rounded-sm p-lg">
          <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
            Purchased Items ({order.items.length})
          </h2>
          <div className="flex flex-col gap-md">
            {order.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-md border-b border-outline pb-md last:border-b-0 last:pb-0"
              >
                <div className="flex items-center gap-md">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-20 object-cover rounded-sm border border-outline"
                  />
                  <div>
                    <Link
                      href={getProductHref(item.productId)}
                      className="font-title text-title-md text-on-surface hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {[item.finish, item.size].filter(Boolean).join(" · ") || "925 Sterling Silver"} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-body text-body-md text-on-surface tabular-nums">
                  {formatInr(item.totalPrice)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Shipping & Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          <section className="bg-surface-container border border-outline rounded-sm p-lg">
            <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
              Shipping &amp; Payment
            </h2>
            <p className="font-title text-title-md text-on-surface">
              {order.shippingAddress.name}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              {order.shippingAddress.street}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.pincode}
              <br />
              {order.shippingAddress.country}
            </p>
            <p className="font-body text-body-sm text-primary mt-md">
              Payment: {order.paymentMethod} ({order.paymentStatus.toUpperCase()})
            </p>
          </section>

          <section className="bg-surface-container border border-outline rounded-sm p-lg">
            <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
              Order Summary
            </h2>
            <div className="flex flex-col gap-sm font-body text-body-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Items Subtotal</span>
                <span className="tabular-nums">{formatInr(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>
                    Coupon Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span className="tabular-nums">-{formatInr(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-on-surface-variant">GST (3%)</span>
                <span className="tabular-nums">{formatInr(order.tax)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Insured Shipping</span>
                <span className="text-success">
                  {order.shippingFee === 0 ? "FREE" : formatInr(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-sm border-t border-outline font-title text-title-md">
                <span>Order Total</span>
                <span className="tabular-nums text-primary">
                  {formatInr(order.totalAmount)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
