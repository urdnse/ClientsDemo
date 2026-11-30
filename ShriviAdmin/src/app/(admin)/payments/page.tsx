"use client";

import React, { useState } from "react";
import { MOCK_PAYMENTS, PaymentItem } from "@/data/mockAdminData";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>(MOCK_PAYMENTS);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const filtered = payments.filter((p) => {
    const matchesSearch =
      p.transactionId.toLowerCase().includes(search.toLowerCase()) ||
      p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.customerName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = selectedStatus === "All" || p.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Transactions & Ledger
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Payment Management</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Payments
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Overview of customer transaction receipts, settlement statuses, and payment methods.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Payment statement exported as CSV.")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
          <span>Download Statement</span>
        </button>
      </div>

      {/* Simple Status Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Total Payments</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">₹2,45,800</div>
          <span className="text-xs text-primary mt-1">186 Transactions</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Successful</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">₹2,43,801</div>
          <span className="text-xs text-outline mt-1">185 Cleared</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-amber-400 font-semibold">Pending</span>
          <div className="text-xl font-bold font-tabular-data text-amber-400 mt-1">₹1,999</div>
          <span className="text-xs text-outline mt-1">1 COD pending</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Refunded</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">₹0.00</div>
          <span className="text-xs text-emerald-400 mt-1">0 Returns</span>
        </div>
      </div>

      {/* Payments Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Search & Filter */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by transaction ID, order ID, or customer..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            {["All", "Successful", "Pending"].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3 py-1 text-xs rounded-md font-semibold transition-all ${
                  selectedStatus === st
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Transaction ID</th>
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Date</th>
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Method</th>
                <th className="py-space-sm px-space-md text-right">Amount</th>
                <th className="py-space-sm px-space-md text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-bold">
                    {item.transactionId}
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-on-surface font-semibold">
                    {item.orderNumber}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {item.date}
                  </td>
                  <td className="py-space-md px-space-md font-medium text-xs text-on-surface">
                    {item.customerName}
                  </td>
                  <td className="py-space-md px-space-md text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface font-semibold">
                      {item.method}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-sm font-bold text-on-surface">
                    ₹{item.amount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        item.status === "Successful"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : item.status === "Pending"
                          ? "bg-amber-950/80 text-amber-300"
                          : "bg-rose-950/80 text-rose-400"
                      }`}
                    >
                      {item.status}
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
