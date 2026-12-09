"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminCategory,
  type AdminProduct,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { downloadCsvFile } from "@/lib/csv-export";
import {
  formatInr,
  getProductStatusBadgeClass,
  getProductStatusLabel,
} from "@/lib/admin-formatters";

export default function ProductsPage() {
  const { can } = useAdminAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCat = params.get("category");
    const paramSearch = params.get("search");
    const paramStatus = params.get("status");
    if (paramCat) {
      setSelectedCategory(paramCat);
    }
    if (paramSearch) {
      setSearch(paramSearch);
    }
    if (paramStatus) {
      const normalized = paramStatus.trim().toLowerCase();
      if (normalized === "active") setSelectedStatus("Active");
      else if (normalized === "draft") setSelectedStatus("Draft");
      else if (normalized === "archived") setSelectedStatus("Archived");
      else if (normalized === "low stock" || normalized === "low_stock") {
        setSelectedStatus("Low Stock");
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [productsRes, categoriesRes] = await Promise.all([
      adminApi.products.list(),
      adminApi.categories.list(),
    ]);
    if (!productsRes.success || !productsRes.data) {
      setError(productsRes.error || "Failed to load products.");
      setLoading(false);
      return;
    }
    setProducts(productsRes.data);
    if (categoriesRes.success && categoriesRes.data) {
      setCategories(categoriesRes.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const categoryNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.slug, c.name);
    }
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === "All" || p.category === selectedCategory;
      const matchesStatus =
        selectedStatus === "All" ||
        (selectedStatus === "Low Stock"
          ? p.stock <= 10 && p.status !== "archived"
          : p.status === selectedStatus.toLowerCase());
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, selectedCategory, selectedStatus]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete or archive "${name}"?`)) return;
    setBusyId(id);
    setError(null);
    setNotice(null);

    const res = await adminApi.products.delete(id);
    setBusyId(null);

    if (!res.success) {
      setError(res.error || `Failed to delete "${name}".`);
      return;
    }

    if (res.data?.action === "archived") {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: "archived" } : p))
      );
      setNotice(
        `"${name}" is referenced by existing orders and was archived instead of deleted.`
      );
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setNotice(`"${name}" deleted permanently.`);
    }
  };

  const handlePublishDraft = async (product: AdminProduct) => {
    if (
      !confirm(
        `Publish "${product.name}" (${product.sku}) to the live storefront? Verify images and pricing first.`
      )
    ) {
      return;
    }

    setBusyId(product.id);
    setError(null);
    setNotice(null);

    const res = await adminApi.products.update(product.id, { status: "active" });
    setBusyId(null);

    if (!res.success || !res.data) {
      setError(res.error || `Failed to publish "${product.name}".`);
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: "active" } : p))
    );
    setNotice(`"${product.name}" is now live (Active) on the storefront.`);
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      "shrivi-products.csv",
      ["ID", "Name", "SKU", "Category", "Price (INR)", "Original Price (INR)", "Stock", "Status"],
      filteredProducts.map((p) => [
        p.id,
        p.name,
        p.sku,
        categoryNameBySlug.get(p.category) || p.category,
        p.price,
        p.originalPrice,
        p.stock,
        p.status,
      ])
    );
  };

  const inStockCount = products.filter((p) => p.stock > 10 && p.status !== "archived").length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 10 && p.status !== "archived").length;
  const outOfStockCount = products.filter((p) => p.stock === 0 && p.status !== "archived").length;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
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
            Manage live jewellery catalog, pricing, category links, and stock levels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <button
            onClick={handleExportCsv}
            disabled={loading || filteredProducts.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-on-surface text-xs font-semibold shadow-sm border border-surface-container-high transition-colors"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">download</span>
            <span>Export CSV</span>
          </button>
          {can("products:import") && (
            <Link
              href="/products/bulk-import"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-xs font-semibold shadow-sm border border-primary/30 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              <span>Bulk Import</span>
            </Link>
          )}
          {can("products:write") && (
            <Link
              href="/products/new"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Add Product</span>
            </Link>
          )}
        </div>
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
            onClick={() => void loadData()}
            className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Quick Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Products</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {loading ? "—" : products.length}
            </span>
            <span className="text-xs text-outline">items</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">In Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-emerald-400 font-bold">
              {loading ? "—" : inStockCount}
            </span>
            <span className="text-xs text-outline">ready to ship</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-amber-400 uppercase font-semibold">Low Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-amber-400 font-bold">
              {loading ? "—" : lowStockCount}
            </span>
            <span className="text-xs text-outline">&le; 10 units</span>
          </div>
        </div>

        <div className="p-space-md rounded-xl bg-surface-container-low/90 backdrop-blur-md shadow-md border border-surface-container-high/60">
          <span className="text-xs text-rose-400 uppercase font-semibold">Out of Stock</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-headline-lg text-headline-lg text-rose-400 font-bold">
              {loading ? "—" : outOfStockCount}
            </span>
            <span className="text-xs text-outline">restock needed</span>
          </div>
        </div>
      </div>

      {/* Product Table Container */}
      <div className="rounded-xl bg-surface-container-low/80 backdrop-blur-xl shadow-lg border border-surface-container-high/60 overflow-hidden flex flex-col">
        <div className="p-space-md border-b border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, slug, or SKU..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-surface-container text-on-surface text-xs font-semibold py-2 px-3 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high">
              {["All", "Active", "Draft", "Low Stock", "Archived"].map((status) => (
                <button
                  key={status}
                  type="button"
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
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    Loading catalog...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-space-md text-center text-xs text-outline">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="group hover:bg-surface-container/60 transition-colors"
                  >
                    <td className="py-space-md px-space-md">
                      <div className="flex items-center gap-space-md">
                        <div className="relative w-12 h-12 rounded-lg bg-surface-container-high overflow-hidden shrink-0 border border-primary/20 shadow-sm">
                          <img
                            src={product.image || "/images/demo/ring-solitaire.jpg"}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <Link
                            href={`/products/${product.id}`}
                            className="font-title-md text-body-md text-on-surface truncate group-hover:text-primary transition-colors font-semibold"
                          >
                            {product.name}
                          </Link>
                          <span className="text-xs text-outline truncate">
                            {product.specifications?.metal || "Material unverified"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-space-md px-space-md font-tabular-data text-xs text-primary font-semibold">
                      {product.sku}
                    </td>
                    <td className="py-space-md px-space-md text-xs text-on-surface-variant font-medium">
                      {categoryNameBySlug.get(product.category) || product.category}
                    </td>
                    <td className="py-space-md px-space-md text-right font-tabular-data text-body-sm text-on-surface font-bold">
                      <div>{formatInr(product.price)}</div>
                      {product.matchSilverPrice && (
                        <div className="text-[10px] font-semibold text-primary">
                          {product.dynamicPriceApplied ? "Silver Market Sync" : "Silver Sync (Default)"}
                        </div>
                      )}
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
                        className={`px-2 py-0.5 rounded font-label-md text-[11px] font-semibold ${getProductStatusBadgeClass(
                          product.status
                        )}`}
                      >
                        {getProductStatusLabel(product.status)}
                      </span>
                    </td>
                    <td className="py-space-md px-space-md text-right">
                      <div className="flex items-center justify-end gap-1">
                        {product.status === "draft" && can("products:write") && (
                          <button
                            type="button"
                            disabled={busyId === product.id}
                            onClick={() => void handlePublishDraft(product)}
                            className="px-2 py-1 rounded bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold disabled:opacity-40 transition-colors"
                            title="Publish Draft Product to Live Storefront"
                          >
                            Publish
                          </button>
                        )}
                        <Link
                          href={`/products/${product.id}`}
                          className="p-1.5 rounded hover:bg-surface-container text-outline hover:text-primary transition-colors inline-block"
                          title="Edit Product"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </Link>
                        {can("products:delete") && (
                          <button
                            type="button"
                            disabled={busyId === product.id}
                            onClick={() => void handleDelete(product.id, product.name)}
                            className="p-1.5 rounded hover:bg-surface-container disabled:opacity-40 text-outline hover:text-rose-400 transition-colors inline-block"
                            title="Delete or Archive Product"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
