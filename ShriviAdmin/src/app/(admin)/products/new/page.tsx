"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  adminApi,
  type AdminCategory,
  type AdminProductStatus,
  type AdminSilverPricePreview,
  type AdminSilverRateConfig,
} from "@/lib/api-client";
import { isSafeAdminImageUrl } from "@/lib/admin-formatters";
import { formatSilverRateUnit } from "@/lib/silver-pricing";
import CloudinaryImageUpload from "@/components/uploads/CloudinaryImageUpload";

export default function AddProductPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState(
    "Handcrafted in certified 925 sterling silver with sparkling AAA+ cubic zircons. Finished with an anti-tarnish rhodium layer ensuring lasting shine."
  );
  const [category, setCategory] = useState("rings");
  const [collection, setCollection] = useState("");
  const [badge, setBadge] = useState("");
  const [images, setImages] = useState<string[]>(["/images/demo/ring-solitaire.jpg"]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [sellingPrice, setSellingPrice] = useState("1899");
  const [comparePrice, setComparePrice] = useState("2999");
  const [matchSilverPrice, setMatchSilverPrice] = useState(false);
  const [silverRate, setSilverRate] = useState<AdminSilverRateConfig | null>(null);
  const [referenceSilverRate, setReferenceSilverRate] = useState("");
  const [pricePreview, setPricePreview] = useState<AdminSilverPricePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sku, setSku] = useState("");
  const [stockQuantity, setStockQuantity] = useState("15");
  const [status, setStatus] = useState<AdminProductStatus>("active");
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestseller, setIsBestseller] = useState(false);

  const [metal, setMetal] = useState("Pure 925 Sterling Silver");
  const [purity, setPurity] = useState("92.5% Silver");
  const [plating, setPlating] = useState("Rhodium Anti-Tarnish");
  const [weight, setWeight] = useState("3.8g");
  const [stone, setStone] = useState("AAA+ Cubic Zirconia");
  const [hallmark, setHallmark] = useState("BIS 925 Stamped");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const [catRes, rateRes] = await Promise.all([
        adminApi.categories.list(),
        adminApi.silverRate.get(),
      ]);
      if (catRes.success && catRes.data && catRes.data.length > 0) {
        setCategories(catRes.data);
        setCategory(catRes.data[0].slug);
      }
      if (rateRes.success) {
        setSilverRate(rateRes.data ?? null);
        if (rateRes.data?.rate) {
          setReferenceSilverRate(String(rateRes.data.rate));
        }
      }
    })();
  }, []);

  useEffect(() => {
    if (!matchSilverPrice) {
      setPricePreview(null);
      setPreviewLoading(false);
      return;
    }
    const baseNum = Number(sellingPrice);
    if (!Number.isFinite(baseNum) || baseNum <= 0) {
      setPricePreview(null);
      return;
    }
    const parsedRef = referenceSilverRate.trim() ? Number(referenceSilverRate) : null;

    let active = true;
    setPreviewLoading(true);
    const timer = setTimeout(() => {
      void adminApi.silverRate
        .preview({
          defaultPrice: Math.round(baseNum),
          matchSilverPrice: true,
          referenceSilverRate: parsedRef && Number.isFinite(parsedRef) && parsedRef > 0 ? parsedRef : null,
        })
        .then((res) => {
          if (!active) return;
          setPreviewLoading(false);
          if (res.success && res.data) {
            setPricePreview(res.data);
          } else {
            setPricePreview(null);
          }
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [matchSilverPrice, sellingPrice, referenceSilverRate]);

  const handleAddImageUrl = () => {
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    if (!isSafeAdminImageUrl(trimmed)) {
      setError(
        "Image URL must be a Cloudinary URL (https://res.cloudinary.com/...) or /images/... path."
      );
      return;
    }
    setError(null);
    setImages((prev) => {
      const next = prev.includes(trimmed) ? prev : [...prev, trimmed];
      setSelectedImageIndex(next.indexOf(trimmed));
      return next;
    });
    setCustomImageUrl("");
  };

  const handleUploadedImage = (verifiedUrl: string) => {
    setError(null);
    setImages((prev) => {
      const next = prev.includes(verifiedUrl) ? prev : [...prev, verifiedUrl];
      setSelectedImageIndex(next.indexOf(verifiedUrl));
      return next;
    });
  };

  const handleRemoveImage = (indexToRemove: number) => {
    if (images.length <= 1) {
      setError("At least one product image is required.");
      return;
    }
    const updated = images.filter((_, i) => i !== indexToRemove);
    setImages(updated);
    if (selectedImageIndex >= updated.length) {
      setSelectedImageIndex(0);
    }
  };

  const handleSubmit = async (actionStatus: AdminProductStatus) => {
    const trimmedName = name.trim();
    const numericPrice = Number(sellingPrice);
    const numericOriginal = comparePrice.trim() ? Number(comparePrice) : undefined;
    const numericStock = Number(stockQuantity);

    if (!trimmedName || trimmedName.length < 2) {
      setError("Product name must be at least 2 characters.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Selling price must be a positive number.");
      return;
    }
    if (numericOriginal !== undefined && (!Number.isFinite(numericOriginal) || numericOriginal < numericPrice)) {
      setError("Compare-at price must be greater than or equal to selling price.");
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }

    const numericReferenceRate = referenceSilverRate.trim()
      ? Number(referenceSilverRate)
      : silverRate?.rate;
    if (matchSilverPrice && (!numericReferenceRate || !Number.isFinite(numericReferenceRate) || numericReferenceRate <= 0)) {
      setError(
        "Configure the current silver market rate in Store Settings before enabling Match Silver Market Price."
      );
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const primaryImage = images[selectedImageIndex] || images[0];
    const secondaryImage = images.find((_, idx) => idx !== selectedImageIndex);

    const res = await adminApi.products.create({
      name: trimmedName,
      slug: slug.trim() || undefined,
      category,
      collection: collection.trim() || undefined,
      badge: badge.trim() || undefined,
      price: Math.round(numericPrice),
      originalPrice: numericOriginal !== undefined ? Math.round(numericOriginal) : undefined,
      matchSilverPrice,
      referenceSilverRate: matchSilverPrice ? numericReferenceRate : null,
      stock: numericStock,
      sku: sku.trim() || undefined,
      image: primaryImage,
      secondaryImage,
      gallery: images,
      description: description.trim(),
      status: actionStatus,
      isNewArrival,
      isBestseller,
      specifications: {
        metal: metal.trim(),
        purity: purity.trim(),
        plating: plating.trim(),
        weight: weight.trim(),
        stone: stone.trim(),
        hallmark: hallmark.trim(),
      },
    });

    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || "Unable to create product.");
      return;
    }

    router.push("/products");
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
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
            Create a new product persisted to PostgreSQL and synced with its category.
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
            onClick={() => void handleSubmit("draft")}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright disabled:opacity-50 text-xs text-primary font-semibold transition-all"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit("active")}
            disabled={isSubmitting}
            className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-xs text-primary-fixed font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
          >
            {isSubmitting ? "Saving..." : "Publish Product"}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
              <span>1. Product Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Product Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Celestial Crescent Moon Ring"
                  className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">URL Slug (optional)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated if blank"
                  className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary cursor-pointer font-medium"
                >
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="rings">Rings</option>
                      <option value="earrings">Earrings</option>
                      <option value="necklaces">Necklaces</option>
                      <option value="bracelets">Bracelets</option>
                    </>
                  )}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">SKU Code (optional)</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. SHR-SLV-105 (auto if blank)"
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data font-semibold text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Collection (optional)</label>
                <input
                  type="text"
                  value={collection}
                  onChange={(e) => setCollection(e.target.value)}
                  placeholder="e.g. bridal-edit"
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Badge (optional)</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. New, Limited"
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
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

          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">image</span>
              <span>2. Product Images</span>
            </h2>

            <CloudinaryImageUpload
              folder="shrivi/products"
              multiple
              label="Upload product photos directly to Cloudinary (JPEG, PNG, WebP • Max 5 MB)"
              onUploaded={handleUploadedImage}
            />

            <div className="flex gap-2">
              <input
                type="text"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Or paste https://res.cloudinary.com/... or /images/demo/..."
                className="flex-1 bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-semibold shrink-0"
              >
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 relative h-56 rounded-xl overflow-hidden bg-surface-container border border-surface-container-high shadow-inner">
                {images[selectedImageIndex] ? (
                  <img
                    src={images[selectedImageIndex]}
                    alt="Main Product Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-outline text-xs">
                    No image selected
                  </div>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-primary-fixed uppercase font-semibold">
                  Primary Image
                </span>
              </div>

              <div className="flex flex-row sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto max-h-56">
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-full sm:h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all shrink-0 ${
                      selectedImageIndex === idx
                        ? "border-primary shadow-md shadow-primary/20"
                        : "border-surface-container-high opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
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
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">sell</span>
              <span>3. Pricing & Inventory</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">
                  {matchSilverPrice ? "Default Selling Price (₹) *" : "Selling Price (₹) *"}
                </label>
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

            <div className="pt-3 border-t border-surface-container-high/50 flex flex-col gap-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-on-surface">
                    Match Silver Market Price
                  </span>
                  <span className="text-[11px] text-outline">
                    Adjust selling price dynamically from this default price when market silver rates change.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={matchSilverPrice}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setMatchSilverPrice(checked);
                    if (checked && !referenceSilverRate && silverRate?.rate) {
                      setReferenceSilverRate(String(silverRate.rate));
                    }
                  }}
                  className="w-4 h-4 accent-primary shrink-0"
                />
              </label>

              {matchSilverPrice && (() => {
                const effectiveRefRate = referenceSilverRate || (silverRate ? String(silverRate.rate) : "");
                return (
                  <div className="p-3.5 rounded-lg bg-surface-container border border-primary/25 flex flex-col gap-2 text-xs">
                    {!silverRate ? (
                      <div className="text-amber-300 flex items-center justify-between gap-2">
                        <span>No silver market rate configured yet.</span>
                        <Link href="/settings" className="underline font-semibold text-primary">
                          Configure in Settings →
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <div className="text-[10px] uppercase text-outline">Stored Reference Rate</div>
                            <div className="font-tabular-data font-semibold text-on-surface mt-0.5">
                              ₹{Number(effectiveRefRate).toLocaleString("en-IN")} ({formatSilverRateUnit(silverRate.unit)})
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-outline">Current Market Rate</div>
                            <div className="font-tabular-data font-semibold text-on-surface mt-0.5">
                              ₹{silverRate.rate.toLocaleString("en-IN")} ({silverRate.purity})
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-outline">Calculated Selling Price Preview</div>
                            <div className="font-tabular-data font-bold text-primary mt-0.5">
                              {previewLoading
                                ? "Calculating..."
                                : pricePreview
                                ? `₹${pricePreview.sellingPrice.toLocaleString("en-IN")}`
                                : "—"}
                            </div>
                          </div>
                        </div>
                        {pricePreview?.explanation && (
                          <div className="text-[11px] text-on-surface-variant pt-1 border-t border-surface-container-high/50">
                            {pricePreview.explanation}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Visibility & Flags</h3>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="productStatus"
                  checked={status === "active"}
                  onChange={() => setStatus("active")}
                  className="accent-primary"
                />
                <span className="text-emerald-400">Active (Visible in Store)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="productStatus"
                  checked={status === "draft"}
                  onChange={() => setStatus("draft")}
                  className="accent-primary"
                />
                <span className="text-outline">Draft (Hidden from Catalog)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-2 border-t border-surface-container-high/50">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="accent-primary"
                />
                <span className="text-on-surface">New Arrival</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="accent-primary"
                />
                <span className="text-on-surface">Bestseller</span>
              </label>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Specifications</h3>

            {(
              [
                ["Metal", metal, setMetal],
                ["Purity", purity, setPurity],
                ["Plating", plating, setPlating],
                ["Weight", weight, setWeight],
                ["Stone", stone, setStone],
                ["Hallmark", hallmark, setHallmark],
              ] as Array<[string, string, (v: string) => void]>
            ).map(([label, val, setter]) => (
              <div key={label} className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-semibold text-outline">{label}</label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setter(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none"
                />
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleSubmit(status)}
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold shadow-md text-center transition-all"
            >
              {isSubmitting ? "Creating Product..." : "Save Product"}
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
