import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { DEMO_ORDERS } from "@/data/account";

export async function generateStaticParams() {
  return DEMO_ORDERS.map((o) => ({ id: o.id }));
}

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = DEMO_ORDERS.find((o) => o.id === id);
  if (!order) notFound();

  return (
    <AccountShell
      title={`Order #${order.id}`}
      subtitle={`Placed on ${order.date} · ${order.status}`}
    >
      <div className="flex flex-col gap-lg">
        {/* Order Timeline */}
        <section className="bg-surface-container border border-outline rounded-sm p-lg">
          <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
            Order Timeline
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-md">
            {order.timeline.map((step) => (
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
        </section>

        {/* Purchased Items */}
        <section className="bg-surface-container border border-outline rounded-sm p-lg">
          <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
            Purchased Items ({order.items.length})
          </h2>
          <div className="flex flex-col gap-md">
            {order.items.map((item) => (
              <div
                key={item.productSlug}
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
                      href={`/products/${item.productSlug}`}
                      className="font-title text-title-md text-on-surface hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {item.variant} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-body text-body-md text-on-surface tabular-nums">
                  {item.priceDisplay}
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
              {order.shippingAddress.recipient}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-xs">
              {order.shippingAddress.line1}, {order.shippingAddress.line2}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.postalCode}
            </p>
            <p className="font-body text-body-sm text-primary mt-md">
              Payment: {order.paymentMethod}
            </p>
          </section>

          <section className="bg-surface-container border border-outline rounded-sm p-lg">
            <h2 className="font-headline text-headline-sm text-on-surface pb-md mb-md border-b border-outline">
              Order Summary
            </h2>
            <div className="flex flex-col gap-sm font-body text-body-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Items Subtotal</span>
                <span className="tabular-nums">{order.totalDisplay}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Hallmark Certificate</span>
                <span className="text-success">Included</span>
              </div>
              <div className="flex justify-between pt-sm border-t border-outline font-title text-title-md">
                <span>Estimated Total</span>
                <span className="tabular-nums text-primary">{order.totalDisplay}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AccountShell>
  );
}
