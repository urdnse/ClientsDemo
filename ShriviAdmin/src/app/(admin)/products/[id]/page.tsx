"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { MOCK_PRODUCTS, ProductItem } from "@/data/mockAdminData";

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params?.id as string;

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Rings");
  const [sku, setSku] = useState("");
  const [material, setMaterial] = useState("Pure 925 Sterling Silver");
  const [weight, setWeight] = useState("3.6");
  const [sellingPrice, setSellingPrice] = useState("1899");
  const [comparePrice, setComparePrice] = useState("3799");
  const [stock, setStock] = useState("18");
  const [status, setStatus] = useState<"Active" | "Draft" | "Low Stock" | "Archived">("Active");
  const [description, setDescription] = useState("");
  const [selectedImage, setSelectedImage] = useState<string>("/images/demo/ring-solitaire.jpg");

  useEffect(() => {
    const found = MOCK_PRODUCTS.find((p) => p.id === productId || p.sku === productId) || MOCK_PRODUCTS[1];
    if (found) {
      setProduct(found);
      setTitle(found.title);
      setCategory(found.category);
      setSku(found.sku);
      setMaterial(found.material || "925 Sterling Silver");
      setWeight(found.weightGrams ? found.weightGrams.toString() : "3.6");
      setSellingPrice(found.sellingPrice.toString());
      setComparePrice(found.compareAtPrice.toString());
      setStock(found.stock.toString());
      setStatus(found.status);
      setDescription(found.description || "Handcrafted in certified 925 sterling silver.");
      setSelectedImage(found.image || "/images/demo/ring-solitaire.jpg");
    }
  }, [productId]);

  const handleUpdate = () => {
    alert(`Product "${title}" updated successfully!`);
    router.push("/products");
  };

  if (!product) {
    return <div className="p-8 text-on-surface">Loading product details...</div>;
  }

  const galleryImages = product.gallery && product.gallery.length > 0 
    ? product.gallery 
    : [product.image, "/images/demo/cat-rings.jpg"];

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
            <span className="text-primary font-semibold">{sku}</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold">
            Edit Product
          </h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Update pricing, stock availability, specifications, and media.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold transition-all"
          >
            Back to Products
          </Link>
          <button
            type="button"
            onClick={handleUpdate}
            className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
          >
            Save Changes
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Details & Media */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* General Information */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
              <span>Product Information</span>
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Product Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-medium"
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
                <label className="text-xs uppercase font-semibold text-outline">SKU</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-semibold text-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Product Media Gallery */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">image</span>
              <span>Product Images</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Main Preview */}
              <div className="sm:col-span-2 relative h-56 rounded-xl overflow-hidden bg-surface-container border border-surface-container-high shadow-inner">
                <Image
                  src={selectedImage}
                  alt={title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 500px"
                />
              </div>

              {/* Thumbnails */}
              <div className="flex flex-row sm:flex-col gap-2.5">
                {galleryImages.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`relative w-16 h-16 sm:w-full sm:h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                      selectedImage === img
                        ? "border-primary shadow-sm"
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
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">sell</span>
              <span>Pricing & Stock</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Selling Price (₹)</label>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-bold"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Compare-at Price (₹)</label>
                <input
                  type="number"
                  value={comparePrice}
                  onChange={(e) => setComparePrice(e.target.value)}
                  className="w-full bg-surface-container text-outline text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Available Stock</label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full bg-surface-container text-emerald-400 text-sm p-2.5 rounded-lg border border-surface-container-high outline-none font-tabular-data font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Status & Specifications */}
        <div className="flex flex-col gap-6">
          {/* Status */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Status</h3>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "Active" | "Draft" | "Low Stock" | "Archived")}
              className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="Active">Active (Live in Store)</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Draft">Draft</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {/* Specifications */}
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Specifications</h3>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Material / Metal</label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none"
              />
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
          </div>

          {/* Actions */}
          <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleUpdate}
              className="w-full py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold shadow-md text-center transition-all"
            >
              Save Changes
            </button>
            <Link
              href="/products"
              className="w-full py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface text-xs text-center font-medium transition-all"
            >
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
