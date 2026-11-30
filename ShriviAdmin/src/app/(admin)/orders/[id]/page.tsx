"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { MOCK_ORDERS, OrderItem } from "@/data/mockAdminData";

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params?.id as string;
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [status, setStatus] = useState<string>("Processing");

  useEffect(() => {
    const found = MOCK_ORDERS.find((o) => o.id === orderId || o.orderNumber === orderId) || MOCK_ORDERS[0];
    if (found) {
      setOrder(found);
      setStatus(found.orderStatus || found.fulfillmentStatus || "Processing");
    }
  }, [orderId]);

  if (!order) {
    return <div className="p-8 text-on-surface">Loading order details...</div>;
  }

  const subtotal = Math.round(order.totalAmount / 1.03);
  const gst = order.totalAmount - subtotal;

  const handleUpdateStatus = (newStatus: string) => {
    setStatus(newStatus);
    alert(`Order #${order.orderNumber} status updated to: ${newStatus}`);
  };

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
            <span className="text-primary font-bold">{order.orderNumber}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold">
              Order #{order.orderNumber}
            </h1>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                status === "Delivered"
                  ? "bg-emerald-950/80 text-emerald-300"
                  : status === "Shipped"
                  ? "bg-sky-950/80 text-sky-300"
                  : status === "Confirmed"
                  ? "bg-primary/20 text-primary"
                  : "bg-amber-950/80 text-amber-300"
              }`}
            >
              {status}
            </span>
          </div>
          <p className="font-body-md text-sm text-on-surface-variant">
            Placed on {order.date} via {order.paymentMethod} • Payment: <span className="text-emerald-400 font-semibold">{order.paymentStatus}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold transition-all"
          >
            Back to Orders
          </Link>
          <button
            onClick={() => alert(`Packing slip for ${order.orderNumber} sent to printer.`)}
            className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-bold transition-all flex items-center gap-1.5 border border-primary/20"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            <span>Print Packing Slip</span>
          </button>
        </div>
      </div>

      {/* 2-Column Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Purchased Products & Shipment Tracking */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Purchased Products Card */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">diamond</span>
              <span>Purchased Items</span>
            </h2>

            <div className="p-4 rounded-xl bg-surface-container flex items-center justify-between gap-4 border border-surface-container-high">
              <div className="flex items-center gap-4">
                <div className="relative w-14 h-14 rounded-lg bg-surface-container-high overflow-hidden shrink-0 border border-primary/20">
                  <Image
                    src={order.productImage}
                    alt={order.productTitle}
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-title-md text-sm text-on-surface font-bold">
                    {order.productTitle}
                  </span>
                  <span className="text-xs text-outline font-tabular-data">
                    SKU: SHR-925-SLV • 925 Hallmarked Silver
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium mt-0.5">
                    Includes Signature Keepsake Box & Authenticity Card
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-base font-bold text-on-surface font-tabular-data">
                  ₹{order.totalAmount.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-outline">Qty: {order.quantity}</div>
              </div>
            </div>

            {/* Financial Ledger Breakdown */}
            <div className="border-t border-surface-container-high/60 pt-4 flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-outline">
                <span>Subtotal</span>
                <span className="font-tabular-data text-on-surface">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-outline">
                <span>GST (3% Precious Metals)</span>
                <span className="font-tabular-data text-on-surface">₹{gst.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-outline">
                <span>Express Shipping</span>
                <span className="font-tabular-data text-emerald-400 font-semibold">Free</span>
              </div>
              <div className="border-t border-surface-container-high/40 pt-2 flex justify-between text-sm font-bold text-on-surface">
                <span>Total Amount Paid</span>
                <span className="font-tabular-data text-primary text-base">₹{order.totalAmount.toLocaleString("en-IN")}</span>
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
                <span className="text-on-surface font-bold text-sm">{order.courierName || "Blue Dart"}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-surface-container flex flex-col gap-1 border border-surface-container-high">
                <span className="text-outline uppercase font-semibold">Tracking Code (AWB)</span>
                <span className="text-primary font-tabular-data font-bold text-sm">
                  {order.trackingId || "BLUEDART-88219042"}
                </span>
              </div>
            </div>

            {/* Standard Order Timeline */}
            <div className="pt-2">
              <h3 className="text-xs uppercase font-semibold text-outline mb-3">Order Status Progression</h3>
              <div className="flex items-center justify-between text-xs font-tabular-data">
                {["Confirmed", "Processing", "Shipped", "Delivered"].map((st, idx) => (
                  <div key={st} className="flex flex-col items-center gap-1.5 flex-1 text-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        status === st || (idx < 2 && status === "Shipped") || (idx < 3 && status === "Delivered")
                          ? "bg-primary text-on-primary ring-2 ring-primary/40"
                          : "bg-surface-container text-outline"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span className="text-[11px] font-semibold text-on-surface">{st}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Customer Info & Status Action */}
        <div className="flex flex-col gap-6">
          {/* Customer Information Card */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">person</span>
              <span>Customer Details</span>
            </h3>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Name</span>
                <span className="text-sm font-bold text-on-surface">{order.customerName}</span>
                <span className="text-[11px] text-primary font-semibold">{order.customerCategory}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Email</span>
                <span className="text-on-surface font-medium">{order.customerEmail}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-outline uppercase font-semibold">Phone</span>
                <span className="text-on-surface font-medium font-tabular-data">{order.customerPhone}</span>
              </div>
              <div className="flex flex-col pt-2 border-t border-surface-container-high">
                <span className="text-outline uppercase font-semibold">Shipping Address</span>
                <span className="text-on-surface font-medium leading-relaxed mt-0.5">
                  {order.shippingAddress}
                </span>
              </div>
            </div>
          </div>

          {/* Update Order Status Control */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Update Status</h3>
            <select
              value={status}
              onChange={(e) => handleUpdateStatus(e.target.value)}
              className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <p className="text-[11px] text-outline">
              Updating the order status will log this state in the demo order ledger.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
