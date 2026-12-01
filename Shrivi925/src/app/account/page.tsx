"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/context/StoreContext";
import { shriviApi } from "@/lib/api-client";
import { formatInr } from "@/lib/catalog-mapper";
import type { Order } from "@/server/types/api";

export default function AccountDashboardPage() {
  const { products, user, wishlist, addresses, addressesLoading } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setOrdersLoading(true);
    shriviApi.orders
      .list()
      .then((res) => {
        if (!active) return;
        if (res.success && Array.isArray(res.data)) {
          setOrders(res.data);
        } else {
          setOrders([]);
        }
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const latestOrder = orders[0];
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id)).slice(0, 2);
  const firstName = user?.name?.split(" ")[0] || "Member";

  return (
    <AccountShell
      title={`Hello, ${firstName}`}
      subtitle="Welcome to your SHRIVI account dashboard."
    >
      <div className="flex flex-col gap-lg">
        {/* Recent Order */}
        <section className="bg-surface-container border border-outline rounded-sm p-lg">
          <div className="flex items-center justify-between pb-md mb-md border-b border-outline">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Recent Order
            </h2>
            <Link
              href="/account/orders"
              className="font-label text-label-sm uppercase text-primary inline-flex items-center gap-xs hover:underline"
            >
              View All Orders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {ordersLoading ? (
            <div className="h-12 bg-surface-container-low rounded animate-pulse" />
          ) : !latestOrder ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <p className="font-body text-body-sm text-on-surface-variant">
                You have not placed an order yet.
              </p>
              <Link
                href="/collections"
                className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider self-start sm:self-auto transition-colors"
              >
                Explore Jewellery
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
              <div>
                <p className="font-title text-title-md text-on-surface tabular-nums">
                  Order #{latestOrder.id}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant capitalize">
                  Placed on{" "}
                  {new Date(latestOrder.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {latestOrder.orderStatus} · {formatInr(latestOrder.totalAmount)}
                </p>
              </div>
              <Link
                href={`/account/orders/${latestOrder.id}`}
                className="border border-primary text-primary hover:bg-primary hover:text-on-primary px-md py-sm rounded-sm font-label text-label-sm uppercase tracking-wider self-start sm:self-auto transition-colors"
              >
                Order Details
              </Link>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {/* Saved Wishlist */}
          <section className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-md mb-md border-b border-outline">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Saved Wishlist
                </h2>
                <Link
                  href="/wishlist"
                  className="font-label text-label-sm uppercase text-primary hover:underline"
                >
                  View All ({wishlist.length})
                </Link>
              </div>
              {wishlistProducts.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant">
                  No saved items yet.
                </p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {wishlistProducts.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.slug}`}
                      className="flex items-center gap-md hover:bg-surface p-xs rounded-sm transition-colors"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 object-cover rounded-sm border border-outline"
                      />
                      <div>
                        <p className="font-title text-body-md text-on-surface">
                          {item.name}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {item.priceDisplay}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Default Address */}
          <section className="bg-surface-container border border-outline rounded-sm p-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-md mb-md border-b border-outline">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Default Address
                </h2>
                <Link
                  href="/account/addresses"
                  className="font-label text-label-sm uppercase text-primary hover:underline"
                >
                  Manage
                </Link>
              </div>
              {addressesLoading ? (
                <div className="h-20 bg-surface-container-low rounded animate-pulse" />
              ) : !defaultAddress ? (
                <div className="flex flex-col gap-sm">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    No saved addresses yet.
                  </p>
                  <Link
                    href="/account/addresses"
                    className="self-start font-label text-label-sm uppercase text-primary hover:underline"
                  >
                    + Add Delivery Address
                  </Link>
                </div>
              ) : (
                <div className="font-body text-body-sm text-on-surface-variant flex flex-col gap-xs">
                  <p className="font-title text-title-md text-on-surface">
                    {defaultAddress.recipient} ({defaultAddress.label})
                  </p>
                  <p>{defaultAddress.street}</p>
                  <p>
                    {defaultAddress.city}, {defaultAddress.state} {defaultAddress.pincode}
                  </p>
                  <p>{defaultAddress.phone}</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
