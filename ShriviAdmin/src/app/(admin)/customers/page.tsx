"use client";

import React, { useState } from "react";
import { MOCK_PATRONS, PatronItem } from "@/data/mockAdminData";

export default function CustomersPage() {
  const [patrons, setPatrons] = useState<PatronItem[]>(MOCK_PATRONS);
  const [search, setSearch] = useState("");
  const [selectedTier, setSelectedTier] = useState("All");

  const filtered = patrons.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase()) ||
      p.city.toLowerCase().includes(search.toLowerCase());
    const matchesTier = selectedTier === "All" || p.tier === selectedTier;
    return matchesSearch && matchesTier;
  });

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Patron Guild & Customer Directory • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">VIP Concierge</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Patron Guild & Customer Directory
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Cultivate relationships with patrons, monitor customer lifetime value, and manage exclusive bespoke invitations.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Patron directory exported.")}
          className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">download</span>
          <span>Export Patrons List</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Total Patrons</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">1,420</div>
          <span className="text-[11px] text-primary mt-1">+48 this month</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Royal Guild VIP</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">142 Patrons</div>
          <span className="text-[11px] text-primary-fixed-dim mt-1">Top tier clientele</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Average Patron LTV</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">₹38,400</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Repeat acquisitions</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Retention Rate</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">94.2%</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Exceptional fidelity</span>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Filters */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patron name, email, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high">
            {["All", "Royal Guild VIP", "Patron Tier I", "Silver Connoisseur"].map((tier) => (
              <button
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={`px-3 py-1 text-xs rounded-md font-medium transition-all ${
                  selectedTier === tier
                    ? "bg-primary text-on-primary font-bold shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Patron</th>
                <th className="py-space-sm px-space-md">Guild Tier</th>
                <th className="py-space-sm px-space-md">Contact</th>
                <th className="py-space-sm px-space-md">Location</th>
                <th className="py-space-sm px-space-md text-center">Orders</th>
                <th className="py-space-sm px-space-md text-right">Lifetime Value</th>
                <th className="py-space-sm px-space-md">Last Purchase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filtered.map((patron) => (
                <tr key={patron.id} className="hover:bg-surface-container-high/40 transition-colors">
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-surface-container-high border border-primary/30 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                        {patron.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title-md text-body-md text-on-surface font-semibold truncate">
                          {patron.name}
                        </span>
                        <span className="text-xs text-outline truncate">{patron.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        patron.tier === "Royal Guild VIP"
                          ? "bg-primary/20 text-primary border border-primary/30"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {patron.tier}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-on-surface-variant">
                    {patron.phone}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline">{patron.city}</td>
                  <td className="py-space-md px-space-md text-center font-tabular-data font-bold text-sm text-on-surface">
                    {patron.ordersCount}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-sm font-bold text-primary">
                    ₹{patron.totalSpent.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {patron.lastPurchaseDate}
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
