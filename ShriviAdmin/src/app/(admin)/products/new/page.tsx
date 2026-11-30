"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function AddProductPage() {
  const router = useRouter();

  // 10 Standard Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState(
    "Handcrafted in certified 925 sterling silver with sparkling AAA+ cubic zircons. Finished with an anti-tarnish rhodium layer ensuring lasting shine."
  );
  const [category, setCategory] = useState("Rings");
  const [images, setImages] = useState<string[]>([
    "/images/demo/ring-solitaire.jpg",
    "/images/demo/cat-rings.jpg",
    "/images/demo/prod-hover-ring1.jpg"
  ]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [sellingPrice, setSellingPrice] = useState("1899");
  const [comparePrice, setComparePrice] = useState("3799");
  const [sku, setSku] = useState("SHR-SLV-" + Math.floor(100 + Math.random() * 900));
  const [stockQuantity, setStockQuantity] = useState("25");
  const [status, setStatus] = useState<"Active" | "Draft">("Active");

  // Specifications
  const [material, setMaterial] = useState("Pure 925 Sterling Silver");
  const [weight, setWeight] = useState("3.8");
  const [dimensions, setDimensions] = useState("Adjustable Free Size");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddSampleImage = () => {
    const sampleOptions = [
      "/images/demo/necklace-pendant.jpg",
      "/images/demo/earrings-floral-stud.jpg",
      "/images/demo/bracelet-silver.jpg",
      "/images/demo/cat-sets.jpg"
    ];
    const nextImg = sampleOptions[images.length % sampleOptions.length];
    setImages([...images, nextImg]);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    if (images.length <= 1) {
      alert("At least one product image is required.");
      return;
    }
    const updated = images.filter((_, i) => i !== indexToRemove);
    setImages(updated);
    if (selectedImageIndex >= updated.length) {
      setSelectedImageIndex(0);
    }
  };

  const handleSubmit = (actionStatus: "Active" | "Draft") => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      alert(`Product "${name || "New Jewellery Item"}" successfully saved as ${actionStatus}!`);
      router.push("/products");
    }, 600);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-container-high/60 pb-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-tabular-data text-outline">
            <Link href="/products" className="hover:text-primary transition-colors">
              Products
            </Link>
            <span>/</span>
            <span className="text-primary font-semibold">Add Product</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold">
            Add New Product
          </h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Create a new jewellery product record with pricing, inventory, and images.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold transition-all"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={() => handleSubmit("Draft")}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-semibold transition-all"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSubmit("Active")}
            disabled={isSubmitting}
            className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
          >
            Publish Product
          </button>
        </div>
      </div>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Basic Info, Image Gallery, Pricing & Inventory */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* 1. General Details */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
              <span>1. Product Details</span>
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Product Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Celestial Crescent Moon & Star Ring"
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary cursor-pointer font-medium"
                >
                  <option value="Rings">Rings</option>
                  <option value="Earrings">Earrings</option>
                  <option value="Necklaces">Necklaces & Chains</option>
                  <option value="Pendants">Pendants</option>
                  <option value="Bracelets">Bracelets</option>
                  <option value="Jewellery Sets">Jewellery Sets</option>
                  <option value="Anklets">Anklets</option>
                  <option value="Men in Silver">Men in Silver</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">SKU Code *</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-semibold text-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Product Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* 2. Visual Image Gallery Section */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">image</span>
                <span>2. Product Images</span>
              </h2>
              <button
                type="button"
                onClick={handleAddSampleImage}
                className="text-xs text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">add_photo_alternate</span>
                <span>Add Image</span>
              </button>
            </div>

            {/* Gallery Layout */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Main Image Large Preview */}
              <div className="sm:col-span-2 relative h-56 rounded-xl overflow-hidden bg-surface-container border border-surface-container-high shadow-inner">
                {images[selectedImageIndex] ? (
                  <Image
                    src={images[selectedImageIndex]}
                    alt="Main Product Preview"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 500px"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-outline text-xs">
                    No image selected
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-primary-fixed uppercase font-semibold">
                  Main Photo Preview
                </span>
              </div>

              {/* Thumbnail Strip */}
              <div className="flex flex-row sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto max-h-56">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-full sm:h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all shrink-0 ${
                      selectedImageIndex === idx
                        ? "border-primary shadow-md shadow-primary/20"
                        : "border-surface-container-high opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(idx);
                      }}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 hover:bg-rose-900 text-white flex items-center justify-center text-[10px]"
                      title="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {/* Add Image Slot */}
                <button
                  type="button"
                  onClick={handleAddSampleImage}
                  className="w-16 h-16 sm:w-full sm:h-14 rounded-lg border-2 border-dashed border-surface-container-high hover:border-primary text-outline hover:text-primary flex flex-col items-center justify-center text-xs shrink-0 transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">cloud_upload</span>
                  <span className="text-[10px] hidden sm:inline">Upload</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Pricing & Stock */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">sell</span>
              <span>3. Pricing & Inventory</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Selling Price (₹) *</label>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Compare-at Price (₹)</label>
                <input
                  type="number"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  className="w-full bg-surface-container text-outline text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Stock Quantity *</label>
                <input
                  type="number"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-bold text-emerald-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Status & Specifications */}
        <div className="flex flex-col gap-6">
          {/* Status Selector */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Product Status</h3>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="productStatus"
                  checked={status === "Active"}
                  onChange={() => setStatus("Active")}
                  className="accent-primary"
                />
                <span className="text-emerald-400">Active (Visible in Store)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="productStatus"
                  checked={status === "Draft"}
                  onChange={() => setStatus("Draft")}
                  className="accent-primary"
                />
                <span className="text-outline">Draft (Hidden from Catalog)</span>
              </label>
            </div>
          </div>

          {/* Specifications */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Specifications</h3>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Material & Purity</label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
              >
                <option value="Pure 925 Sterling Silver">Pure 925 Sterling Silver</option>
                <option value="18K Gold Plated on 925 Silver">18K Gold Plated on 925 Silver</option>
                <option value="18K Rose Gold Plated on 925 Silver">18K Rose Gold Plated on 925 Silver</option>
                <option value="Heavy Oxidised 925 Silver">Heavy Oxidised 925 Silver</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Weight (Grams)</label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Dimensions / Sizing</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none"
              />
            </div>
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => handleSubmit(status)}
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold shadow-md text-center transition-all"
            >
              Save & Complete
            </button>
            <Link
              href="/products"
              className="w-full py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface text-xs text-center font-medium transition-all"
            >
              Discard Changes
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
