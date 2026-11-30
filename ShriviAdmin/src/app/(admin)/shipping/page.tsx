"use client";

import React, { useState } from "react";
import { MOCK_SHIPPING, ShippingDispatch } from "@/data/mockAdminData";

export default function ShippingPage() {
  const [shipments, setShipments] = useState<ShippingDispatch[]>(MOCK_SHIPPING);

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Logistics & Armoured Dispatch • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">100% Insured</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Shipping & Secured Dispatch
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage white-glove courier partners (Blue Dart Luxury Air, BVC Armoured Logistics, Delhivery), automated tracking, and delivery zones.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Generated combined manifest for courier pickup.")}
          className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">local_shipping</span>
          <span>Schedule Courier Pickup</span>
        </button>
      </div>

      {/* Courier Partners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/40">
            <div className="flex items-center gap-2">
              <span className="text-xl">✈️</span>
              <span className="font-semibold text-sm text-on-surface">Blue Dart Luxury Air</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-bold">
              Active API
            </span>
          </div>
          <div className="py-3 text-xs text-outline flex flex-col gap-1">
            <span>Priority Next-Day Air Metro Deliveries</span>
            <span className="text-on-surface font-tabular-data">Avg. transit time: 18.4 hours</span>
          </div>
          <div className="text-xs text-primary font-tabular-data">14 active parcels today</div>
        </div>

        <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/40">
            <div className="flex items-center gap-2">
              <span className="text-xl">🛡️</span>
              <span className="font-semibold text-sm text-on-surface">BVC Armoured Logistics</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-bold">
              High Value
            </span>
          </div>
          <div className="py-3 text-xs text-outline flex flex-col gap-1">
            <span>Armoured secure van for orders &gt; ₹50,000</span>
            <span className="text-on-surface font-tabular-data">100% full value insurance</span>
          </div>
          <div className="text-xs text-primary font-tabular-data">2 secured vaults dispatched</div>
        </div>

        <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/40">
            <div className="flex items-center gap-2">
              <span className="text-xl">📦</span>
              <span className="font-semibold text-sm text-on-surface">Delhivery Express</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-bold">
              All-India
            </span>
          </div>
          <div className="py-3 text-xs text-outline flex flex-col gap-1">
            <span>Tier 2 and Tier 3 nationwide reach (19,000+ pincodes)</span>
            <span className="text-on-surface font-tabular-data">OTP delivery verification</span>
          </div>
          <div className="text-xs text-primary font-tabular-data">8 parcels in transit</div>
        </div>
      </div>

      {/* Shipments Manifest Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="p-space-md border-b border-surface-container-high/60">
          <h2 className="font-title-lg text-title-lg text-on-surface">Active Insured Dispatches</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">AWB Tracking</th>
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Patron</th>
                <th className="py-space-sm px-space-md">Destination</th>
                <th className="py-space-sm px-space-md">Carrier</th>
                <th className="py-space-sm px-space-md text-right">Insured Value</th>
                <th className="py-space-sm px-space-md">Estimated Delivery</th>
                <th className="py-space-sm px-space-md">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {shipments.map((s) => (
                <tr key={s.id} className="hover:bg-surface-container-high/40 transition-colors">
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-bold">
                    {s.awb}
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-on-surface">
                    {s.orderNumber}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface font-medium">
                    {s.patronName}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline">{s.destination}</td>
                  <td className="py-space-md px-space-md text-xs text-on-surface-variant font-medium">
                    {s.courier}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs font-semibold text-primary">
                    ₹{s.insuranceValue.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-xs font-tabular-data text-outline">
                    {s.estimatedDelivery}
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        s.status === "Delivered"
                          ? "bg-emerald-950 text-emerald-300"
                          : s.status === "Out for Delivery"
                          ? "bg-sky-950 text-sky-300"
                          : "bg-surface-container-high text-outline"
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
