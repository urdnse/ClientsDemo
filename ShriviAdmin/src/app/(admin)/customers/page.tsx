"use client";

import React, { useState } from "react";
import { MOCK_CUSTOMERS, CustomerItem } from "@/data/mockAdminData";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>(MOCK_CUSTOMERS);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === "All" || c.category === selectedCategory;
    return matchesSearch && matchesCat;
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
              Customer Directory
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">SHRIVI Store</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Customers
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            View customer contact information, purchase history, and lifetime spending.
          </p>
        </div>

        <button
          onClick={() => alert("Demo Mode: Customers CSV exported.")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">download</span>
          <span>Export Customer List</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Total Customers</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">1,420</div>
          <span className="text-xs text-primary mt-1">+48 this month</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Repeat Customers</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">486</div>
          <span className="text-xs text-outline mt-1">34% retention rate</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Average Spend</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">₹12,450</div>
          <span className="text-xs text-outline mt-1">Across all orders</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Active Customers</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">186</div>
          <span className="text-xs text-emerald-400 mt-1">Placed orders MTD</span>
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Search & Category Filter */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name, email, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            {["All", "Repeat Customer", "Regular Customer", "New Customer"].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-xs rounded-md font-semibold transition-all shrink-0 ${
                  selectedCategory === cat
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Contact</th>
                <th className="py-space-sm px-space-md">Category</th>
                <th className="py-space-sm px-space-md text-center">Orders</th>
                <th className="py-space-sm px-space-md text-right">Total Spent</th>
                <th className="py-space-sm px-space-md">Joined Date</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-surface-container-high border border-primary/30 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                        {c.avatar}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title-md text-body-md text-on-surface font-semibold truncate">
                          {c.name}
                        </span>
                        <span className="text-xs text-outline">{c.city}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <div className="flex flex-col text-xs">
                      <span className="text-on-surface font-medium">{c.email}</span>
                      <span className="text-outline font-tabular-data">{c.phone}</span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        c.category === "Repeat Customer"
                          ? "bg-primary/20 text-primary"
                          : c.category === "New Customer"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {c.category}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-xs font-semibold text-on-surface">
                    {c.ordersCount} orders
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-body-sm font-bold text-primary">
                    ₹{c.totalSpent.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {c.joinedDate}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <button
                      onClick={() => alert(`Customer Profile: ${c.name}\nEmail: ${c.email}\nPhone: ${c.phone}\nOrders: ${c.ordersCount}\nSpent: ₹${c.totalSpent}`)}
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-primary font-semibold border border-primary/20 transition-all"
                    >
                      View Details
                    </button>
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
