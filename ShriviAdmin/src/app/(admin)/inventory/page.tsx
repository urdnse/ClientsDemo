"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminInventoryItem,
  type AdminInventorySummary,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { downloadCsvFile } from "@/lib/csv-export";
import { formatAdminDate } from "@/lib/admin-formatters";

const INVENTORY_STATUS_LABELS: Record<AdminInventoryItem["status"], string> = {
  in_stock: "In Stock",
  low_stock: "Low Stock",
  out_of_stock: "Out of Stock",
};

export default function InventoryPage() {
  const { can } = useAdminAuth();
  const [summary, setSummary] = useState<AdminInventorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<AdminInventoryItem | null>(null);
  const [newStockInput, setNewStockInput] = useState<string>("0");
  const [reason, setReason] = useState<string>("Manual stock adjustment");
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.inventory.getSummary();
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load inventory summary.");
      setLoading(false);
      return;
    }
    setSummary(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const items = useMemo(() => summary?.items || [], [summary]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.productName.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [items, search]);

  const handleAdjustStock = async () => {
    if (!selectedItem) return;
    const parsedStock = Number(newStockInput);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError("New stock quantity must be a non-negative integer.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);

    const res = await adminApi.inventory.adjustStock(
      selectedItem.productId,
      parsedStock,
      reason.trim() || "Manual stock adjustment"
    );
    setSubmitting(false);

    if (!res.success) {
      setError(res.error || "Failed to adjust stock.");
      return;
    }

    setNotice(
      `Updated "${selectedItem.productName}" stock to ${parsedStock} units.`
    );
    setSelectedItem(null);
    await loadInventory();
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      "shrivi-inventory.csv",
      ["Product ID", "Product Name", "SKU", "Category", "Current Stock", "Status", "Last Updated"],
      filteredItems.map((i) => [
        i.productId,
        i.productName,
        i.sku,
        i.category,
        i.currentStock,
        INVENTORY_STATUS_LABELS[i.status],
        i.lastAdjustedAt,
      ])
    );
  };

  const stats = summary?.stats;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Warehouse & Stock
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Inventory Management</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Inventory
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Monitor live product stock quantities and record audited stock adjustments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || filteredItems.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">download</span>
          <span>Export Stock CSV</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl p-3.5 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadInventory()}
            className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 PRIMARY METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {loading ? "—" : stats?.totalUnits ?? 0}
            </span>
            <span className="text-xs text-outline">Units</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">In Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-emerald-400 font-bold">
              {loading ? "—" : stats?.inStockCount ?? 0}
            </span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-amber-400 uppercase font-semibold">Low Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-amber-400 font-bold">
              {loading ? "—" : stats?.lowStockCount ?? 0}
            </span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-rose-400 uppercase font-semibold">Out of Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-rose-400 font-bold">
              {loading ? "—" : stats?.outOfStockCount ?? 0}
            </span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>
      </div>

      {/* Search & Inventory Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, SKU, or category..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Product</th>
                <th className="py-space-sm px-space-md">SKU</th>
                <th className="py-space-sm px-space-md">Category</th>
                <th className="py-space-sm px-space-md text-center">Available Stock</th>
                <th className="py-space-sm px-space-md">Status</th>
                <th className="py-space-sm px-space-md">Last Updated</th>
                <th className="py-space-sm px-space-md text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    No matching inventory records.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.productId} className="hover:bg-surface-container/60 transition-colors">
                    <td className="py-space-md px-space-md">
                      <Link
                        href={`/products/${item.productId}`}
                        className="font-title-md text-body-md text-on-surface hover:text-primary font-semibold truncate max-w-[260px] block"
                      >
                        {item.productName}
                      </Link>
                    </td>
                    <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-semibold">
                      {item.sku}
                    </td>
                    <td className="py-space-md px-space-md text-xs text-on-surface-variant font-medium">
                      {item.category}
                    </td>
                    <td className="py-space-md px-space-md text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-tabular-data font-bold ${
                          item.currentStock === 0
                            ? "bg-rose-950/80 text-rose-400"
                            : item.currentStock <= item.lowStockThreshold
                            ? "bg-amber-950/80 text-amber-300"
                            : "bg-surface-container text-on-surface"
                        }`}
                      >
                        {item.currentStock} units
                      </span>
                    </td>
                    <td className="py-space-md px-space-md">
                      <span
                        className={`px-2 py-0.5 rounded font-label-md text-[11px] font-semibold ${
                          item.status === "in_stock"
                            ? "bg-emerald-950/80 text-emerald-300"
                            : item.status === "low_stock"
                            ? "bg-amber-950/80 text-amber-300"
                            : "bg-rose-950/80 text-rose-400"
                        }`}
                      >
                        {INVENTORY_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                      {formatAdminDate(item.lastAdjustedAt)}
                    </td>
                    <td className="py-space-md px-space-md text-right">
                      {can("inventory:write") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedItem(item);
                            setNewStockInput(String(item.currentStock));
                            setReason("Manual stock adjustment");
                          }}
                          className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary hover:text-primary-fixed text-xs font-semibold border border-primary/20 transition-all"
                        >
                          Adjust Stock
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                Adjust Stock Quantity
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-outline uppercase font-semibold">Product</span>
              <span className="text-sm font-bold text-on-surface">{selectedItem.productName}</span>
              <span className="text-xs text-primary font-tabular-data">
                Current: {selectedItem.currentStock} units ({selectedItem.sku})
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">
                New Stock Quantity
              </label>
              <input
                type="number"
                min={0}
                value={newStockInput}
                onChange={(e) => setNewStockInput(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-bold"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Reason</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Supplier restock batch"
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleAdjustStock()}
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold"
              >
                {submitting ? "Updating..." : "Apply Adjustment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
