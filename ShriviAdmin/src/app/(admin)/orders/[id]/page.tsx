"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MOCK_ORDERS, OrderItem } from "@/data/mockAdminData";

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params?.id as string;
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [status, setStatus] = useState<string>("Processing");

  useEffect(() => {
    const found = MOCK_ORDERS.find((o) => o.id === orderId) || MOCK_ORDERS[0];
    if (found) {
      setOrder(found);
      setStatus(found.fulfillmentStatus);
    }
  }, [orderId]);

  if (!order) {
    return <div className="p-8 text-on-surface">Loading order details...</div>;
  }

  const subtotal = Math.round(order.value / 1.03);
  const gst = order.value - subtotal;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-container-high/60 pb-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-tabular-data text-outline">
            <Link href="/orders" className="hover:text-primary transition-colors">
              Orders
            </Link>
            <span>/</span>
            <span className="text-primary font-bold">{order.orderNumber}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="font-headline-xl text-headline-xl text-on-surface">
              Order {order.orderNumber}
            </h1>
            <span
              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                status === "Delivered"
                  ? "bg-emerald-950 text-emerald-300"
                  : status === "Dispatched"
                  ? "bg-sky-950 text-sky-300"
                  : "bg-secondary-container/60 text-secondary"
              }`}
            >
              {status}
            </span>
          </div>
          <p className="font-body-md text-sm text-on-surface-variant">
            Placed on {order.date} via {order.paymentMethod}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-medium transition-all"
          >
            Back to Orders
          </Link>
          <button
            onClick={() => alert(`Packing slip for ${order.orderNumber} sent to printer.`)}
            className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-medium transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            <span>Haute Packing Slip</span>
          </button>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Items & Fulfillment */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Piece Manifest Card */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">diamond</span>
              <span>Acquired Pieces</span>
            </h2>

            <div className="p-4 rounded-lg bg-surface-container flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-lg bg-surface-container-high flex items-center justify-center text-primary text-2xl border border-primary/20 shrink-0">
                  💎
                </div>
                <div className="flex flex-col">
                  <span className="font-title-md text-sm text-on-surface font-semibold">
                    {order.pieceDetails}
                  </span>
                  <span className="text-xs text-outline font-tabular-data">
                    SKU: SHR-925-VERIFIED • Pure 925 Hallmark
                  </span>
                  <span className="text-[11px] text-emerald-400 font-tabular-data mt-0.5">
                    ✓ Velvet Keepsake Box & Authenticity Certificate Included
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-bold text-on-surface font-tabular-data">
                  ₹{order.value.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-outline">Qty: {order.quantity}</div>
              </div>
            </div>

            {/* Financial Ledger Summary */}
            <div className="border-t border-surface-container-high/60 pt-4 flex flex-col gap-2 text-xs">
              <div className="flex justify-between text-outline">
                <span>Subtotal (Precious Metals)</span>
                <span className="font-tabular-data text-on-surface">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-outline">
                <span>Precious Metals GST (3%)</span>
                <span className="font-tabular-data text-on-surface">₹{gst.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-outline">
                <span>White Glove Secured Air Transit</span>
                <span className="font-tabular-data text-emerald-400">Complimentary</span>
              </div>
              <div className="border-t border-surface-container-high/40 pt-2 flex justify-between text-sm font-bold text-on-surface">
                <span>Total Settled</span>
                <span className="font-tabular-data text-primary text-base">₹{order.value.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Fulfillment Status & Tracking */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">local_shipping</span>
              <span>Dispatch & Armoured Transit</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-surface-container flex flex-col gap-1">
                <span className="text-outline uppercase font-semibold">Courier Partner</span>
                <span className="text-on-surface font-semibold text-sm">{order.courier || "Blue Dart Luxury Air"}</span>
              </div>
              <div className="p-3 rounded-lg bg-surface-container flex flex-col gap-1">
                <span className="text-outline uppercase font-semibold">AWB Tracking Code</span>
                <span className="text-primary font-tabular-data font-bold text-sm">
                  {order.trackingAwb || "BD-LUX-849201"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <label className="text-xs uppercase font-semibold text-outline">Update Status:</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  alert(`Order status updated to ${e.target.value}`);
                }}
                className="bg-surface-container text-on-surface text-xs font-semibold p-2 rounded border border-surface-container-high outline-none"
              >
                <option value="Processing">Processing</option>
                <option value="Quality Check">Quality Check & Hallmarking</option>
                <option value="Dispatched">Dispatched via Air Courier</option>
                <option value="Delivered">Delivered</option>
                <option value="Vault Hold">Vault Hold</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Patron Information */}
        <div className="flex flex-col gap-6">
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">person</span>
              <span>Patron Information</span>
            </h2>

            <div className="flex items-center gap-3 pb-3 border-b border-surface-container-high/60">
              <div className="w-10 h-10 rounded-full bg-surface-container-high border border-primary/30 flex items-center justify-center text-primary font-bold">
                {order.patronName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-sm text-on-surface">{order.patronName}</span>
                <span className="text-[11px] text-primary font-tabular-data">{order.tier}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="text-outline uppercase font-semibold text-[10px]">Email</span>
                <span className="text-on-surface font-medium">{order.patronEmail}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-outline uppercase font-semibold text-[10px]">Contact</span>
                <span className="text-on-surface font-tabular-data">{order.patronPhone}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-outline uppercase font-semibold text-[10px]">Destination Address</span>
                <span className="text-on-surface">{order.city}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
