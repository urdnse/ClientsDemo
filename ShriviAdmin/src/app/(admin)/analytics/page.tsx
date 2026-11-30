"use client";

import React from "react";
import Link from "next/link";

export default function AnalyticsPage() {
  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Traffic & Conversions
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Analytics</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Analytics
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Insights into store visitors, conversion rates, category popularity, and sales growth.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Analytics report exported as PDF.")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">analytics</span>
          <span>Download Analytics Report</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Store Visitors</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">42,850</div>
          <span className="text-xs text-emerald-400 mt-1">+18.4% this month</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Conversion Rate</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">4.34%</div>
          <span className="text-xs text-outline mt-1">Industry avg: 2.1%</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Customer Retention</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">36.8%</div>
          <span className="text-xs text-outline mt-1">Repeat shoppers</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Return Rate (RTO)</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">0.6%</div>
          <span className="text-xs text-emerald-400/80 mt-1">High quality satisfaction</span>
        </div>
      </div>

      {/* Conversion Funnel & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funnel */}
        <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
          <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Shopping Funnel</h2>
          <div className="flex flex-col gap-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-outline">Product Page Views</span>
                <span className="font-tabular-data font-bold text-on-surface">38,400 (89.6%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary rounded-full w-[90%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-outline">Added to Cart</span>
                <span className="font-tabular-data font-bold text-on-surface">4,210 (9.8%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary-fixed-dim rounded-full w-[45%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-outline">Initiated Checkout</span>
                <span className="font-tabular-data font-bold text-on-surface">1,860 (4.3%)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-secondary rounded-full w-[25%]"></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-outline">Completed Orders</span>
                <span className="font-tabular-data font-bold text-emerald-400">186 (100% Paid)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full w-[12%]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Sales by Category */}
        <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
          <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Sales by Category</h2>
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container">
              <span className="font-semibold text-on-surface">Earrings</span>
              <span className="font-tabular-data font-bold text-primary">₹62,400 (25.4%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container">
              <span className="font-semibold text-on-surface">Necklaces & Chains</span>
              <span className="font-tabular-data font-bold text-primary">₹54,200 (22.0%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container">
              <span className="font-semibold text-on-surface">Rings</span>
              <span className="font-tabular-data font-bold text-primary">₹48,600 (19.8%)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container">
              <span className="font-semibold text-on-surface">Jewellery Sets</span>
              <span className="font-tabular-data font-bold text-primary">₹41,800 (17.0%)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
