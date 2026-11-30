"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MOCK_PRODUCTS, ProductItem } from "@/data/mockAdminData";

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>(MOCK_PRODUCTS);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.collection.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || p.category === selectedCategory;
    const matchesStatus =
      selectedStatus === "All" || p.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Ambient Radial Overlays */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>
      <div className="absolute top-48 right-10 w-[420px] h-[420px] rounded-full bg-primary/10 blur-[120px] pointer-events-none"></div>

      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Catalogue Ledger • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Hallmark Verified</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Products
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage your high-precision jewellery catalogue, real-time metal weight pricing, and certified 925 silver vault stock.
          </p>
        </div>

        {/* Hero Micro-Action Bar */}
        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <button
            onClick={() => alert("Demo Mode: Exported CSV ledger for all products.")}
            className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">download</span>
            <span className="font-label-lg text-label-lg">Export Ledger</span>
          </button>
          <Link
            href="/inventory"
            className="group flex items-center gap-space-xs px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface transition-all shadow-sm border border-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">inventory</span>
            <span className="font-label-lg text-label-lg">Batch Restock</span>
          </Link>
          <Link
            href="/products/new"
            className="relative group flex items-center gap-space-xs px-space-lg py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-on-secondary transition-all shadow-lg overflow-hidden border border-primary/20"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">add</span>
            <span className="font-label-lg text-label-lg text-white font-semibold">Add New Product</span>
          </Link>
        </div>
      </div>

      {/* Summary Holographic Metrics Strip */}
      <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-space-md">
        {/* Metric 1 */}
        <div className="group relative p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md transition-all hover:bg-surface-container border border-surface-container-high/60">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-outline uppercase tracking-wider">All Products</span>
            <span className="material-symbols-outlined text-[20px] text-primary">diamond</span>
          </div>
          <div className="mt-2 flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-on-surface">248</span>
            <span className="font-tabular-data text-[12px] text-primary">+14 this week</span>
          </div>
          <div className="mt-2 w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full w-full"></div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="group relative p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md transition-all hover:bg-surface-container border border-surface-container-high/60">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-outline uppercase tracking-wider">Active Salon Stock</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
          </div>
          <div className="mt-2 flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-on-surface">236</span>
            <span className="font-tabular-data text-[12px] text-on-surface-variant">95.1% publish rate</span>
          </div>
          <div className="mt-2 w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full w-[95.1%]"></div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="group relative p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md transition-all hover:bg-surface-container border border-surface-container-high/60">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-outline uppercase tracking-wider">Draft & Prep</span>
            <span className="material-symbols-outlined text-[20px] text-outline">edit_note</span>
          </div>
          <div className="mt-2 flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-on-surface">8</span>
            <span className="font-tabular-data text-[12px] text-on-surface-variant">Awaiting stamp</span>
          </div>
          <div className="mt-2 w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full bg-outline rounded-full w-[12%]"></div>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="group relative p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md transition-all hover:bg-surface-container border border-surface-container-high/60">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-secondary-fixed uppercase tracking-wider">Critical Inventory</span>
            <span className="material-symbols-outlined text-[20px] text-secondary">warning</span>
          </div>
          <div className="mt-2 flex items-baseline gap-space-xs">
            <span className="font-headline-lg text-headline-lg text-secondary">4</span>
            <span className="font-tabular-data text-[12px] text-secondary-fixed-dim">Action required</span>
          </div>
          <div className="mt-2 w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
            <div className="h-full bg-secondary rounded-full w-[25%]"></div>
          </div>
        </div>
      </div>

      {/* Filters & Table Card */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Controls Bar */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by piece title, collection, or SKU..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          {/* Category & Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-surface-container text-on-surface text-xs font-medium py-2 px-3 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              <option value="Rings">Rings</option>
              <option value="Earrings">Earrings</option>
              <option value="Pendants">Pendants & Necklaces</option>
              <option value="Bracelets">Bracelets</option>
              <option value="Men in Silver">Men in Silver</option>
            </select>

            <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high">
              {["All", "Active", "Draft", "Low Stock"].map((status) => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`px-3 py-1 text-xs rounded-md font-medium transition-all ${
                    selectedStatus === status
                      ? "bg-primary text-on-primary font-bold shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Product Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Product</th>
                <th className="py-space-sm px-space-md">SKU</th>
                <th className="py-space-sm px-space-md">Category</th>
                <th className="py-space-sm px-space-md">Metal / Purity</th>
                <th className="py-space-sm px-space-md text-right">Selling Price</th>
                <th className="py-space-sm px-space-md text-center">Stock</th>
                <th className="py-space-sm px-space-md">Status</th>
                <th className="py-space-sm px-space-md text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40">
              {filteredProducts.map((product) => (
                <tr
                  key={product.id}
                  className="group hover:bg-surface-container/60 transition-colors"
                >
                  <td className="py-space-md px-space-md">
                    <div className="flex items-center gap-space-md">
                      <div className="relative w-12 h-12 rounded-lg bg-surface-container-high overflow-hidden shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300 border border-primary/20">
                        {/* Fallback image */}
                        <div className="w-full h-full bg-secondary-container/40 flex items-center justify-center text-primary text-lg">
                          💎
                        </div>
                        <span className="absolute bottom-0 right-0 bg-secondary-container text-white font-tabular-data text-[9px] px-1 py-0.2">
                          925
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <Link
                          href={`/products/${product.id}`}
                          className="font-title-md text-title-md text-on-surface truncate group-hover:text-primary transition-colors font-semibold"
                        >
                          {product.title}
                        </Link>
                        <span className="font-body-sm text-xs text-outline truncate">
                          {product.collection}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-semibold">
                    {product.sku}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface-variant">
                    {product.category}
                  </td>
                  <td className="py-space-md px-space-md text-xs">
                    <div className="flex flex-col">
                      <span className="text-on-surface">{product.metal}</span>
                      <span className="text-[10px] text-emerald-400 font-tabular-data">
                        ✓ {product.purity}
                      </span>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-on-surface font-semibold text-sm">
                    ₹{product.sellingPrice.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-center font-tabular-data text-xs">
                    <span
                      className={`font-semibold ${
                        product.stock <= 5 ? "text-secondary font-bold" : "text-on-surface"
                      }`}
                    >
                      {product.stock} units
                    </span>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        product.status === "Active"
                          ? "bg-emerald-950 text-emerald-300"
                          : product.status === "Low Stock"
                          ? "bg-amber-950 text-amber-300"
                          : "bg-surface-container-high text-outline"
                      }`}
                    >
                      {product.status}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/products/${product.id}`}
                        className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors"
                        title="Edit Masterpiece"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </Link>
                      <button
                        onClick={() => {
                          if (confirm(`Archive ${product.title}?`)) {
                            setProducts(products.filter((p) => p.id !== product.id));
                          }
                        }}
                        className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-secondary transition-colors"
                        title="Archive Product"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Pagination & Count */}
        <div className="p-space-md border-t border-surface-container-high/60 flex items-center justify-between text-xs text-outline">
          <span>Showing {filteredProducts.length} of {products.length} catalogued pieces</span>
          <div className="flex items-center gap-1 font-tabular-data">
            <button className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-50" disabled>
              Prev
            </button>
            <span className="px-2 py-1 text-primary font-bold">1</span>
            <button className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-50" disabled>
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
