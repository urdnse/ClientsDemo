"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MOCK_ORDERS, MOCK_PRODUCTS } from "@/data/mockAdminData";

export default function DashboardOverviewPage() {
  const [selectedRange, setSelectedRange] = useState("Last 30 Days");
  const [showExportModal, setShowExportModal] = useState(false);

  return (
    <div className="relative w-full overflow-hidden px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-xl">
      {/* Cinematic Atmosphere Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 bg-secondary-container/30 rounded-full blur-[128px]"></div>
      <div className="pointer-events-none absolute top-1/3 -right-20 w-[30rem] h-[30rem] bg-primary/10 rounded-full blur-[140px]"></div>

      {/* Editorial Header Section */}
      <header className="relative flex flex-col md:flex-row md:items-end justify-between gap-space-lg">
        <div className="flex flex-col gap-space-xs max-w-xl">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] tracking-wider uppercase border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
              Haute Joaillerie 925 Salon
            </span>
            <span className="text-outline font-tabular-data text-body-sm">|</span>
            <span className="text-on-surface-variant font-tabular-data text-body-sm">
              Live Valuation Node
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Good Morning, Admin
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Here&apos;s what&apos;s happening with your SHRIVI store today across fine silver operations.
          </p>
        </div>

        {/* Action Suite */}
        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          {/* Date Preset Pill */}
          <div className="relative inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-high hover:bg-surface-bright text-on-surface cursor-pointer shadow-sm transition-all group border border-surface-container-highest">
            <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform">
              calendar_month
            </span>
            <select
              value={selectedRange}
              onChange={(e) => setSelectedRange(e.target.value)}
              className="bg-transparent text-on-surface font-label-lg text-label-lg outline-none cursor-pointer"
            >
              <option value="Today" className="bg-surface-container text-on-surface">Today</option>
              <option value="Last 7 Days" className="bg-surface-container text-on-surface">Last 7 Days</option>
              <option value="Last 30 Days" className="bg-surface-container text-on-surface">Last 30 Days</option>
              <option value="This Quarter" className="bg-surface-container text-on-surface">This Quarter</option>
            </select>
          </div>

          {/* Export Report Secondary Action */}
          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container text-tertiary-fixed font-label-lg text-label-lg transition-all shadow-sm border border-surface-container-high"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] text-outline">download</span>
            <span>Export Report</span>
          </button>

          {/* Quick Add Product Primary Luxury Action */}
          <Link
            href="/products/new"
            className="inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-secondary-container hover:bg-secondary-container/90 text-primary-fixed font-label-lg text-label-lg shadow-xl shadow-secondary-container/30 transition-all active:scale-[0.98] border border-primary/20"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">add_circle</span>
            <span className="font-title-md text-title-md">Quick Add Product</span>
          </Link>
        </div>
      </header>

      {/* 4 High-Density Key Performance Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter">
        {/* Card 1: Gross Revenue */}
        <div className="relative rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden group hover:translate-y-[-2px] transition-all duration-300 border border-surface-container-high/60">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">
                Gross Revenue
              </span>
              <div className="flex items-baseline gap-space-xs">
                <span className="font-headline-lg text-headline-lg text-on-surface">₹2,45,800</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">diamond</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[12px]">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +12.8%
            </span>
            <span className="font-body-sm text-body-sm text-outline">vs past cycle</span>
            {/* Luminous SVG Micro Sparkline */}
            <svg className="w-20 h-7 text-primary shrink-0 opacity-80" fill="none" viewBox="0 0 100 35">
              <path
                d="M2 28 Q 20 18, 38 24 T 70 8 T 98 4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2.5"
              ></path>
              <circle cx="98" cy="4" fill="currentColor" r="3"></circle>
            </svg>
          </div>
        </div>

        {/* Card 2: Orders Curation */}
        <div className="relative rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden group hover:translate-y-[-2px] transition-all duration-300 border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">
                Orders Curation
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface">186</span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[12px]">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +8.4%
            </span>
            <span className="font-body-sm text-body-sm text-outline">18 pending dispatch</span>
          </div>
        </div>

        {/* Card 3: Average Order Value */}
        <div className="relative rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden group hover:translate-y-[-2px] transition-all duration-300 border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">
                Average Ticket Value
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface">₹12,450</span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-fixed shadow-inner">
              <span className="material-symbols-outlined text-[22px]">loyalty</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[12px]">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +4.2%
            </span>
            <span className="font-body-sm text-body-sm text-outline">Silver sets driving AOV</span>
          </div>
        </div>

        {/* Card 4: Active Patrons */}
        <div className="relative rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden group hover:translate-y-[-2px] transition-all duration-300 border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-widest">
                Active Vault Patrons
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface">1,420</span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">group</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-sm flex items-center justify-between">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[12px]">
              <span className="material-symbols-outlined text-[14px]">verified</span>
              94.2%
            </span>
            <span className="font-body-sm text-body-sm text-outline">Repeat fidelity</span>
          </div>
        </div>
      </div>

      {/* Trajectory Chart & Live Metal Reserve Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* Sales Trajectory Visualizer */}
        <div className="lg:col-span-2 rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-surface-container-high/60">
            <div>
              <h2 className="font-title-lg text-title-lg text-on-surface">Sales & Valuation Trajectory</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Daily order volume across 925 sterling collections
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                925 Silver
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-secondary-container text-rose-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
                Gold Vermeil
              </span>
            </div>
          </div>

          {/* SVG Smooth Area Chart */}
          <div className="py-6">
            <div className="relative w-full h-56">
              <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e4c284" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#e4c284" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Grid lines */}
                <line x1="0" y1="40" x2="600" y2="40" stroke="#2d2926" strokeDasharray="3 3" />
                <line x1="0" y1="90" x2="600" y2="90" stroke="#2d2926" strokeDasharray="3 3" />
                <line x1="0" y1="140" x2="600" y2="140" stroke="#2d2926" strokeDasharray="3 3" />
                
                {/* Area */}
                <path
                  d="M0,170 Q75,130 150,140 T300,80 T450,110 T600,30 L600,200 L0,200 Z"
                  fill="url(#goldGradient)"
                />
                {/* Stroke Line */}
                <path
                  d="M0,170 Q75,130 150,140 T300,80 T450,110 T600,30"
                  fill="none"
                  stroke="#e4c284"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Key Points */}
                <circle cx="150" cy="140" r="4" fill="#161310" stroke="#e4c284" strokeWidth="2" />
                <circle cx="300" cy="80" r="4" fill="#161310" stroke="#e4c284" strokeWidth="2" />
                <circle cx="450" cy="110" r="4" fill="#161310" stroke="#e4c284" strokeWidth="2" />
                <circle cx="600" cy="30" r="5" fill="#e4c284" />
              </svg>
            </div>
            <div className="flex justify-between text-[11px] font-tabular-data text-outline pt-2">
              <span>Nov 1</span>
              <span>Nov 7</span>
              <span>Nov 14</span>
              <span>Nov 21</span>
              <span>Today (Nov 30)</span>
            </div>
          </div>
        </div>

        {/* Live Metal & Bullion Reserve Widget */}
        <div className="rounded-xl p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
              <h2 className="font-title-lg text-title-lg text-on-surface">Silver Bullion Node</h2>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>

            <div className="py-4 flex flex-col gap-4">
              <div className="p-3 rounded-lg bg-surface-container">
                <div className="flex justify-between items-center text-xs text-outline">
                  <span>Pure 999.0 Silver Spot</span>
                  <span className="text-emerald-400 font-tabular-data">+1.4% today</span>
                </div>
                <div className="text-xl font-bold font-tabular-data text-primary mt-1">
                  ₹94.80 <span className="text-xs text-on-surface-variant font-normal">/ gram</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-container">
                <div className="flex justify-between items-center text-xs text-outline">
                  <span>Active 925 Hallmark Inventory</span>
                  <span className="text-primary font-tabular-data">248 Pieces</span>
                </div>
                <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">
                  1,842.50 <span className="text-xs text-on-surface-variant font-normal">grams silver</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-container">
                <div className="flex justify-between items-center text-xs text-outline">
                  <span>BIS License Stamp</span>
                  <span className="text-emerald-400 font-tabular-data">Verified Active</span>
                </div>
                <div className="text-sm font-semibold text-on-surface mt-1">
                  HM/C-72819024 (Riddhi Jewellers)
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/inventory"
            className="w-full py-2.5 px-4 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-center text-xs font-semibold border border-primary/20 transition-all flex items-center justify-center gap-1"
          >
            <span>View Full Metal Weight Ledger</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </Link>
        </div>
      </div>

      {/* Recent Atelier Acquisitions (Orders Table) */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="p-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-container-high/60">
          <div>
            <h2 className="font-title-lg text-title-lg text-on-surface">Recent Atelier Acquisitions</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Live patron orders undergoing luxury dispatch and hallmarking inspection
            </p>
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
          >
            <span>View All Orders ({MOCK_ORDERS.length})</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Patron</th>
                <th className="py-space-sm px-space-md">Piece Details</th>
                <th className="py-space-sm px-space-md text-right">Value (₹)</th>
                <th className="py-space-sm px-space-md">Payment</th>
                <th className="py-space-sm px-space-md">Status</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {MOCK_ORDERS.slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-surface-container-high/40 transition-colors group">
                  <td className="py-space-md px-space-md font-tabular-data text-body-sm text-primary font-semibold">
                    {order.orderNumber}
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title-md text-body-md text-on-surface truncate font-medium">
                        {order.patronName}
                      </span>
                      <span className="font-body-sm text-[11px] text-outline truncate">
                        {order.city} • {order.tier}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded bg-surface-container flex items-center justify-center text-primary-container shrink-0">
                        <span className="material-symbols-outlined text-[16px]">diamond</span>
                      </div>
                      <span className="truncate max-w-[200px] text-on-surface-variant font-body-sm">
                        {order.pieceDetails}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-on-surface font-semibold">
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
                      className={`px-2 py-0.5 rounded font-label-md text-label-md ${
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
                      title="Inspect Order Details"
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

      {/* Export Report Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface">Export Atelier Report</h3>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Download audited revenue, tax invoices (GST 3%), and shipping manifests for the selected period.
            </p>
            <div className="flex flex-col gap-2">
              <label className="text-xs text-outline uppercase font-semibold">Format</label>
              <select className="bg-surface-container-low text-on-surface text-sm p-2 rounded border border-surface-container-high">
                <option>CSV (Financial & Order Ledger)</option>
                <option>PDF (Audited Atelier Statement)</option>
                <option>JSON (REST API Dump)</option>
              </select>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert("Demo Mode: Report generated and saved to virtual downloads.");
                  setShowExportModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-semibold"
              >
                Download Statement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
