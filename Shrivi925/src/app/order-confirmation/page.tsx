"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PackageCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr } from "@/lib/catalog-mapper";
import type { Order } from "@/server/types/api";

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const { user, authLoading } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!orderId) {
      setError("No order reference was provided.");
      setLoading(false);
      return;
    }

    let receiptToken: string | undefined;
    if (!user) {
      try {
        receiptToken =
          sessionStorage.getItem(`shrivi_order_receipt_${orderId}`) || undefined;
      } catch {
        receiptToken = undefined;
      }
    }

    let active = true;
    setLoading(true);
    setError(null);
    shriviApi.orders
      .get(orderId, receiptToken)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setOrder(res.data);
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
  }, [orderId, user, authLoading]);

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

  return (
    <div className="max-w-3xl mx-auto px-md md:px-2xl py-2xl">
      <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl text-center flex flex-col items-center gap-md">
        <CheckCircle2 className="w-12 h-12 text-success" strokeWidth={1.5} />
        <span className="font-label text-label-md uppercase tracking-widest text-primary">
          Order Confirmed
        </span>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Your SHRIVI Order Is Confirmed
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-lg">
          Thank you for choosing SHRIVI, {order.customer.name}. Your order has been recorded and will be packaged
          in our signature gift box with an official BIS Hallmark certificate.
        </p>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-md text-left border-y border-outline py-lg my-sm">
          <div>
            <h2 className="font-label text-label-md uppercase text-primary mb-xs">
              Delivery &amp; Payment
            </h2>
            <p className="font-body text-body-sm text-on-surface">
              {order.shippingAddress.name} · {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.pincode}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              {order.shippingAddress.street}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              Payment: {order.paymentMethod} ({order.paymentStatus.toUpperCase()})
            </p>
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
