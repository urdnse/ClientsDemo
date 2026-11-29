import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { DEMO_ORDERS } from "@/data/account";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Illustrative order history for SHRIVI design preview.",
};

export default function MyOrdersPage() {
  return (
    <AccountShell
      title="My Orders"
      subtitle="Illustrative order history for design approval."
    >
      <div className="flex flex-col gap-md">
        {DEMO_ORDERS.map((order) => (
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
                  {order.date} · {order.paymentMethod}
                </p>
              </div>
              <div className="flex items-center gap-md">
                <span className="bg-surface-container-low text-primary px-sm py-xs rounded-sm font-label text-label-sm uppercase">
                  {order.status}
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
              {order.items.map((item) => (
                <div key={item.productSlug} className="flex items-center gap-sm">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 object-cover rounded-sm border border-outline"
                  />
                  <div>
                    <p className="font-title text-body-md text-on-surface">
                      {item.name}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Qty: {item.quantity} · {item.priceDisplay}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </AccountShell>
  );
}
