"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MOCK_PRODUCTS, ProductItem } from "@/data/mockAdminData";

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>(MOCK_PRODUCTS);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || p.category === selectedCategory;
    const matchesStatus =
      selectedStatus === "All" || p.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"?`)) {
      setProducts(products.filter((p) => p.id !== id));
    }
  };

  const inStockCount = products.filter((p) => p.stock > 10).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Inventory & Catalog
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">SHRIVI 925 Store</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Products
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage your jewellery product catalog, pricing, and stock levels.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <button
            onClick={() => alert("Demo Mode: Exported CSV product list.")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">download</span>
            <span>Export Products</span>
          </button>
          <Link
            href="/products/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* 4 Quick Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Products</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">{products.length}</span>
            <span className="text-xs text-outline">items</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">In Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-emerald-400 font-bold">{inStockCount}</span>
            <span className="text-xs text-outline">ready to ship</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-amber-400 uppercase font-semibold">Low Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-amber-400 font-bold">{lowStockCount}</span>
            <span className="text-xs text-outline">&le; 10 units</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-rose-400 uppercase font-semibold">Out of Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-rose-400 font-bold">{outOfStockCount}</span>
            <span className="text-xs text-outline">restock needed</span>
          </div>
        </div>
      </div>

      {/* Product Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        {/* Filter Controls Bar */}
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-surface-container text-on-surface text-xs font-semibold py-2 px-3 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              <option value="Rings">Rings</option>
              <option value="Earrings">Earrings</option>
              <option value="Pendants">Pendants</option>
              <option value="Necklaces">Necklaces</option>
              <option value="Bracelets">Bracelets</option>
              <option value="Anklets">Anklets</option>
              <option value="Men in Silver">Men in Silver</option>
            </select>

            <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high">
              {["All", "Active", "Low Stock", "Archived"].map((status) => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`px-3 py-1 text-xs rounded-md font-semibold transition-all ${
                    selectedStatus === status
                      ? "bg-primary text-on-primary shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table Wrapper for Horizontal Scroll Safety */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-label-md uppercase tracking-wider">
                <th className="py-space-sm px-space-md">Product</th>
                <th className="py-space-sm px-space-md">SKU</th>
                <th className="py-space-sm px-space-md">Category</th>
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
                      <div className="relative w-12 h-12 rounded-lg bg-surface-container-high overflow-hidden shrink-0 border border-primary/20 shadow-sm">
                        <Image
                          src={product.image}
                          alt={product.title}
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <Link
                          href={`/products/${product.id}`}
                          className="font-title-md text-body-md text-on-surface truncate group-hover:text-primary transition-colors font-semibold"
                        >
                          {product.title}
                        </Link>
                        <span className="text-xs text-outline truncate">
                          {product.material || "925 Sterling Silver"}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-semibold">
                    {product.sku}
                  </td>
                  <td className="py-space-md px-space-md text-xs text-on-surface-variant font-medium">
                    {product.category}
                  </td>
                  <td className="py-space-md px-space-md text-right font-tabular-data text-body-sm text-on-surface font-bold">
                    ₹{product.sellingPrice.toLocaleString("en-IN")}
                  </td>
                  <td className="py-space-md px-space-md text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-tabular-data font-semibold ${
                        product.stock === 0
                          ? "bg-rose-950/80 text-rose-400"
                          : product.stock <= 10
                          ? "bg-amber-950/80 text-amber-300"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {product.stock} units
                    </span>
                  </td>
                  <td className="py-space-md px-space-md">
                    <span
                      className={`px-2 py-0.5 rounded font-label-md text-[11px] font-semibold ${
                        product.status === "Active"
                          ? "bg-emerald-950/80 text-emerald-300"
                          : product.status === "Low Stock"
                          ? "bg-amber-950/80 text-amber-300"
                          : product.status === "Draft"
                          ? "bg-surface-container-high text-outline"
                          : "bg-surface-container-highest text-outline"
                      }`}
                    >
                      {product.status}
                    </span>
                  </td>
                  <td className="py-space-md px-space-md text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/products/${product.id}`}
                        className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors inline-block"
                        title="Edit Product"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </Link>
                      <button
                        onClick={() => handleDelete(product.id, product.title)}
                        className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-rose-400 transition-colors inline-block"
                        title="Delete Product"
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
      </div>
    </div>
  );
}
