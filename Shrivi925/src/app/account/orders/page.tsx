"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr } from "@/lib/catalog-mapper";
import type { Order } from "@/server/types/api";

export default function MyOrdersPage() {
  const { user, products } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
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

  const getProductHref = (productId: string) => {
    const match = products.find((p) => p.id === productId);
    return `/products/${match?.slug || productId}`;
  };

  return (
    <AccountShell
      title="My Orders"
      subtitle="View and track your SHRIVI jewellery orders."
    >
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
          <Link
            href="/collections"
            className="inline-block bg-primary text-on-primary hover:bg-primary-hover px-xl py-sm rounded-sm font-label text-label-sm uppercase tracking-widest"
          >
            Shop Silver Jewellery
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-md">
          {orders.map((order) => (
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
                    · {order.paymentMethod} · {formatInr(order.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-md">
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

              <div className="flex flex-wrap gap-md">
                {order.items.map((item, index) => (
                  <Link
                    key={`${item.productId}-${index}`}
                    href={getProductHref(item.productId)}
                    className="flex items-center gap-sm hover:opacity-90"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded-sm border border-outline"
                    />
                    <div>
                      <p className="font-title text-body-md text-on-surface">
                        {item.name}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        Qty: {item.quantity} · {formatInr(item.totalPrice)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
