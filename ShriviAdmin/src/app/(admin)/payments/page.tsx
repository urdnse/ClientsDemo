"use client";

import React, { useState } from "react";
import { MOCK_PAYMENTS, PaymentItem } from "@/data/mockAdminData";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentItem[]>(MOCK_PAYMENTS);

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Treasury Node • Real-Time Gateway & Bank Reconciliation
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">RBI Compliant</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Payments & Financial Settlements
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Monitor payment gateway settlements (Razorpay, UPI AutoPay, NetBanking), platform interchange fees, and automated daily bank payout transfers.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Payout reconciliation statement downloaded.")}
          className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
          <span>Download Payout Statement</span>
        </button>
      </div>

      {/* 4 Treasury Bento Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Total Settled MTD</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">₹2,15,480</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Credited to HDFC Current A/c</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Pending T+1 Clearing</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">₹30,320</div>
          <span className="text-[11px] text-primary-fixed-dim mt-1">Payout scheduled tomorrow 10 AM</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Interchange Fees</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">₹4,910</div>
          <span className="text-[11px] text-outline mt-1">Avg 1.95% payment cost</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Disputes & Chargebacks</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">₹0.00</div>
          <span className="text-[11px] text-emerald-400/80 mt-1">0.0% zero dispute rate</span>
        </div>
      </div>

      {/* Gateway Status Health Bar */}
      <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary font-bold">
            ⚡
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-on-surface">Razorpay Payment Gateway</span>
            <span className="text-[10px] text-emerald-400 font-tabular-data">Operational • 99.98% Success Rate • Webhooks Synced</span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-outline">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>UPI Intent</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Visa / Mastercard</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>NetBanking</span>
          </div>
        </div>
      </div>

      {/* Transactions Ledger Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="p-space-md border-b border-surface-container-high/60">
          <h2 className="font-title-lg text-title-lg text-on-surface">Transactions & Settlements Ledger</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Transaction ID</th>
                <th className="py-space-sm px-space-md">Order ID</th>
                <th className="py-space-sm px-space-md">Timestamp</th>
                <th className="py-space-sm px-space-md">Patron</th>
                <th className="py-space-sm px-space-md">Method</th>
                <th className="py-space-sm px-space-md text-right">Gross (₹)</th>
                <th className="py-space-sm px-space-md text-right">Fee (₹)</th>
                <th className="py-space-sm px-space-md text-right">Net Payout (₹)</th>
                <th className="py-space-sm px-space-md">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-high/40 transition-colors">
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-semibold">
                    {p.transactionId}
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-on-surface">
                    {p.orderNumber}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {p.date}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface font-medium">
                    {p.patronName}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface-variant">
                    {p.method}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-on-surface font-semibold">
                    ₹{p.grossAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-outline">
                    ₹{p.gatewayFee.toFixed(2)}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-sm font-bold text-emerald-400">
                    ₹{p.netSettlement.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        p.settlementStatus === "Settled to Bank"
                          ? "bg-emerald-950 text-emerald-300"
                          : "bg-primary/20 text-primary"
                      }`}
                    >
                      {p.settlementStatus}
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
