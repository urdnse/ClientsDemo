"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MOCK_ORDERS, MOCK_PRODUCTS } from "@/data/mockAdminData";

export default function DashboardOverviewPage() {
  const [selectedRange, setSelectedRange] = useState("Last 30 Days");
  const [showExportModal, setShowExportModal] = useState(false);

  // Top selling products
  const topProducts = [...MOCK_PRODUCTS].sort((a, b) => b.salesCount - a.salesCount).slice(0, 4);

  // Low stock products
  const lowStockProducts = MOCK_PRODUCTS.filter((p) => p.stock <= 10).slice(0, 4);

  return (
    <div className="relative w-full overflow-hidden px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-xl">
      {/* Background Ambience */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 bg-secondary-container/20 rounded-full blur-[128px]"></div>
      <div className="pointer-events-none absolute top-1/3 -right-20 w-[30rem] h-[30rem] bg-primary/10 rounded-full blur-[140px]"></div>

      {/* Header Section */}
      <header className="relative flex flex-col md:flex-row md:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] tracking-wider uppercase border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Store Dashboard
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-on-surface-variant text-xs">SHRIVI Jewellery</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Good Morning, Admin
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Here&apos;s what&apos;s happening with your SHRIVI store today.
          </p>
        </div>

        {/* Action Suite */}
        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          {/* Date Selector */}
          <div className="relative inline-flex items-center gap-space-xs px-3 py-2 rounded-lg bg-surface-container-high text-on-surface shadow-sm border border-surface-container-highest">
            <span className="material-symbols-outlined text-[18px] text-primary">
              calendar_month
            </span>
            <select
              value={selectedRange}
              onChange={(e) => setSelectedRange(e.target.value)}
              className="bg-transparent text-on-surface font-semibold text-xs outline-none cursor-pointer"
            >
              <option value="Today" className="bg-surface-container text-on-surface">Today</option>
              <option value="Last 7 Days" className="bg-surface-container text-on-surface">Last 7 Days</option>
              <option value="Last 30 Days" className="bg-surface-container text-on-surface">Last 30 Days</option>
              <option value="This Quarter" className="bg-surface-container text-on-surface">This Quarter</option>
            </select>
          </div>

          {/* Export Report Action */}
          <button
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-tertiary-fixed text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-[16px] text-outline">download</span>
            <span>Export Report</span>
          </button>

          {/* Add Product Primary Action */}
          <Link
            href="/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary-container/90 text-primary-fixed text-xs font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">add_circle</span>
            <span>Add Product</span>
          </Link>
        </div>
      </header>

      {/* 4 PRIMARY METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter">
        {/* Card 1: Total Revenue */}
        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Revenue
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                ₹2,45,800
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 font-tabular-data text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +12.8%
            </span>
            <span className="text-xs text-outline">vs last month</span>
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Orders
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                186
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 font-tabular-data text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +8.4%
            </span>
            <span className="text-xs text-outline">18 pending dispatch</span>
          </div>
        </div>

        {/* Card 3: Total Products */}
        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Products
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                48
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-fixed shadow-inner">
              <span className="material-symbols-outlined text-[22px]">diamond</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="text-xs text-primary font-semibold">
              44 Active
            </span>
            <span className="text-xs text-outline">4 Low / Out of stock</span>
          </div>
        </div>

        {/* Card 4: Total Customers */}
        <div className="relative rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg flex flex-col justify-between overflow-hidden border border-surface-container-high/60">
          <div className="flex items-start justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider font-semibold">
                Total Customers
              </span>
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
                1,420
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary shadow-inner">
              <span className="material-symbols-outlined text-[22px]">group</span>
            </div>
          </div>
          <div className="mt-space-md pt-space-xs flex items-center justify-between border-t border-surface-container-high/40">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 font-tabular-data text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +15.2%
            </span>
            <span className="text-xs text-outline">New registrations</span>
          </div>
        </div>
      </div>

      {/* REVENUE CHART & TOP SELLING PRODUCTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-surface-container-high/60">
            <div>
              <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Revenue Overview</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Daily sales trends for the current period
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-primary font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                Silver Jewellery
              </span>
            </div>
          </div>

          {/* SVG Smooth Area Chart */}
          <div className="py-4">
            <div className="relative w-full h-52">
              <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e4c284" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#e4c284" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Horizontal Grid lines */}
                <line x1="0" y1="40" x2="600" y2="40" stroke="#2d2926" strokeDasharray="3 3" />
                <line x1="0" y1="90" x2="600" y2="90" stroke="#2d2926" strokeDasharray="3 3" />
                <line x1="0" y1="140" x2="600" y2="140" stroke="#2d2926" strokeDasharray="3 3" />
                
                {/* Fill Area */}
                <path
                  d="M0,170 Q75,130 150,140 T300,80 T450,110 T600,30 L600,200 L0,200 Z"
                  fill="url(#revenueGradient)"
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

        {/* Top Selling Products */}
        <div className="rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
              <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Top Selling Products</h2>
              <Link href="/products" className="text-xs text-primary hover:underline font-semibold">
                View All
              </Link>
            </div>

            <div className="py-3 flex flex-col gap-3">
              {topProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 p-2 rounded-lg bg-surface-container/60 hover:bg-surface-container transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-surface-container-high border border-surface-container-highest shrink-0">
                      <Image
                        src={product.image}
                        alt={product.title}
                        fill
                        className="object-cover"
                        sizes="44px"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-on-surface truncate">
                        {product.title}
                      </span>
                      <span className="text-[11px] text-outline font-tabular-data">
                        {product.category} • ₹{product.sellingPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-tabular-data font-semibold text-primary shrink-0">
                    {product.salesCount} sold
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/products"
            className="w-full py-2 px-3 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-center text-xs font-semibold border border-primary/20 transition-all flex items-center justify-center gap-1 mt-2"
          >
            <span>Manage Product Catalog</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </Link>
        </div>
      </div>

      {/* LOW STOCK ALERTS SECTION */}
      <div className="rounded-xl p-space-md sm:p-space-lg bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60">
        <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Low Stock Alerts</h2>
            <span className="text-xs text-outline hidden sm:inline">• Products requiring reorder</span>
          </div>
          <Link href="/inventory" className="text-xs text-primary hover:underline font-semibold">
            View Inventory ({lowStockProducts.length})
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
          {lowStockProducts.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-xl bg-surface-container/60 border border-surface-container-high/80 flex items-center gap-3 hover:border-amber-400/40 transition-colors"
            >
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-surface-container-high shrink-0">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-on-surface truncate">{item.title}</span>
                <span className="text-[11px] text-outline">{item.sku}</span>
                <span className="text-xs font-bold text-amber-400 font-tabular-data mt-0.5">
                  {item.stock} units remaining
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RECENT ORDERS TABLE */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="p-space-md sm:p-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-container-high/60">
          <div>
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold">Recent Orders</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Latest customer purchases and current dispatch status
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

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Product</th>
                <th className="py-space-sm px-space-md text-right">Amount (₹)</th>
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
                      <span className="font-title-md text-body-md text-on-surface truncate font-semibold">
                        {order.customerName}
                      </span>
                      <span className="font-body-sm text-[11px] text-outline truncate">
                        {order.city}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-2.5">
                      <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-surface-container shrink-0 border border-surface-container-high">
                        <Image
                          src={order.productImage}
                          alt={order.productTitle}
                          fill
                          className="object-cover"
                          sizes="32px"
                        />
                      </div>
                      <span className="truncate max-w-[220px] text-on-surface text-body-sm font-medium">
                        {order.productTitle}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-on-surface font-bold">
                    ₹{order.totalAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-high text-primary font-tabular-data text-[11px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                      {order.paymentMethod}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded font-label-md text-label-md font-semibold ${
                        order.orderStatus === "Delivered"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : order.orderStatus === "Shipped"
                          ? "bg-sky-950/80 text-sky-300"
                          : order.orderStatus === "Confirmed"
                          ? "bg-primary/20 text-primary"
                          : "bg-secondary-container/60 text-secondary"
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <Link
                      href={`/orders/${order.id}`}
                      className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors inline-block"
                      title="View Order Details"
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
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Export Sales Report</h3>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-on-surface-variant">
              Download audited revenue, GST reports, and order records for the selected period.
            </p>
            <div className="flex flex-col gap-2">
              <label className="text-xs text-outline uppercase font-semibold">Format</label>
              <select className="bg-surface-container-low text-on-surface text-sm p-2 rounded border border-surface-container-high">
                <option>CSV (Orders & Revenue Ledger)</option>
                <option>PDF (Monthly Sales Statement)</option>
                <option>JSON (Store Export)</option>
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
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-bold"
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
