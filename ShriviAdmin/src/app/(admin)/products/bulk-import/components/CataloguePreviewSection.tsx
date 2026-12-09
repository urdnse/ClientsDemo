"use client";

import React, { useMemo, useState } from "react";
import {
  type AdminBulkImportAsset,
  type AdminBulkImportBatchDetail,
  type AdminBulkImportItem,
  type AdminBulkImportItemUpdateInput,
} from "@/lib/api-client";
import { formatInr } from "@/lib/admin-formatters";

type FilterTab =
  | "all"
  | "valid"
  | "errors"
  | "missing_images"
  | "duplicate_skus"
  | "ambiguous"
  | "skipped"
  | "imported"
  | "failed";

interface CataloguePreviewSectionProps {
  detail: AdminBulkImportBatchDetail;
  busyItemId: string | null;
  locked: boolean;
  onToggleSkip: (item: AdminBulkImportItem) => Promise<void>;
  onUpdateItem: (
    itemId: string,
    patch: AdminBulkImportItemUpdateInput
  ) => Promise<boolean>;
}

const ITEM_STATUS_CLASSES: Record<string, string> = {
  READY: "bg-emerald-950/60 text-emerald-300 border-emerald-500/40",
  INVALID: "bg-rose-950/60 text-rose-300 border-rose-500/40",
  SKIPPED: "bg-surface-container-high text-outline border-outline/30",
  IMPORTED: "bg-primary/15 text-primary border-primary/40",
  FAILED: "bg-rose-950/70 text-rose-300 border-rose-500/50",
  PENDING: "bg-amber-950/60 text-amber-300 border-amber-500/40",
  UPLOADING_IMAGES: "bg-amber-950/60 text-amber-300 border-amber-500/40",
};

const MATCH_CONFIDENCE_LABELS: Record<string, string> = {
  EXPLICIT_FILENAME: "Exact File",
  IMAGE_INDEX: "Index Match",
  EXACT_SKU: "SKU Match",
  AMBIGUOUS: "Needs Selection",
  MANUAL: "Manual",
  NONE: "Unmatched",
};

function resolveAssetSrc(asset: AdminBulkImportAsset | undefined): string | null {
  if (!asset) return null;
  if (asset.cloudinaryUrl && asset.cloudinaryUrl.startsWith("https://")) {
    return asset.cloudinaryUrl;
  }
  if (asset.previewUrl) {
    return asset.previewUrl;
  }
  return `/api/admin/bulk-import/batches/${encodeURIComponent(asset.batchId)}/assets/${encodeURIComponent(asset.id)}`;
}

export default function CataloguePreviewSection({
  detail,
  busyItemId,
  locked,
  onToggleSkip,
  onUpdateItem,
}: CataloguePreviewSectionProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingItem, setEditingItem] = useState<AdminBulkImportItem | null>(null);

  // Drawer form state
  const [draftSku, setDraftSku] = useState("");
  const [draftName, setDraftName] = useState("");
  const [draftCategory, setDraftCategory] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftPrice, setDraftPrice] = useState("");
  const [draftSeoTitle, setDraftSeoTitle] = useState("");
  const [draftSeoDescription, setDraftSeoDescription] = useState("");
  const [draftVerificationNotes, setDraftVerificationNotes] = useState("");
  const [draftMainAssetId, setDraftMainAssetId] = useState<string | null>(null);
  const [draftGalleryIds, setDraftGalleryIds] = useState<string[]>([]);
  const [draftAllowUpdate, setDraftAllowUpdate] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [drawerSaving, setDrawerSaving] = useState(false);

  const assetById = useMemo(
    () => new Map(detail.assets.map((asset) => [asset.id, asset])),
    [detail.assets]
  );

  const validAssets = useMemo(
    () => detail.assets.filter((asset) => !asset.isExcluded),
    [detail.assets]
  );
  const excludedAssets = useMemo(
    () => detail.assets.filter((asset) => asset.isExcluded),
    [detail.assets]
  );

  const skuCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of detail.items) {
      if (item.skip) continue;
      const key = item.sku.trim().toUpperCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [detail.items]);

  const tabCounts = useMemo(() => {
    let valid = 0;
    let errors = 0;
    let missingImages = 0;
    let duplicateSkus = 0;
    let ambiguous = 0;
    let skipped = 0;
    let imported = 0;
    let failed = 0;

    for (const item of detail.items) {
      if (item.status === "READY") valid += 1;
      if (item.status === "INVALID" || item.validationErrors.length > 0) errors += 1;
      if (!item.matchedMainAssetId && !item.skip) missingImages += 1;
      if ((skuCounts.get(item.sku.trim().toUpperCase()) ?? 0) > 1 && !item.skip) {
        duplicateSkus += 1;
      }
      if (item.matchConfidence === "AMBIGUOUS" && item.candidateAssetIds.length > 1) {
        ambiguous += 1;
      }
      if (item.skip || item.status === "SKIPPED") skipped += 1;
      if (item.status === "IMPORTED") imported += 1;
      if (item.status === "FAILED") failed += 1;
    }

    return {
      all: detail.items.length,
      valid,
      errors,
      missing_images: missingImages,
      duplicate_skus: duplicateSkus,
      ambiguous,
      skipped,
      imported,
      failed,
    };
  }, [detail.items, skuCounts]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return detail.items.filter((item) => {
      if (q) {
        const hay = `${item.sku} ${item.name} ${item.categoryInput} ${item.categorySlug ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      switch (filterTab) {
        case "valid":
          return item.status === "READY";
        case "errors":
          return item.status === "INVALID" || item.validationErrors.length > 0;
        case "missing_images":
          return !item.matchedMainAssetId && !item.skip;
        case "duplicate_skus":
          return (skuCounts.get(item.sku.trim().toUpperCase()) ?? 0) > 1 && !item.skip;
        case "ambiguous":
          return item.matchConfidence === "AMBIGUOUS" && item.candidateAssetIds.length > 1;
        case "skipped":
          return item.skip || item.status === "SKIPPED";
        case "imported":
          return item.status === "IMPORTED";
        case "failed":
          return item.status === "FAILED";
        default:
          return true;
      }
    });
  }, [detail.items, filterTab, searchQuery, skuCounts]);

  const openEditDrawer = (item: AdminBulkImportItem) => {
    setEditingItem(item);
    setDraftSku(item.sku);
    setDraftName(item.name);
    setDraftCategory(item.categorySlug || item.categoryInput);
    setDraftDescription(item.description);
    setDraftPrice(item.price !== null ? String(item.price) : "");
    setDraftSeoTitle(item.seoTitle ?? "");
    setDraftSeoDescription(item.seoDescription ?? "");
    setDraftVerificationNotes(item.verificationNotes ?? "");
    setDraftMainAssetId(item.matchedMainAssetId);
    setDraftGalleryIds(item.matchedGalleryIds);
    setDraftAllowUpdate(item.allowUpdateExisting);
    setDrawerError(null);
  };

  const toggleGalleryAsset = (assetId: string) => {
    if (assetId === draftMainAssetId) return;
    setDraftGalleryIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );
  };

  const selectMainAsset = (assetId: string) => {
    setDraftMainAssetId(assetId);
    setDraftGalleryIds((prev) => prev.filter((id) => id !== assetId));
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const trimmedPrice = draftPrice.trim();
    let parsedPrice: number | null = null;
    if (trimmedPrice.length > 0) {
      const n = Number(trimmedPrice);
      if (!Number.isFinite(n) || n <= 0) {
        setDrawerError("Selling price must be a positive number in INR.");
        return;
      }
      parsedPrice = Math.round(n);
    }

    setDrawerSaving(true);
    setDrawerError(null);
    const ok = await onUpdateItem(editingItem.id, {
      sku: draftSku.trim(),
      name: draftName.trim(),
      category: draftCategory.trim(),
      description: draftDescription.trim(),
      price: parsedPrice,
      seoTitle: draftSeoTitle.trim() || null,
      seoDescription: draftSeoDescription.trim() || null,
      verificationNotes: draftVerificationNotes.trim() || null,
      matchedMainAssetId: draftMainAssetId,
      matchedGalleryIds: draftGalleryIds.filter((id) => id !== draftMainAssetId),
      allowUpdateExisting: draftAllowUpdate,
    });
    setDrawerSaving(false);

    if (ok) {
      setEditingItem(null);
    } else {
      setDrawerError("Unable to save row changes. Check inputs and try again.");
    }
  };

  const orderedPickerAssets = useMemo(() => {
    if (!editingItem) return validAssets;
    const candidateSet = new Set(editingItem.candidateAssetIds);
    return [...validAssets].sort((a, b) => {
      const aCand = candidateSet.has(a.id) ? 0 : 1;
      const bCand = candidateSet.has(b.id) ? 0 : 1;
      if (aCand !== bCand) return aCand - bCand;
      return (a.imageIndex ?? 9999) - (b.imageIndex ?? 9999);
    });
  }, [editingItem, validAssets]);

  const filterButtons: Array<{ key: FilterTab; label: string }> = [
    { key: "all", label: `All (${tabCounts.all})` },
    { key: "valid", label: `Ready (${tabCounts.valid})` },
    { key: "errors", label: `Errors (${tabCounts.errors})` },
    { key: "missing_images", label: `Missing Images (${tabCounts.missing_images})` },
    { key: "duplicate_skus", label: `Duplicate SKUs (${tabCounts.duplicate_skus})` },
    { key: "ambiguous", label: `Needs Selection (${tabCounts.ambiguous})` },
    { key: "skipped", label: `Skipped (${tabCounts.skipped})` },
    ...(tabCounts.imported > 0 ? [{ key: "imported" as const, label: `Imported (${tabCounts.imported})` }] : []),
    ...(tabCounts.failed > 0 ? [{ key: "failed" as const, label: `Failed (${tabCounts.failed})` }] : []),
  ];

  return (
    <div className="rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 overflow-hidden shadow-lg">
      {/* Toolbar & Filters */}
      <div className="p-4 border-b border-surface-container-high/60 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
              Catalogue Preview &amp; Validation
            </h3>
            <p className="text-xs text-on-surface-variant">
              Inspect matched images, fix prices or categories inline, resolve ambiguous multi-matches, or skip rows before importing as drafts.
            </p>
          </div>
          <div className="relative w-full lg:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by SKU, name, category..."
              className="w-full bg-surface-container text-on-surface placeholder:text-outline text-xs pl-9 pr-3 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setFilterTab(btn.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                filterTab === btn.key
                  ? "bg-primary text-on-primary border-primary shadow-sm"
                  : "bg-surface-container text-on-surface-variant border-surface-container-high hover:text-on-surface"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Preview Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[960px]">
          <thead>
            <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 font-label-md text-[11px] uppercase tracking-wider">
              <th className="py-3 px-4">Row</th>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Selling Price</th>
              <th className="py-3 px-4">Matched Images</th>
              <th className="py-3 px-4">Validation</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high/40 text-xs">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-outline">
                  No rows match the selected filter.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const mainAsset = item.matchedMainAssetId
                  ? assetById.get(item.matchedMainAssetId)
                  : undefined;
                const mainSrc = resolveAssetSrc(mainAsset);
                const statusBadgeClass =
                  ITEM_STATUS_CLASSES[item.status] ||
                  "bg-surface-container text-on-surface-variant border-surface-container-high";
                const confidenceLabel =
                  MATCH_CONFIDENCE_LABELS[item.matchConfidence ?? "NONE"] ||
                  item.matchConfidence ||
                  "Unmatched";

                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-surface-container-high/25 transition-colors ${
                      item.skip ? "opacity-55" : ""
                    }`}
                  >
                    <td className="py-3 px-4 font-tabular-data text-outline">
                      #{item.rowNumber}
                    </td>

                    <td className="py-3 px-4 max-w-[270px]">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-surface-container-high border border-primary/20 overflow-hidden shrink-0 flex items-center justify-center">
                          {mainSrc ? (
                            <img
                              src={mainSrc}
                              alt={item.name || item.sku}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="material-symbols-outlined text-[18px] text-rose-400">
                              image_not_supported
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex flex-col gap-0.5">
                          <span className="font-semibold text-on-surface truncate">
                            {item.name || <em className="text-rose-400">Missing name</em>}
                          </span>
                          <span className="text-[11px] text-outline truncate">
                            {item.seoTitle ? `SEO: ${item.seoTitle}` : "No SEO title"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-tabular-data font-semibold text-primary">
                      <div>{item.sku || <span className="text-rose-400">MISSING</span>}</div>
                      {item.existingProductId && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/30 text-[10px]">
                          {item.allowUpdateExisting || detail.batch.importMode === "CREATE_OR_UPDATE"
                            ? "Will update"
                            : "Exists in DB"}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {item.categorySlug ? (
                        <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface border border-surface-container-high font-medium">
                          {item.categorySlug}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-500/40">
                          {item.categoryInput || "Missing"}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-tabular-data font-bold text-on-surface">
                      {item.price !== null && item.price > 0 ? (
                        formatInr(item.price)
                      ) : (
                        <span className="text-rose-400 font-semibold">Needs Price</span>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-[220px]">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              item.matchConfidence === "AMBIGUOUS"
                                ? "bg-amber-950/70 text-amber-300 border-amber-500/40"
                                : mainAsset
                                ? "bg-emerald-950/50 text-emerald-300 border-emerald-500/30"
                                : "bg-rose-950/50 text-rose-300 border-rose-500/30"
                            }`}
                          >
                            {confidenceLabel}
                          </span>
                          <span className="text-[11px] text-outline">
                            +{item.matchedGalleryIds.length} gallery
                          </span>
                        </div>
                        <span className="text-[11px] text-on-surface-variant truncate">
                          {mainAsset
                            ? `${mainAsset.imageIndex ? `#${mainAsset.imageIndex} ` : ""}${mainAsset.originalFilename}`
                            : item.mainImageRef
                            ? `Ref: #${item.mainImageRef} (unmatched)`
                            : "No main image"}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-[280px]">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-block w-fit px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${statusBadgeClass}`}
                        >
                          {item.status}
                        </span>
                        {item.validationErrors.length > 0 && (
                          <ul className="text-[11px] text-rose-300 list-disc pl-4 space-y-0.5">
                            {item.validationErrors.slice(0, 2).map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                            {item.validationErrors.length > 2 && (
                              <li>+{item.validationErrors.length - 2} more</li>
                            )}
                          </ul>
                        )}
                        {item.validationErrors.length === 0 && item.validationWarnings.length > 0 && (
                          <p className="text-[11px] text-amber-300">
                            {item.validationWarnings[0]}
                          </p>
                        )}
                        {item.importError && (
                          <p className="text-[11px] text-rose-300 font-medium">
                            Import error: {item.importError}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={locked || busyItemId === item.id || item.status === "IMPORTED"}
                          onClick={() => openEditDrawer(item)}
                          className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high border border-surface-container-high text-on-surface font-semibold disabled:opacity-40 transition-colors"
                        >
                          Edit / Assign
                        </button>
                        <button
                          type="button"
                          disabled={locked || busyItemId === item.id || item.status === "IMPORTED"}
                          onClick={() => void onToggleSkip(item)}
                          className={`px-2.5 py-1 rounded border font-semibold disabled:opacity-40 transition-colors ${
                            item.skip
                              ? "bg-primary/15 text-primary border-primary/40 hover:bg-primary/25"
                              : "bg-surface-container text-outline border-surface-container-high hover:text-on-surface"
                          }`}
                        >
                          {item.skip ? "Include" : "Skip"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit & Image Assignment Drawer */}
      {editingItem && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit Row ${editingItem.rowNumber}`}
        >
          <div className="w-full max-w-2xl bg-surface-container-low border-l border-surface-container-high h-full overflow-y-auto p-6 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-surface-container-high pb-4">
              <div>
                <span className="text-[11px] font-tabular-data uppercase tracking-wider text-primary font-semibold">
                  Row #{editingItem.rowNumber} · Manual Correction
                </span>
                <h3 className="font-headline-lg text-headline-lg text-on-surface font-bold">
                  {editingItem.name || editingItem.sku || "Edit Catalogue Row"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-outline hover:text-on-surface"
                aria-label="Close drawer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {drawerError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-error-container/40 border border-error/50 text-error text-xs"
              >
                {drawerError}
              </div>
            )}

            <form onSubmit={(e) => void handleSaveDrawer(e)} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">SKU *</label>
                  <input
                    type="text"
                    required
                    value={draftSku}
                    onChange={(e) => setDraftSku(e.target.value)}
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">
                    Selling Price (INR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={draftPrice}
                    onChange={(e) => setDraftPrice(e.target.value)}
                    placeholder="e.g. 1499"
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">
                    Category *
                  </label>
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value)}
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                  >
                    <option value="">Select category...</option>
                    {(detail.categories ?? []).map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name} ({cat.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-semibold text-outline">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={draftDescription}
                  onChange={(e) => setDraftDescription(e.target.value)}
                  className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">
                    SEO Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={draftSeoTitle}
                    onChange={(e) => setDraftSeoTitle(e.target.value)}
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] uppercase font-semibold text-outline">
                    Verification Notes
                  </label>
                  <input
                    type="text"
                    value={draftVerificationNotes}
                    onChange={(e) => setDraftVerificationNotes(e.target.value)}
                    className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] uppercase font-semibold text-outline">
                  SEO Description (Optional)
                </label>
                <input
                  type="text"
                  value={draftSeoDescription}
                  onChange={(e) => setDraftSeoDescription(e.target.value)}
                  className="bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                />
              </div>

              {editingItem.existingProductId && (
                <label className="flex items-center gap-2 p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftAllowUpdate}
                    onChange={(e) => setDraftAllowUpdate(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>
                    Allow updating existing product ({editingItem.existingProductName || editingItem.sku})
                  </span>
                </label>
              )}

              {/* Image Picker Section */}
              <div className="flex flex-col gap-2 pt-2 border-t border-surface-container-high">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-on-surface uppercase tracking-wide">
                      Assign Main &amp; Gallery Images
                    </h4>
                    <p className="text-[11px] text-outline">
                      Select one Main image (required) and optional Gallery images from uploaded batch assets.
                    </p>
                  </div>
                  <span className="text-[11px] font-tabular-data text-primary">
                    {validAssets.length} usable image(s)
                  </span>
                </div>

                {orderedPickerAssets.length === 0 ? (
                  <p className="text-xs text-outline py-4 text-center rounded-lg bg-surface-container border border-surface-container-high">
                    No usable images uploaded for this batch yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto p-1">
                    {orderedPickerAssets.map((asset) => {
                      const isMain = draftMainAssetId === asset.id;
                      const isGallery = draftGalleryIds.includes(asset.id);
                      const isCandidate = editingItem.candidateAssetIds.includes(asset.id);
                      const src = resolveAssetSrc(asset);

                      return (
                        <div
                          key={asset.id}
                          className={`rounded-lg border p-2 flex flex-col gap-1.5 bg-surface-container ${
                            isMain
                              ? "border-primary ring-1 ring-primary"
                              : isGallery
                              ? "border-emerald-500/60"
                              : isCandidate
                              ? "border-amber-500/60"
                              : "border-surface-container-high"
                          }`}
                        >
                          <div className="relative aspect-square rounded bg-surface-container-high overflow-hidden">
                            {src && (
                              <img
                                src={src}
                                alt={asset.originalFilename}
                                className="w-full h-full object-cover"
                              />
                            )}
                            {asset.imageIndex !== null && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[#F8F5EF] text-[10px] font-tabular-data font-bold">
                                #{asset.imageIndex}
                              </span>
                            )}
                            {isCandidate && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-amber-600 text-white text-[9px] font-bold">
                                Candidate
                              </span>
                            )}
                          </div>
                          <span
                            className="text-[10px] text-on-surface truncate font-medium"
                            title={asset.originalFilename}
                          >
                            {asset.originalFilename}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => selectMainAsset(asset.id)}
                              className={`flex-1 py-1 rounded text-[10px] font-bold transition-colors ${
                                isMain
                                  ? "bg-primary text-on-primary"
                                  : "bg-surface-container-high text-on-surface hover:text-primary"
                              }`}
                            >
                              {isMain ? "Main ✓" : "Set Main"}
                            </button>
                            <button
                              type="button"
                              disabled={isMain}
                              onClick={() => toggleGalleryAsset(asset.id)}
                              className={`flex-1 py-1 rounded text-[10px] font-semibold disabled:opacity-35 transition-colors ${
                                isGallery
                                  ? "bg-emerald-950 text-emerald-300 border border-emerald-500/40"
                                  : "bg-surface-container-high text-outline hover:text-on-surface"
                              }`}
                            >
                              {isGallery ? "Gallery ✓" : "+Gallery"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {excludedAssets.length > 0 && (
                  <p className="text-[11px] text-amber-300/90 bg-amber-950/25 border border-amber-500/25 rounded-lg p-2">
                    Excluded non-product asset(s):{" "}
                    {excludedAssets.map((a) => a.originalFilename).join(", ")}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-container-high">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={drawerSaving}
                  className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold border border-primary/20 shadow-md"
                >
                  {drawerSaving ? "Saving..." : "Save & Re-Validate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
