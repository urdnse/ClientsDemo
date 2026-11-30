"use client";

import React from "react";
import Link from "next/link";

export default function AnalyticsPage() {
  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Performance Intelligence • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Atelier Metrics</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Performance Analytics
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Holistic insights into patron acquisition, conversion velocity, bullion margins, and regional luxury market share.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Analytics report generated.")}
          className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">analytics</span>
          <span>Download Analytics Deck</span>
        </button>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Boutique Visitors</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">42,850</div>
          <span className="text-[11px] text-emerald-400 mt-1">+18.4% this month</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Store Conversion Rate</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">4.34%</div>
          <span className="text-[11px] text-primary-fixed-dim mt-1">Industry benchmark: 1.8%</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Customer Repeat Rate</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">36.8%</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Royal Guild VIP driven</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Return Rate (RTO)</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">0.6%</div>
          <span className="text-[11px] text-emerald-400/80 mt-1">Zero defect craftsmanship</span>
        </div>
      </div>

      {/* Conversion Funnel & Category Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Conversion Funnel */}
        <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between gap-4">
          <h2 className="font-title-lg text-title-lg text-on-surface font-semibold">
            Boutique Conversion Velocity Funnel
          </h2>

          <div className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between text-xs text-on-surface mb-1">
                <span>1. Storefront Visitors</span>
                <span className="font-tabular-data font-bold">42,850 (100%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary rounded-full w-full"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-on-surface mb-1">
                <span>2. Product Detail Inspection</span>
                <span className="font-tabular-data font-bold">18,400 (43%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary/80 rounded-full w-[43%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-on-surface mb-1">
                <span>3. Added to Velvet Keepsake Bag</span>
                <span className="font-tabular-data font-bold">3,620 (8.4%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary/60 rounded-full w-[8.4%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-on-surface mb-1">
                <span>4. Secured Checkout Initiated</span>
                <span className="font-tabular-data font-bold">1,860 (4.3%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary/40 rounded-full w-[4.3%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-on-surface mb-1">
                <span className="text-emerald-400 font-semibold">5. Completed Atelier Purchase</span>
                <span className="font-tabular-data font-bold text-emerald-400">186 Acquisitions</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full w-[3.8%]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Contribution */}
        <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between gap-4">
          <h2 className="font-title-lg text-title-lg text-on-surface font-semibold">
            Revenue Share by Collection
          </h2>

          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center text-xs">
              <span className="flex items-center gap-2 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                Necklaces & Pendants
              </span>
              <span className="font-tabular-data font-bold text-primary">₹2,15,400 (38%)</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="flex items-center gap-2 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                Earrings & Chandeliers
              </span>
              <span className="font-tabular-data font-bold text-on-surface">₹1,89,200 (24%)</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="flex items-center gap-2 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                Festive & Wedding Sets
              </span>
              <span className="font-tabular-data font-bold text-on-surface">₹1,84,500 (20%)</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="flex items-center gap-2 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                Solitaire & Band Rings
              </span>
              <span className="font-tabular-data font-bold text-on-surface">₹1,42,500 (12%)</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="flex items-center gap-2 text-on-surface">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                Men in Silver & Bracelets
              </span>
              <span className="font-tabular-data font-bold text-on-surface">₹96,800 (6%)</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-container text-xs text-outline flex items-center justify-between">
            <span>Primary Growth Catalyst</span>
            <span className="text-primary font-semibold">Grand Festive 30% Off Campaign</span>
          </div>
        </div>
      </div>
    </div>
  );
}
