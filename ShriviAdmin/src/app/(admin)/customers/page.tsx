"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  type AdminCustomer,
  type AdminCustomerSummary,
} from "@/lib/api-client";
import { downloadCsvFile } from "@/lib/csv-export";
import { formatAdminDate, formatInr } from "@/lib/admin-formatters";

type CustomerTier = "Repeat Customer" | "Regular Customer" | "New Customer";
type CustomerTierFilter = "all" | "repeat" | "regular" | "new";

const CUSTOMERS_PAGE_SIZE = 25;

const TIER_FILTERS: Array<{ label: string; value: CustomerTierFilter }> = [
  { label: "All", value: "all" },
  { label: "Repeat Customer", value: "repeat" },
  { label: "Regular Customer", value: "regular" },
  { label: "New Customer", value: "new" },
];

function getCustomerTier(totalOrders: number): CustomerTier {
  if (totalOrders >= 3) return "Repeat Customer";
  if (totalOrders >= 1) return "Regular Customer";
  return "New Customer";
}

function getCustomerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getCustomerCity(c: AdminCustomer): string {
  const defaultAddr = c.addresses.find((a) => a.isDefault) || c.addresses[0];
  return defaultAddr?.city || "—";
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedTier, setSelectedTier] = useState<CustomerTierFilter>("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState<AdminCustomerSummary>({
    totalCustomers: 0,
    repeatCustomers: 0,
    activeCustomers: 0,
    avgSpend: 0,
  });
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomer | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.customers.list({
      search: debouncedSearch || undefined,
      tier: selectedTier,
      page,
      limit: CUSTOMERS_PAGE_SIZE,
    });
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load customers.");
      setLoading(false);
      return;
    }
    setCustomers(res.data);
    setTotal(res.meta?.total ?? res.data.length);
    setTotalPages(res.meta?.totalPages ?? 1);
    if (res.meta?.customerSummary) {
      setStats(res.meta.customerSummary);
    } else {
      const totalCount = res.data.length;
      const spent = res.data.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
      setStats({
        totalCustomers: totalCount,
        repeatCustomers: res.data.filter((c) => c.totalOrders >= 2).length,
        activeCustomers: res.data.filter((c) => c.status === "active").length,
        avgSpend: totalCount > 0 ? spent / totalCount : 0,
      });
    }
    setLoading(false);
  }, [debouncedSearch, selectedTier, page]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const handleExportCsv = () => {
    downloadCsvFile(
      "shrivi-customers.csv",
      ["ID", "Name", "Email", "Phone", "City", "Orders", "Total Spent (INR)", "Status", "Joined"],
      customers.map((c) => [
        c.id,
        c.name,
        c.email,
        c.phone,
        getCustomerCity(c),
        c.totalOrders,
        c.totalSpent,
        c.status,
        c.createdAt,
      ])
    );
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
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
            View customer contact profiles, saved delivery cities, order counts, and lifetime spending.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || customers.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">download</span>
          <span>Export Customer CSV</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadCustomers()}
            className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Total Customers</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">
            {loading ? "—" : stats.totalCustomers}
          </div>
          <span className="text-xs text-primary mt-1">Registered profiles</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Repeat Customers</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">
            {loading ? "—" : stats.repeatCustomers}
          </div>
          <span className="text-xs text-outline mt-1">2+ orders placed</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Average Spend</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">
            {loading ? "—" : formatInr(stats.avgSpend)}
          </div>
          <span className="text-xs text-outline mt-1">Per customer</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-xs uppercase tracking-wider text-outline font-semibold">Active Accounts</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">
            {loading ? "—" : stats.activeCustomers}
          </div>
          <span className="text-xs text-emerald-400 mt-1">In good standing</span>
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by customer name, email, or city..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TIER_FILTERS.map((tier) => (
              <button
                key={tier.value}
                type="button"
                onClick={() => {
                  setSelectedTier(tier.value);
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs rounded-md font-semibold transition-all shrink-0 ${
                  selectedTier === tier.value
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Customer</th>
                <th className="py-space-sm px-space-md">Contact</th>
                <th className="py-space-sm px-space-md">Segment</th>
                <th className="py-space-sm px-space-md text-center">Orders</th>
                <th className="py-space-sm px-space-md text-right">Total Spent</th>
                <th className="py-space-sm px-space-md">Joined Date</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const tier = getCustomerTier(c.totalOrders);
                  return (
                    <tr key={c.id} className="hover:bg-surface-container/60 transition-colors">
                      <td className="py-space-md px-space-md">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-surface-container-high border border-primary/30 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                            {getCustomerInitials(c.name)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-title-md text-body-md text-on-surface font-semibold truncate">
                              {c.name}
                            </span>
                            <span className="text-xs text-outline">{getCustomerCity(c)}</span>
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
                            tier === "Repeat Customer"
                              ? "bg-primary/20 text-primary"
                              : tier === "New Customer"
                              ? "bg-emerald-950/80 text-emerald-300"
                              : "bg-surface-container text-on-surface"
                          }`}
                        >
                          {tier}
                        </span>
                      </td>
                      <td className="py-space-md px-space-md text-center font-tabular-data text-xs font-semibold text-on-surface">
                        {c.totalOrders} {c.totalOrders === 1 ? "order" : "orders"}
                      </td>
                      <td className="py-space-md px-space-md text-right font-tabular-data text-body-sm font-bold text-primary">
                        {formatInr(c.totalSpent)}
                      </td>
                      <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                        {formatAdminDate(c.createdAt)}
                      </td>
                      <td className="py-space-md px-space-md text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-primary font-semibold border border-primary/20 transition-all"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-space-md py-3 border-t border-surface-container-high/60 flex items-center justify-between gap-3 text-xs text-outline">
          <span className="font-tabular-data">
            Showing {customers.length} of {total} customers • Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-40 text-on-surface font-semibold"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-40 text-on-surface font-semibold"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                {selectedCustomer.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-outline uppercase font-semibold block">Email</span>
                <span className="text-on-surface break-all">{selectedCustomer.email}</span>
              </div>
              <div>
                <span className="text-outline uppercase font-semibold block">Phone</span>
                <span className="text-on-surface font-tabular-data">{selectedCustomer.phone}</span>
              </div>
              <div>
                <span className="text-outline uppercase font-semibold block">Total Orders</span>
                <span className="text-on-surface font-bold">{selectedCustomer.totalOrders}</span>
              </div>
              <div>
                <span className="text-outline uppercase font-semibold block">Lifetime Spend</span>
                <span className="text-primary font-bold font-tabular-data">
                  {formatInr(selectedCustomer.totalSpent)}
                </span>
              </div>
            </div>

            <div className="border-t border-surface-container-high pt-3 flex flex-col gap-2">
              <span className="text-xs uppercase font-semibold text-outline">Saved Addresses</span>
              {selectedCustomer.addresses.length === 0 ? (
                <p className="text-xs text-outline">No saved addresses on file.</p>
              ) : (
                selectedCustomer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="p-2.5 rounded-lg bg-surface-container text-xs text-on-surface border border-surface-container-high"
                  >
                    <span className="uppercase text-[10px] text-primary font-bold mr-2">
                      {addr.type} {addr.isDefault ? "• Default" : ""}
                    </span>
                    <div className="mt-1">
                      {addr.street}, {addr.city}, {addr.state} {addr.pincode}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-surface-container-high pt-3 flex flex-col gap-2">
              <span className="text-xs uppercase font-semibold text-outline">
                Latest Order Shipping Address
              </span>
              {selectedCustomer.latestOrderAddress ? (
                <div className="p-2.5 rounded-lg bg-surface-container text-xs text-on-surface border border-surface-container-high">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-primary font-bold uppercase">
                    <span>Order #{selectedCustomer.latestOrderAddress.orderId}</span>
                    <span className="text-outline font-normal">
                      {formatAdminDate(selectedCustomer.latestOrderAddress.orderCreatedAt)}
                    </span>
                  </div>
                  <div className="mt-1 leading-relaxed">
                    {selectedCustomer.latestOrderAddress.street},{" "}
                    {selectedCustomer.latestOrderAddress.city},{" "}
                    {selectedCustomer.latestOrderAddress.state}{" "}
                    {selectedCustomer.latestOrderAddress.pincode},{" "}
                    {selectedCustomer.latestOrderAddress.country}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-outline">No orders placed yet.</p>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
