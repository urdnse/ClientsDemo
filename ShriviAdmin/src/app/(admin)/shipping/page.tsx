"use client";

import React, { useState } from "react";
import { MOCK_SHIPPING, ShippingItem } from "@/data/mockAdminData";

export default function ShippingPage() {
  const [shipments, setShipments] = useState<ShippingItem[]>(MOCK_SHIPPING);
  const [search, setSearch] = useState("");

  const filtered = shipments.filter(
    (s) =>
      s.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      s.customerName.toLowerCase().includes(search.toLowerCase()) ||
      s.trackingId.toLowerCase().includes(search.toLowerCase()) ||
      s.destination.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Logistics & Courier
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Order Shipping</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Shipping
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Track package dispatches, courier partners, and live shipment tracking codes.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Courier pickup manifest downloaded.")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">local_shipping</span>
          <span>Download Manifest</span>
        </button>
      </div>

      {/* Courier Partners Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-surface-container-high/40">
            <span className="font-bold text-sm text-on-surface">Blue Dart Express</span>
            <span className="px-2 py-0.5 rounded bg-surface-container text-primary text-[10px] font-bold">
              Air Express
            </span>
          </div>
          <div className="py-2 text-xs text-outline flex flex-col gap-0.5">
            <span>Primary courier for metro shipments</span>
            <span className="text-on-surface font-tabular-data">Avg. delivery: 2 business days</span>
          </div>
          <div className="text-xs text-primary font-tabular-data font-semibold">3 active shipments</div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-surface-container-high/40">
            <span className="font-bold text-sm text-on-surface">Delhivery</span>
            <span className="px-2 py-0.5 rounded bg-surface-container text-primary text-[10px] font-bold">
              Surface & Air
            </span>
          </div>
          <div className="py-2 text-xs text-outline flex flex-col gap-0.5">
            <span>Pan-India coverage for tier 2 & 3 cities</span>
            <span className="text-on-surface font-tabular-data">Avg. delivery: 3-4 business days</span>
          </div>
          <div className="text-xs text-primary font-tabular-data font-semibold">2 active shipments</div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-surface-container-high/40">
            <span className="font-bold text-sm text-on-surface">DTDC Courier</span>
            <span className="px-2 py-0.5 rounded bg-surface-container text-primary text-[10px] font-bold">
              Standard
            </span>
          </div>
          <div className="py-2 text-xs text-outline flex flex-col gap-0.5">
            <span>Backup courier for remote pin codes</span>
            <span className="text-on-surface font-tabular-data">Serviceable nationwide</span>
          </div>
          <div className="text-xs text-outline font-tabular-data">0 active shipments</div>
        </div>
      </div>

      {/* Shipments Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Search */}
        <div className="p-space-md border-b border-surface-container-high/60 flex items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order ID, customer, tracking code, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Courier</th>
                <th className="py-space-sm px-space-md">Tracking ID</th>
                <th className="py-space-sm px-space-md">Shipment Date</th>
                <th className="py-space-sm px-space-md">Estimated Delivery</th>
                <th className="py-space-sm px-space-md text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-bold">
                    {s.orderNumber}
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex flex-col">
                      <span className="font-title-md text-xs font-semibold text-on-surface">
                        {s.customerName}
                      </span>
                      <span className="text-[11px] text-outline">{s.destination}</span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-xs font-semibold text-on-surface">
                    {s.courierName}
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs font-bold text-primary">
                    {s.trackingId}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {s.shipmentDate}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface font-tabular-data">
                    {s.estimatedDelivery}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        s.status === "Delivered"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : s.status === "In Transit"
                          ? "bg-sky-950/80 text-sky-300"
                          : "bg-surface-container text-outline"
                      }`}
                    >
                      {s.status}
                    </span>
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
