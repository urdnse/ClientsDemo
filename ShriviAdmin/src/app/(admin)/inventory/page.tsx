"use client";

import React, { useState } from "react";
import { MOCK_INVENTORY, InventoryItem } from "@/data/mockAdminData";

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>(MOCK_INVENTORY);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(5);

  const handleAdjustStock = () => {
    if (!selectedItem) return;
    setItems(
      items.map((i) =>
        i.id === selectedItem.id
          ? {
              ...i,
              inStock: i.inStock + adjustAmount,
              available: i.available + adjustAmount,
              status: i.inStock + adjustAmount > i.reorderPoint ? "Optimal" : i.status,
            }
          : i
      )
    );
    alert(`Adjusted stock for ${selectedItem.title} by ${adjustAmount > 0 ? "+" : ""}${adjustAmount} units.`);
    setSelectedItem(null);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Vault Ledger • Real-Time Purity & Weight Node
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">BIS Hallmarked</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Inventory Vault & Metal Weight Tracking
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Audited ledger for fine 925 sterling silver gross weight, bullion reserves, and automated vault reorder triggers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => alert("Demo Mode: Vault Valuation audit certificate generated.")}
            className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high text-xs font-medium"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">verified</span>
            <span>Audit Certificate</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Total Vault Bullion</span>
          <div className="text-xl font-bold font-tabular-data text-primary mt-1">1,842.50 g</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Pure 925 Silver Reserve</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Available Pieces</span>
          <div className="text-xl font-bold font-tabular-data text-emerald-400 mt-1">228 Units</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Ready for Immediate Dispatch</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Reserved in Transit</span>
          <div className="text-xl font-bold font-tabular-data text-on-surface mt-1">13 Units</div>
          <span className="text-[11px] text-on-surface-variant mt-1">Allocated to Active Orders</span>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col justify-between">
          <span className="text-[11px] uppercase tracking-wider text-outline font-semibold">Critical Stock Alerts</span>
          <div className="text-xl font-bold font-tabular-data text-secondary mt-1">2 Pieces</div>
          <span className="text-[11px] text-secondary-fixed-dim mt-1">Below Reorder Threshold</span>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">SKU & Piece</th>
                <th className="py-space-sm px-space-md">Category</th>
                <th className="py-space-sm px-space-md text-right">Gross Wt.</th>
                <th className="py-space-sm px-space-md text-right">Pure Silver Wt.</th>
                <th className="py-space-sm px-space-md text-center">In Stock</th>
                <th className="py-space-sm px-space-md text-center">Reserved</th>
                <th className="py-space-sm px-space-md text-center">Available</th>
                <th className="py-space-sm px-space-md">Vault Location</th>
                <th className="py-space-sm px-space-md">Status</th>
                <th className="py-space-sm px-space-md text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-surface-container-high/40 transition-colors">
                  <td className="py-space-md px-space-md">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title-md text-xs text-primary font-tabular-data font-bold">
                        {item.sku}
                      </span>
                      <span className="font-title-md text-sm text-on-surface truncate font-semibold">
                        {item.title}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface-variant">
                    {item.category}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-on-surface">
                    {item.grossWeightGrams.toFixed(2)} g
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-xs text-primary font-semibold">
                    {item.silverWeightGrams.toFixed(2)} g
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-sm font-bold text-on-surface">
                    {item.inStock}
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-xs text-outline">
                    {item.reserved}
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-sm font-bold text-emerald-400">
                    {item.available}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-outline font-tabular-data">
                    {item.vaultLocation}
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        item.status === "Optimal"
                          ? "bg-emerald-950 text-emerald-300"
                          : item.status === "Low Stock"
                          ? "bg-amber-950 text-amber-300"
                          : "bg-secondary-container text-secondary"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <button
                      onClick={() => setSelectedItem(item)}
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-xs text-primary border border-primary/20 font-medium"
                    >
                      Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface">
              Adjust Stock: {selectedItem.title}
            </h3>
            <p className="text-xs text-outline">
              Current in vault: {selectedItem.inStock} units. Select adjustment:
            </p>
            <div className="flex items-center gap-3 justify-center py-2">
              <button
                type="button"
                onClick={() => setAdjustAmount(Math.max(-selectedItem.available, adjustAmount - 1))}
                className="w-10 h-10 rounded-lg bg-surface-container text-lg font-bold"
              >
                -
              </button>
              <span className="text-xl font-bold font-tabular-data text-primary">
                {adjustAmount > 0 ? `+${adjustAmount}` : adjustAmount}
              </span>
              <button
                type="button"
                onClick={() => setAdjustAmount(adjustAmount + 1)}
                className="w-10 h-10 rounded-lg bg-surface-container text-lg font-bold"
              >
                +
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-lg bg-surface-container text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                onClick={handleAdjustStock}
                className="px-4 py-2 rounded-lg bg-secondary-container text-xs text-primary-fixed font-semibold"
              >
                Confirm Adjustment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
