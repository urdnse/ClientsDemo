"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MOCK_ORDERS, OrderItem } from "@/data/mockAdminData";

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>(MOCK_ORDERS);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.patronName.toLowerCase().includes(search.toLowerCase()) ||
      o.city.toLowerCase().includes(search.toLowerCase()) ||
      o.pieceDetails.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      selectedStatus === "All" || o.fulfillmentStatus === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Order Pipeline • Luxury White Glove Curation
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Insured Transit</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Orders
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Monitor customer purchases, verify BIS hallmarked pieces, generate insured dispatch manifests, and track white-glove deliveries.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Batch packing slips exported as PDF.")}
          className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">print</span>
          <span>Print Manifests</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Total Acquisitions</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">186 Orders</div>
          <span className="text-[11px] text-primary mt-1">₹2,45,800 Gross MTD</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">In Processing / QC</span>
          <div className="text-xl font-bold font-tabular-data text-secondary mt-1">18 Orders</div>
          <span className="text-[11px] text-secondary-fixed-dim mt-1">Vault verification</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Dispatched / Transit</span>
          <div className="text-xl font-bold font-tabular-data text-sky-400 mt-1">12 Orders</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Blue Dart Luxury Air</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Delivered Gracefully</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">156 Orders</div>
          <span className="text-[11px] text-emerald-400/80 mt-1">99.4% On-time delivery</span>
        </div>
      </div>

      {/* Filters & Orders Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Filter Bar */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by #SH-ID, patron name, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high overflow-x-auto">
            {["All", "Processing", "Quality Check", "Dispatched", "Delivered"].map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-all whitespace-nowrap ${
                  selectedStatus === status
                    ? "bg-primary text-on-primary font-bold shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Timestamp</th>
                <th className="py-space-sm px-space-md">Patron</th>
                <th className="py-space-sm px-space-md">Piece Details</th>
                <th className="py-space-sm px-space-md text-right">Value (₹)</th>
                <th className="py-space-sm px-space-md">Payment</th>
                <th className="py-space-sm px-space-md">Fulfillment</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-surface-container-high/40 transition-colors group">
                  <td className="py-space-md px-space-md font-tabular-data text-body-sm text-primary font-semibold">
                    <Link href={`/orders/${order.id}`} className="hover:underline">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {order.date}
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title-md text-body-md text-on-surface truncate font-semibold">
                        {order.patronName}
                      </span>
                      <span className="font-body-sm text-[11px] text-outline truncate">
                        {order.city} • {order.tier}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded bg-surface-container flex items-center justify-center text-primary-container shrink-0 text-xs">
                        💎
                      </div>
                      <span className="truncate max-w-[200px] text-on-surface-variant font-body-sm text-xs">
                        {order.pieceDetails}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-on-surface font-semibold text-sm">
                    ₹{order.value.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                      {order.paymentMethod}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded font-label-md text-xs font-semibold ${
                        order.fulfillmentStatus === "Delivered"
                          ? "bg-emerald-950 text-emerald-300"
                          : order.fulfillmentStatus === "Dispatched"
                          ? "bg-sky-950 text-sky-300"
                          : "bg-secondary-container/60 text-secondary"
                      }`}
                    >
                      {order.fulfillmentStatus}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <Link
                      href={`/orders/${order.id}`}
                      className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors inline-block"
                      title="Inspect Order & Slip"
                    >
                      <span className="material-symbols-outlined text-[18px]">visibility</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
