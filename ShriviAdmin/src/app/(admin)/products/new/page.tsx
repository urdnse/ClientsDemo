"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AddProductPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [collection, setCollection] = useState("L'Amour Fine Silver");
  const [category, setCategory] = useState("Rings");
  const [sku, setSku] = useState("SHR-SLV-" + Math.floor(100 + Math.random() * 900));
  const [metal, setMetal] = useState("Pure 925 Sterling Silver");
  const [weight, setWeight] = useState("4.8");
  const [sellingPrice, setSellingPrice] = useState("3450");
  const [comparePrice, setComparePrice] = useState("4299");
  const [costPrice, setCostPrice] = useState("1650");
  const [stock, setStock] = useState("20");
  const [description, setDescription] = useState(
    "Handcrafted in certified 925 sterling silver with micro-pave AAA+ zircons. Finished with an anti-tarnish rhodium layer ensuring eternal brilliance."
  );
  const [hallmarked, setHallmarked] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (status: "Active" | "Draft") => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      alert(`Masterpiece successfully saved as ${status}!`);
      router.push("/products");
    }, 600);
  };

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
            <span className="text-primary">Masterpiece Creation Atelier</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface">Add New Product</h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Create and catalogue a fine 925 sterling silver or precious vermeil piece.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-medium transition-all"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={() => handleSubmit("Draft")}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-medium transition-all"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSubmit("Active")}
            disabled={isSubmitting}
            className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-semibold shadow-lg shadow-secondary-container/30 transition-all border border-primary/20"
          >
            Publish to Boutique
          </button>
        </div>
      </div>

      {/* Main Creation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): Details, Media & Specs */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Card 1: Core Details */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
              <span>General Information</span>
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Product Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Celestial Crescent Moon & Star Ring"
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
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
                  <option value="Necklaces">Necklaces & Pendants</option>
                  <option value="Bracelets">Bracelets</option>
                  <option value="Men in Silver">Men in Silver</option>
                  <option value="Festive Edit">Festive & Wedding Edit</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Atelier Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Card 2: Precious Metal Specifications & BIS Hallmark */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">verified</span>
              <span>Precious Metal & Hallmarking</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Metal & Finish</label>
                <select
                  value={metal}
                  onChange={(e) => setMetal(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                >
                  <option value="Pure 925 Sterling Silver">Pure 925 Sterling Silver</option>
                  <option value="18K Gold Plated on 925 Silver">18K Gold Plated on 925 Silver</option>
                  <option value="18K Rose Gold Plated on 925 Silver">18K Rose Gold Plated on 925 Silver</option>
                  <option value="Heavy Oxidised 925 Silver">Heavy Oxidised 925 Silver</option>
                </select>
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

            <div className="p-3 rounded-lg bg-surface-container/60 border border-primary/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-emerald-400 text-[24px]">verified_user</span>
                <div className="flex flex-col text-xs">
                  <span className="text-on-surface font-semibold">BIS Hallmark Certified Stamp</span>
                  <span className="text-outline">Guarantees 92.5% pure silver content with Govt. hallmark laser insignia</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={hallmarked}
                onChange={(e) => setHallmarked(e.target.checked)}
                className="w-5 h-5 accent-primary cursor-pointer"
              />
            </div>
          </div>

          {/* Card 3: Media Gallery */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">add_photo_alternate</span>
              <span>High-Resolution Haute Imagery</span>
            </h2>

            <div className="border-2 border-dashed border-surface-container-highest rounded-xl p-8 text-center flex flex-col items-center justify-center gap-2 hover:border-primary/50 transition-colors cursor-pointer bg-surface-container/30">
              <span className="material-symbols-outlined text-outline text-[40px]">cloud_upload</span>
              <p className="text-sm font-semibold text-on-surface">Drag and drop jewellery photos here</p>
              <p className="text-xs text-outline">Supports high-res JPG, PNG, WEBP up to 20MB</p>
              <button
                type="button"
                onClick={() => alert("Demo Mode: File picker simulated. Pre-populated image will be used.")}
                className="mt-2 px-3 py-1.5 rounded-lg bg-surface-container-high text-xs text-primary font-medium"
              >
                Browse Files
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Pricing, Inventory & Status */}
        <div className="flex flex-col gap-6">
          {/* Card 4: Pricing */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">payments</span>
              <span>Pricing & Valuation</span>
            </h2>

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
              <label className="text-xs uppercase font-semibold text-outline">Cost Price (₹)</label>
              <input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data text-outline"
              />
            </div>

            <div className="p-3 rounded-lg bg-surface-container text-xs flex justify-between items-center text-outline">
              <span>Gross Margin</span>
              <span className="text-emerald-400 font-bold font-tabular-data">
                {Math.round(((Number(sellingPrice) - Number(costPrice)) / Number(sellingPrice)) * 100)}%
              </span>
            </div>
          </div>

          {/* Card 5: Inventory Vault */}
          <div className="p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">inventory_2</span>
              <span>Vault Allocation</span>
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Master SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Initial In-Stock Count</label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Vault Storage Locker</label>
              <select className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary">
                <option>Vault A • High Security Drawer 08</option>
                <option>Vault B • Drawer 14</option>
                <option>Vault C • Safe Deposit 01</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
