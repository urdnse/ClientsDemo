"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  adminApi,
  type AdminCategory,
  type AdminProduct,
  type AdminProductStatus,
  type AdminSilverPricePreview,
  type AdminSilverRateConfig,
} from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { isSafeAdminImageUrl } from "@/lib/admin-formatters";
import { formatSilverRateUnit } from "@/lib/silver-pricing";
import CloudinaryImageUpload from "@/components/uploads/CloudinaryImageUpload";

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const { can } = useAdminAuth();
  const productId = params?.id as string;

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [sku, setSku] = useState("");
  const [collection, setCollection] = useState("");
  const [badge, setBadge] = useState("");
  const [metal, setMetal] = useState("");
  const [purity, setPurity] = useState("");
  const [plating, setPlating] = useState("");
  const [weight, setWeight] = useState("");
  const [stone, setStone] = useState("");
  const [hallmark, setHallmark] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [comparePrice, setComparePrice] = useState("");
  const [matchSilverPrice, setMatchSilverPrice] = useState(false);
  const [referenceSilverRate, setReferenceSilverRate] = useState("");
  const [silverRate, setSilverRate] = useState<AdminSilverRateConfig | null>(null);
  const [pricePreview, setPricePreview] = useState<AdminSilverPricePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [stock, setStock] = useState("");
  const [status, setStatus] = useState<AdminProductStatus>("active");
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [description, setDescription] = useState("");
  const [gallery, setGallery] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [newImageUrl, setNewImageUrl] = useState("");

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [prodRes, catRes, rateRes] = await Promise.all([
      adminApi.products.get(productId),
      adminApi.categories.list(),
      adminApi.silverRate.get(),
    ]);
    if (catRes.success && catRes.data) {
      setCategories(catRes.data);
    }
    if (rateRes.success) {
      setSilverRate(rateRes.data ?? null);
    }
    if (!prodRes.success || !prodRes.data) {
      setError(prodRes.error || "Unable to load product details.");
      setLoading(false);
      return;
    }

    const found = prodRes.data;
    setProduct(found);
    setName(found.name);
    setSlug(found.slug);
    setCategory(found.category);
    setSku(found.sku);
    setCollection(found.collection || "");
    setBadge(found.badge || "");
    setMetal(found.specifications?.metal || "");
    setPurity(found.specifications?.purity || "");
    setPlating(found.specifications?.plating || "");
    setWeight(found.specifications?.weight || "");
    setStone(found.specifications?.stone || "");
    setHallmark(found.specifications?.hallmark || "");
    setSellingPrice(String(found.defaultPrice ?? found.price));
    setComparePrice(String(found.originalPrice));
    setMatchSilverPrice(Boolean(found.matchSilverPrice));
    setReferenceSilverRate(
      found.referenceSilverRate !== null && found.referenceSilverRate !== undefined
        ? String(found.referenceSilverRate)
        : ""
    );
    setStock(String(found.stock));
    setStatus(found.status);
    setIsNewArrival(Boolean(found.isNewArrival));
    setIsBestseller(Boolean(found.isBestseller));
    setDescription(found.description || "");
    const initialGallery =
      found.gallery && found.gallery.length > 0
        ? found.gallery
        : [found.image || "/images/demo/ring-solitaire.jpg"];
    setGallery(initialGallery);
    setSelectedImage(found.image || initialGallery[0]);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    if (loading || !matchSilverPrice) {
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
  }, [loading, matchSilverPrice, sellingPrice, referenceSilverRate]);

  const handleAddGalleryUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!isSafeAdminImageUrl(trimmed)) {
      setError(
        "Image URL must be a Cloudinary URL (https://res.cloudinary.com/...) or /images/... path."
      );
      return;
    }
    setError(null);
    setGallery((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setSelectedImage(trimmed);
    setNewImageUrl("");
  };

  const handleUploadedImage = (verifiedUrl: string) => {
    setError(null);
    setGallery((prev) => (prev.includes(verifiedUrl) ? prev : [...prev, verifiedUrl]));
    setSelectedImage(verifiedUrl);
  };

  const handleRemoveGalleryImage = (indexToRemove: number) => {
    if (gallery.length <= 1) {
      setError("At least one product image is required.");
      return;
    }
    const removedUrl = gallery[indexToRemove];
    const updated = gallery.filter((_, i) => i !== indexToRemove);
    setGallery(updated);
    if (selectedImage === removedUrl) {
      setSelectedImage(updated[0]);
    }
  };

  const handleUpdate = async () => {
    if (!product) return;
    const numericPrice = Number(sellingPrice);
    const numericOriginal = comparePrice.trim() ? Number(comparePrice) : undefined;
    const numericStock = Number(stock);

    if (!name.trim() || name.trim().length < 2) {
      setError("Product name must be at least 2 characters.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Selling price must be positive.");
      return;
    }
    if (numericOriginal !== undefined && (!Number.isFinite(numericOriginal) || numericOriginal < numericPrice)) {
      setError("Compare-at price must be greater than or equal to selling price.");
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setError("Stock must be a non-negative integer.");
      return;
    }

    const numericReferenceRate = referenceSilverRate.trim()
      ? Number(referenceSilverRate)
      : silverRate?.rate;
    if (
      matchSilverPrice &&
      (!numericReferenceRate || !Number.isFinite(numericReferenceRate) || numericReferenceRate <= 0)
    ) {
      setError(
        "Configure the current silver market rate in Store Settings before enabling Match Silver Market Price."
      );
      return;
    }

    setSaving(true);
    setError(null);
    const res = await adminApi.products.update(product.id, {
      name: name.trim(),
      slug: slug.trim(),
      category,
      sku: sku.trim(),
      collection: collection.trim() || undefined,
      badge: badge.trim() || undefined,
      price: Math.round(numericPrice),
      originalPrice: numericOriginal !== undefined ? Math.round(numericOriginal) : undefined,
      matchSilverPrice,
      referenceSilverRate: matchSilverPrice ? numericReferenceRate : product.referenceSilverRate ?? null,
      stock: numericStock,
      status,
      isNewArrival,
      isBestseller,
      description: description.trim(),
      image: selectedImage || gallery[0],
      gallery,
      specifications: {
        ...(product.specifications?.seoTitle
          ? { seoTitle: product.specifications.seoTitle }
          : {}),
        ...(product.specifications?.seoDescription
          ? { seoDescription: product.specifications.seoDescription }
          : {}),
        ...(product.specifications?.verificationNotes
          ? { verificationNotes: product.specifications.verificationNotes }
          : {}),
        metal: metal.trim(),
        purity: purity.trim(),
        plating: plating.trim(),
        weight: weight.trim(),
        stone: stone.trim(),
        hallmark: hallmark.trim(),
      },
    });
    setSaving(false);

    if (!res.success) {
      setError(res.error || "Unable to save changes.");
      return;
    }

    router.push("/products");
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!confirm(`Delete or archive "${product.name}"?`)) return;
    setSaving(true);
    setError(null);
    const res = await adminApi.products.delete(product.id);
    setSaving(false);
    if (!res.success) {
      setError(res.error || "Unable to delete product.");
      return;
    }
    router.push("/products");
  };

  if (loading) {
    return <div className="p-8 text-xs text-outline">Loading product details...</div>;
  }

  if (!product) {
    return (
      <div className="p-8 max-w-xl flex flex-col gap-3">
        <div role="alert" className="p-4 rounded-xl bg-error-container/30 border border-error/50 text-error text-xs">
          {error || "Product not found."}
        </div>
        <Link href="/products" className="text-xs text-primary font-semibold hover:underline">
          ← Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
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
            Update pricing, stock availability, category link, and specifications.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold transition-all"
          >
            Back to Products
          </Link>
          {can("products:write") && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleUpdate()}
              className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-xs text-primary-fixed font-bold shadow-md shadow-secondary-container/30 transition-all border border-primary/20"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl p-4 bg-error-container/30 border border-error/50 text-error text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">edit_note</span>
              <span>Product Information</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Product Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-3 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-medium"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                  {!categories.some((c) => c.slug === category) && category && (
                    <option value={category}>{category}</option>
                  )}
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
                <label className="text-xs uppercase font-semibold text-outline">Badge</label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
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

          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">image</span>
              <span>Product Images</span>
            </h2>

            {can("products:write") && (
              <CloudinaryImageUpload
                folder="shrivi/products"
                multiple
                label="Upload product photos directly to Cloudinary (JPEG, PNG, WebP • Max 5 MB)"
                onUploaded={handleUploadedImage}
              />
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste https://res.cloudinary.com/... or /images/..."
                className="flex-1 bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={handleAddGalleryUrl}
                className="px-3.5 py-2 rounded-lg bg-surface-container-high hover:bg-surface-bright text-xs text-primary font-semibold shrink-0"
              >
                Add URL
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 relative h-56 rounded-xl overflow-hidden bg-surface-container border border-surface-container-high shadow-inner">
                <img
                  src={selectedImage || "/images/demo/ring-solitaire.jpg"}
                  alt={name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-primary-fixed uppercase font-semibold">
                  Primary Image
                </span>
              </div>

              <div className="flex flex-row sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto max-h-56">
                {gallery.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    onClick={() => setSelectedImage(img)}
                    className={`relative w-16 h-16 sm:w-full sm:h-16 rounded-lg overflow-hidden cursor-pointer border-2 transition-all shrink-0 ${
                      selectedImage === img
                        ? "border-primary shadow-sm"
                        : "border-surface-container-high opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    {can("products:write") && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveGalleryImage(idx);
                        }}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 hover:bg-rose-900 text-white flex items-center justify-center text-[10px]"
                        title="Remove image"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-4">
            <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">sell</span>
              <span>Pricing & Stock</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-semibold text-outline">
                  {matchSilverPrice ? "Default Selling Price (₹)" : "Selling Price (₹)"}
                </label>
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

            <div className="pt-3 border-t border-surface-container-high/50 flex flex-col gap-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-on-surface">
                    Match Silver Market Price
                  </span>
                  <span className="text-[11px] text-outline">
                    Adjust selling price dynamically from the stored default price when market silver rates change.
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
                    {!silverRate && !effectiveRefRate ? (
                      <div className="text-amber-300 flex items-center justify-between gap-2">
                        <span>No silver market rate configured yet.</span>
                        <Link href="/settings" className="underline font-semibold text-primary">
                          Configure in Settings →
                        </Link>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                          <div>
                            <div className="text-[10px] uppercase text-outline">Stored Reference Rate</div>
                            <div className="font-tabular-data font-semibold text-on-surface mt-0.5 flex flex-wrap items-center gap-2">
                              <span>
                                {effectiveRefRate
                                  ? `₹${Number(effectiveRefRate).toLocaleString("en-IN")}`
                                  : "Unset"}
                              </span>
                              {silverRate && effectiveRefRate !== String(silverRate.rate) && can("products:write") && (
                                <button
                                  type="button"
                                  onClick={() => setReferenceSilverRate(String(silverRate.rate))}
                                  className="text-[10px] text-primary hover:underline font-semibold"
                                >
                                  Re-anchor to ₹{silverRate.rate.toLocaleString("en-IN")}
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-outline">Current Market Rate</div>
                            <div className="font-tabular-data font-semibold text-on-surface mt-0.5">
                              {silverRate
                                ? `₹${silverRate.rate.toLocaleString("en-IN")} (${formatSilverRateUnit(silverRate.unit)})`
                                : "Unavailable (using default price)"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-outline">Calculated Selling Price Preview</div>
                            <div className="font-tabular-data font-bold text-primary mt-0.5">
                              {previewLoading
                                ? "Calculating..."
                                : pricePreview
                                ? `₹${pricePreview.sellingPrice.toLocaleString("en-IN")}${
                                    pricePreview.dynamicPriceApplied ? "" : " (Default)"
                                  }`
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
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">Status & Flags</h3>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AdminProductStatus)}
              className="w-full bg-surface-container text-on-surface text-xs font-semibold p-2.5 rounded-lg border border-surface-container-high outline-none cursor-pointer"
            >
              <option value="active">Active (Live in Store)</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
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
            {can("products:write") && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleUpdate()}
                className="w-full py-2.5 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold shadow-md text-center transition-all"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            )}
            {can("products:delete") && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="w-full py-2 rounded-lg bg-error-container/30 hover:bg-error-container/50 text-error text-xs font-semibold text-center transition-all"
              >
                Delete / Archive Product
              </button>
            )}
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
