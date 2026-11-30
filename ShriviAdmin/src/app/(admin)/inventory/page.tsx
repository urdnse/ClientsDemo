"use client";

import React, { useState } from "react";
import Image from "next/image";
import { MOCK_INVENTORY, InventoryItem } from "@/data/mockAdminData";

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>(MOCK_INVENTORY);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(10);
  const [search, setSearch] = useState("");

  const handleAdjustStock = () => {
    if (!selectedItem) return;
    const newStock = Math.max(0, selectedItem.availableStock + adjustAmount);
    const newStatus: "In Stock" | "Low Stock" | "Out of Stock" =
      newStock === 0 ? "Out of Stock" : newStock <= selectedItem.minReorderLevel ? "Low Stock" : "In Stock";

    setItems(
      items.map((i) =>
        i.id === selectedItem.id
          ? {
              ...i,
              availableStock: newStock,
              status: newStatus,
              lastUpdated: "Today",
            }
          : i
      )
    );
    alert(`Adjusted stock for "${selectedItem.title}" by ${adjustAmount > 0 ? "+" : ""}${adjustAmount} units.`);
    setSelectedItem(null);
  };

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  const totalStock = items.reduce((acc, curr) => acc + curr.availableStock, 0);
  const inStockCount = items.filter((i) => i.status === "In Stock").length;
  const lowStockCount = items.filter((i) => i.status === "Low Stock").length;
  const outOfStockCount = items.filter((i) => i.status === "Out of Stock").length;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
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
            Track available product quantities, monitor reorder levels, and manage stock adjustments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => alert("Demo Mode: Exported CSV inventory report.")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">download</span>
            <span>Export Stock List</span>
          </button>
        </div>
      </div>

      {/* 4 PRIMARY METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">{totalStock}</span>
            <span className="text-xs text-outline">Units</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">In Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-emerald-400 font-bold">{inStockCount}</span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-amber-400 uppercase font-semibold">Low Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-amber-400 font-bold">{lowStockCount}</span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-rose-400 uppercase font-semibold">Out of Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-rose-400 font-bold">{outOfStockCount}</span>
            <span className="text-xs text-outline">Products</span>
          </div>
        </div>
      </div>

      {/* Search & Inventory Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Search Bar */}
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

        {/* Responsive Table Wrapper */}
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
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-space-md">
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-surface-container-high shrink-0 border border-primary/20">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      </div>
                      <span className="font-title-md text-body-md text-on-surface font-semibold truncate max-w-[220px]">
                        {item.title}
                      </span>
                    </div>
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
                        item.availableStock === 0
                          ? "bg-rose-950/80 text-rose-400"
                          : item.availableStock <= item.minReorderLevel
                          ? "bg-amber-950/80 text-amber-300"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {item.availableStock} units
                    </span>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded font-label-md text-[11px] font-semibold ${
                        item.status === "In Stock"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : item.status === "Low Stock"
                          ? "bg-amber-950/80 text-amber-300"
                          : "bg-rose-950/80 text-rose-400"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {item.lastUpdated}
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <button
                      onClick={() => {
                        setSelectedItem(item);
                        setAdjustAmount(10);
                      }}
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary hover:text-primary-fixed text-xs font-semibold border border-primary/20 transition-all"
                    >
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              ))}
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
                onClick={() => setSelectedItem(null)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-outline uppercase font-semibold">Product</span>
              <span className="text-sm font-bold text-on-surface">{selectedItem.title}</span>
              <span className="text-xs text-primary font-tabular-data">Current: {selectedItem.availableStock} units</span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">
                Quantity Change (+ to add, - to subtract)
              </label>
              <input
                type="number"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(parseInt(e.target.value) || 0)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-bold"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleAdjustStock}
                className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold"
              >
                Apply Adjustment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
