"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MOCK_PRODUCTS, ProductItem } from "@/data/mockAdminData";

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params?.id as string;

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [title, setTitle] = useState("");
  const [collection, setCollection] = useState("");
  const [category, setCategory] = useState("");
  const [sku, setSku] = useState("");
  const [metal, setMetal] = useState("");
  const [weight, setWeight] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [stock, setStock] = useState("");
  const [status, setStatus] = useState<"Active" | "Draft" | "Low Stock" | "Archived">("Active");

  useEffect(() => {
    const found = MOCK_PRODUCTS.find((p) => p.id === productId) || MOCK_PRODUCTS[0];
    if (found) {
      setProduct(found);
      setTitle(found.title);
      setCollection(found.collection);
      setCategory(found.category);
      setSku(found.sku);
      setMetal(found.metal);
      setWeight(found.weightGrams.toString());
      setSellingPrice(found.sellingPrice.toString());
      setComparePrice(found.compareAtPrice.toString());
      setStock(found.stock.toString());
      setStatus(found.status);
    }
  }, [productId]);

  const handleUpdate = () => {
    alert(`Masterpiece "${title}" changes updated successfully!`);
    router.push("/products");
  };

  if (!product) {
    return <div className="p-8 text-on-surface">Loading masterpiece record...</div>;
  }

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-container-high/60 pb-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-tabular-data text-outline">
            <Link href="/products" className="hover:text-primary transition-colors">
              Products
            </Link>
            <span>/</span>
            <span className="text-primary">{product.sku}</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface">Edit Masterpiece</h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Update catalogue details, bullion weight, or inventory allocations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-medium transition-all"
          >
            Back to Products
          </Link>
          <button
            type="button"
            onClick={handleUpdate}
            className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-semibold shadow-lg shadow-secondary-container/30 transition-all border border-primary/20"
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface">Piece Specifications</h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Product Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Collection</label>
                <input
                  type="text"
                  value={collection}
                  onChange={(e) => setCollection(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                >
                  <option value="Rings">Rings</option>
                  <option value="Earrings">Earrings</option>
                  <option value="Pendants">Necklaces & Pendants</option>
                  <option value="Bracelets">Bracelets</option>
                  <option value="Men in Silver">Men in Silver</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Metal & Finish</label>
                <input
                  type="text"
                  value={metal}
                  onChange={(e) => setMetal(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Gross Weight (grams)</label>
                <input
                  type="number"
                  step="0.01"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface">Valuation & Stock</h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Selling Price (₹)</label>
              <input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-lg font-bold p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data text-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Compare-at Price (₹)</label>
              <input
                type="number"
                value={comparePrice}
                onChange={(e) => setComparePrice(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Current Stock (units)</label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Publish Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "Active" | "Draft" | "Low Stock" | "Archived")}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              >
                <option value="Active">Active on Storefront</option>
                <option value="Draft">Draft (Hidden)</option>
                <option value="Low Stock">Low Stock Notice</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
