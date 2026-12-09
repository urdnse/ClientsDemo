"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  adminApi,
  type AdminBulkImportBatchDetail,
  type AdminBulkImportBatchSummary,
  type AdminBulkImportColumnMapping,
  type AdminBulkImportDashboardStats,
  type AdminBulkImportItem,
  type AdminBulkImportItemUpdateInput,
  type AdminBulkImportMode,
} from "@/lib/api-client";
import { prepareAndUploadBulkImagesDirect } from "@/lib/bulk-import-client-upload";
import CataloguePreviewSection from "./CataloguePreviewSection";

const BATCH_STATUS_BADGE: Record<string, string> = {
  UPLOADED: "bg-surface-container-high text-on-surface-variant border-outline/30",
  VALIDATING: "bg-amber-950/60 text-amber-300 border-amber-500/40",
  READY: "bg-emerald-950/60 text-emerald-300 border-emerald-500/40",
  IMPORTING: "bg-amber-950/70 text-amber-200 border-amber-400/50",
  PARTIALLY_COMPLETED: "bg-amber-950/70 text-amber-300 border-amber-500/50",
  COMPLETED: "bg-primary/15 text-primary border-primary/40",
  FAILED: "bg-rose-950/70 text-rose-300 border-rose-500/50",
  CANCELLED: "bg-surface-container-high text-outline border-outline/30",
};

const MAPPING_FIELDS: Array<{
  key: keyof AdminBulkImportColumnMapping;
  label: string;
  required?: boolean;
}> = [
  { key: "sku", label: "SKU Column", required: true },
  { key: "name", label: "Product Name Column", required: true },
  { key: "category", label: "Category Column", required: true },
  { key: "description", label: "Description Column" },
  { key: "price", label: "Selling Price (INR) Column", required: true },
  { key: "mainImageNumber", label: "Main Image # Column" },
  { key: "galleryImageNumbers", label: "Gallery Image #s Column" },
  { key: "imageFiles", label: "Explicit Image File(s) Column" },
  { key: "seoTitle", label: "SEO Title Column" },
  { key: "seoDescription", label: "SEO Description Column" },
  { key: "verificationNotes", label: "Verification Notes Column" },
];

export default function BulkImportWorkspace() {
  const [batches, setBatches] = useState<AdminBulkImportBatchSummary[]>([]);
  const [dashboardStats, setDashboardStats] = useState<AdminBulkImportDashboardStats | null>(null);
  const [activeDetail, setActiveDetail] = useState<AdminBulkImportBatchDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingBatch, setLoadingBatch] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [imageUploadProgress, setImageUploadProgress] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);

  const [showMappingEditor, setShowMappingEditor] = useState(false);
  const [mappingDraft, setMappingDraft] = useState<AdminBulkImportColumnMapping>({});
  const [importMode, setImportMode] = useState<AdminBulkImportMode>("CREATE_ONLY");
  const [confirmDraftAck, setConfirmDraftAck] = useState(false);

  const [executing, setExecuting] = useState(false);
  const [executionLog, setExecutionLog] = useState<string[]>([]);
  const cancelExecutionRef = useRef(false);

  const loadBatches = useCallback(async () => {
    setLoadingList(true);
    const res = await adminApi.bulkImport.listBatches();
    setLoadingList(false);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load bulk import history.");
      return;
    }
    setBatches(res.data.batches);
    setDashboardStats(res.data.stats);
  }, []);

  const openBatch = useCallback(async (batchId: string) => {
    setLoadingBatch(true);
    setError(null);
    const res = await adminApi.bulkImport.getBatch(batchId);
    setLoadingBatch(false);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load batch details.");
      return;
    }
    setActiveDetail(res.data);
    setMappingDraft(res.data.batch.columnMapping || {});
    setImportMode(res.data.batch.importMode || "CREATE_ONLY");
    setConfirmDraftAck(false);
    setUploadWarnings(res.data.warnings || []);
  }, []);

  useEffect(() => {
    void loadBatches();
  }, [loadBatches]);

  const syncBatchDetail = (detail: AdminBulkImportBatchDetail) => {
    setActiveDetail(detail);
    setMappingDraft(detail.batch.columnMapping || {});
    setImportMode(detail.batch.importMode || "CREATE_ONLY");
    if (detail.warnings && detail.warnings.length > 0) {
      setUploadWarnings(detail.warnings);
    }
    setBatches((prev) => {
      const exists = prev.some((b) => b.id === detail.batch.id);
      if (!exists) return [detail.batch, ...prev];
      return prev.map((b) => (b.id === detail.batch.id ? detail.batch : b));
    });
  };

  const handleStartNewBatch = async () => {
    setBusyAction("create");
    setError(null);
    setNotice(null);
    setUploadWarnings([]);
    setExecutionLog([]);
    setConfirmDraftAck(false);

    const res = await adminApi.bulkImport.createBatch({ importMode: "CREATE_ONLY" });
    setBusyAction(null);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to initialize import batch.");
      return;
    }
    await openBatch(res.data.id);
    await loadBatches();
    setNotice(`New batch created (${res.data.id}). Upload your .xlsx catalogue and product images below.`);
  };

  const handleCatalogueSelected = async (file: File | null) => {
    if (!file || !activeDetail) return;
    setBusyAction("catalogue");
    setError(null);
    setNotice(null);

    const res = await adminApi.bulkImport.uploadCatalogue(activeDetail.batch.id, file);
    setBusyAction(null);
    if (!res.success || !res.data) {
      setError(res.error || "Catalogue upload failed.");
      return;
    }
    syncBatchDetail(res.data);
    const missingRequired =
      !res.data.batch.columnMapping?.sku ||
      !res.data.batch.columnMapping?.name ||
      !res.data.batch.columnMapping?.category ||
      !res.data.batch.columnMapping?.price;
    if (missingRequired) {
      setShowMappingEditor(true);
    }
    setNotice(
      `Parsed ${res.data.batch.totalRows} catalogue rows from "${res.data.batch.catalogueFilename}".`
    );
  };

  const handleImagesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activeDetail) return;
    setBusyAction("images");
    setImageUploadProgress(null);
    setError(null);
    setNotice(null);

    const files = Array.from(fileList);
    try {
      const useDirectCloudinary = Boolean(activeDetail.batch.cloudinaryConfigured);
      const res = useDirectCloudinary
        ? await prepareAndUploadBulkImagesDirect({
            batchId: activeDetail.batch.id,
            files,
            signUpload: adminApi.uploads.sign,
            registerAssets: adminApi.bulkImport.registerAssets,
            onProgress: (msg) => setImageUploadProgress(msg),
          })
        : await adminApi.bulkImport.uploadImages(activeDetail.batch.id, files);

      setBusyAction(null);
      setImageUploadProgress(null);
      if (!res.success || !res.data) {
        if (useDirectCloudinary) {
          await openBatch(activeDetail.batch.id);
        }
        setError(res.error || "Image upload failed.");
        return;
      }
      syncBatchDetail(res.data);
      setNotice(
        useDirectCloudinary
          ? `Uploaded & registered ${res.data.batch.imagesReadyCount} usable Cloudinary product image(s) directly from browser.`
          : `Processed uploaded archive/files. ${res.data.batch.imagesReadyCount} valid product image(s) staged.`
      );
    } catch (err) {
      setBusyAction(null);
      setImageUploadProgress(null);
      setError(err instanceof Error ? err.message : "Image upload failed.");
    }
  };

  const handleApplyMapping = async () => {
    if (!activeDetail) return;
    setBusyAction("remap");
    setError(null);
    const res = await adminApi.bulkImport.remapColumns(activeDetail.batch.id, mappingDraft);
    setBusyAction(null);
    if (!res.success || !res.data) {
      setError(res.error || "Failed to apply column mapping.");
      return;
    }
    syncBatchDetail(res.data);
    setNotice("Column mapping applied and catalogue re-validated.");
  };

  const handleRevalidate = async () => {
    if (!activeDetail) return;
    setBusyAction("validate");
    setError(null);
    const res = await adminApi.bulkImport.validateBatch(activeDetail.batch.id);
    setBusyAction(null);
    if (!res.success || !res.data) {
      setError(res.error || "Validation failed.");
      return;
    }
    syncBatchDetail(res.data);
    setNotice("Validation completed.");
  };

  const handleModeChange = async (mode: AdminBulkImportMode) => {
    setImportMode(mode);
    if (!activeDetail) return;
    setBusyAction("mode");
    const res = await adminApi.bulkImport.updateBatch(activeDetail.batch.id, { importMode: mode });
    setBusyAction(null);
    if (res.success) {
      await openBatch(activeDetail.batch.id);
    } else {
      setError(res.error || "Unable to update import mode.");
    }
  };

  const handleToggleSkip = async (item: AdminBulkImportItem) => {
    if (!activeDetail) return;
    setBusyItemId(item.id);
    const res = await adminApi.bulkImport.updateItem(activeDetail.batch.id, item.id, {
      skip: !item.skip,
    });
    setBusyItemId(null);
    if (!res.success || !res.data) {
      setError(res.error || "Failed to update row skip status.");
      return;
    }
    syncBatchDetail(res.data);
  };

  const handleUpdateItem = async (
    itemId: string,
    patch: AdminBulkImportItemUpdateInput
  ): Promise<boolean> => {
    if (!activeDetail) return false;
    setBusyItemId(itemId);
    const res = await adminApi.bulkImport.updateItem(activeDetail.batch.id, itemId, patch);
    setBusyItemId(null);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to save row changes.");
      return false;
    }
    syncBatchDetail(res.data);
    return true;
  };

  const runChunkedExecute = async (retryOnly: boolean) => {
    if (!activeDetail) return;
    cancelExecutionRef.current = false;
    setExecuting(true);
    setError(null);
    setNotice(null);
    setExecutionLog([
      retryOnly
        ? "Starting retry of failed batch rows in chunks of 10..."
        : `Starting chunked draft import (${importMode}) in batches of 10...`,
    ]);

    let latestDetail: AdminBulkImportBatchDetail = activeDetail;
    let step = 1;
    let keepRunning = true;

    while (keepRunning && !cancelExecutionRef.current && step <= 100) {
      const prevProcessed = latestDetail.batch.importedRows + latestDetail.batch.failedRows;
      const res = retryOnly
        ? await adminApi.bulkImport.retryFailed(latestDetail.batch.id, { chunkSize: 10 })
        : await adminApi.bulkImport.executeChunk(latestDetail.batch.id, {
            confirm: true,
            chunkSize: 10,
            mode: importMode,
          });

      if (!res.success || !res.data) {
        setError(res.error || "Chunk execution failed.");
        setExecutionLog((prev) => [...prev, `Chunk #${step} aborted: ${res.error || "error"}`]);
        keepRunning = false;
        break;
      }

      latestDetail = res.data;
      syncBatchDetail(latestDetail);

      const nowProcessed = latestDetail.batch.importedRows + latestDetail.batch.failedRows;
      const chunkDelta = Math.max(0, nowProcessed - prevProcessed);
      const remaining = latestDetail.batch.validRows;

      setExecutionLog((prev) => [
        ...prev,
        `Chunk #${step}: processed ${chunkDelta}, total imported ${latestDetail.batch.importedRows}, failed ${latestDetail.batch.failedRows}, remaining ${remaining}.`,
      ]);

      if (remaining <= 0 || chunkDelta === 0 || latestDetail.batch.status !== "IMPORTING") {
        keepRunning = false;
      } else {
        retryOnly = false;
        step += 1;
      }
    }

    setExecuting(false);
    await loadBatches();
    if (latestDetail.batch.status === "COMPLETED") {
      setNotice(
        `Import complete! ${latestDetail.batch.importedRows} draft product(s) created in Admin Catalog (status: DRAFT, stock: 0).`
      );
    } else if (latestDetail.batch.status === "PARTIALLY_COMPLETED") {
      setNotice(
        `Partially completed: ${latestDetail.batch.importedRows} imported, ${latestDetail.batch.failedRows} failed. Review errors and click Retry Failed Items.`
      );
    }
  };

  const handleCancelBatch = async (batchId: string) => {
    if (!confirm("Cancel this import batch? Already imported draft products remain untouched.")) {
      return;
    }
    cancelExecutionRef.current = true;
    setBusyAction("cancel");
    const res = await adminApi.bulkImport.cancelBatch(batchId);
    setBusyAction(null);
    if (!res.success || !res.data) {
      setError(res.error || "Unable to cancel batch.");
      return;
    }
    if (activeDetail?.batch.id === batchId) {
      syncBatchDetail(res.data);
    }
    await loadBatches();
    setNotice("Batch marked as cancelled.");
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm("Delete this empty/draft import batch record?")) return;
    setBusyAction(`delete-${batchId}`);
    const res = await adminApi.bulkImport.deleteBatch(batchId);
    setBusyAction(null);
    if (!res.success) {
      setError(res.error || "Unable to delete batch.");
      return;
    }
    if (activeDetail?.batch.id === batchId) {
      setActiveDetail(null);
    }
    await loadBatches();
  };

  const totalBatchesCount = dashboardStats?.totalBatches ?? batches.length;
  const completedOrAwaitingCount =
    dashboardStats?.productsAwaitingReview ??
    batches.filter((b) => b.status === "COMPLETED").length;
  const totalImportedDrafts =
    dashboardStats?.productsImported ??
    batches.reduce((acc, b) => acc + b.importedRows, 0);
  const attentionCount =
    dashboardStats?.productsWithValidationErrors ??
    batches.filter((b) => b.status === "PARTIALLY_COMPLETED" || b.status === "FAILED").length;

  const batch = activeDetail?.batch;
  const isBatchLocked =
    executing ||
    batch?.status === "COMPLETED" ||
    batch?.status === "CANCELLED" ||
    batch?.status === "IMPORTING";
  const readyCount = batch?.validRows ?? 0;

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 right-1/4 w-[480px] h-[480px] rounded-full bg-[#430F22]/25 blur-[130px] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-surface-container-high/60 pb-5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs">
            <Link href="/products" className="text-outline hover:text-primary font-semibold">
              Products
            </Link>
            <span className="text-outline">/</span>
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-[#C6A66B]/30">
              Bulk Onboarding · Draft Only
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface font-bold">
            Bulk Product Import
          </h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Import Excel catalogues (.xlsx) with ZIP or batch image matching, inspect validation errors, and create unpublished Draft products safely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/products?status=Draft"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] text-[#C6A66B]">
              fact_check
            </span>
            <span>Review Draft Products</span>
          </Link>
          <button
            type="button"
            disabled={busyAction === "create" || executing}
            onClick={() => void handleStartNewBatch()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#430F22] hover:bg-[#5b1530] disabled:opacity-50 text-[#F8F5EF] text-xs font-bold shadow-md border border-[#C6A66B]/40 transition-all"
          >
            <span className="material-symbols-outlined text-[18px] text-[#C6A66B]">
              add_box
            </span>
            <span>{busyAction === "create" ? "Creating..." : "New Import"}</span>
          </button>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice && (
        <div className="relative z-10 rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="relative z-10 rounded-xl p-3.5 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="font-semibold">
            Close
          </button>
        </div>
      )}

      {(() => {
        const excludedAssetNotices = (activeDetail?.assets ?? [])
          .filter((a) => a.isExcluded)
          .map(
            (a) =>
              `Excluded non-product asset ${a.imageIndex ? `#${a.imageIndex} ` : ""}(${a.originalFilename}): ${a.excludedReason || "poster/non-jewellery"}`
          );
        const allHygieneNotices = [...excludedAssetNotices, ...uploadWarnings];
        if (allHygieneNotices.length === 0) return null;
        return (
          <div className="relative z-10 rounded-xl p-3.5 bg-amber-950/35 border border-amber-500/40 text-amber-200 text-xs space-y-1">
            <div className="font-bold uppercase tracking-wide text-[11px] text-amber-300">
              Import Hygiene Notices ({allHygieneNotices.length})
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {allHygieneNotices.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        );
      })()}

      {/* Stage 1: Import Dashboard KPIs */}
      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-[11px] text-on-surface-variant uppercase font-semibold">
            Import Batches
          </span>
          <div className="mt-1 font-headline-lg text-headline-lg font-bold text-on-surface">
            {loadingList ? "—" : totalBatchesCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-[11px] text-emerald-400 uppercase font-semibold">
            Drafts Awaiting Review
          </span>
          <div className="mt-1 font-headline-lg text-headline-lg font-bold text-emerald-400">
            {loadingList ? "—" : completedOrAwaitingCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-[11px] text-[#C6A66B] uppercase font-semibold">
            Drafts Imported
          </span>
          <div className="mt-1 font-headline-lg text-headline-lg font-bold text-primary">
            {loadingList ? "—" : totalImportedDrafts}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-[11px] text-amber-400 uppercase font-semibold">
            Validation Errors
          </span>
          <div className="mt-1 font-headline-lg text-headline-lg font-bold text-amber-400">
            {loadingList ? "—" : attentionCount}
          </div>
        </div>
      </div>

      {/* Active Batch Workflow */}
      {loadingBatch && (
        <div className="p-6 rounded-xl bg-surface-container-low border border-surface-container-high text-xs text-outline">
          Loading import batch details...
        </div>
      )}

      {batch && activeDetail && !loadingBatch && (
        <div className="flex flex-col gap-5">
          {/* Active Batch Header Card */}
          <div className="p-5 rounded-xl bg-surface-container-low/95 border border-[#C6A66B]/30 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-tabular-data text-xs font-bold text-primary">
                  Batch {batch.id}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                    BATCH_STATUS_BADGE[batch.status] ||
                    "bg-surface-container text-on-surface border-surface-container-high"
                  }`}
                >
                  {batch.status}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-surface-container text-on-surface-variant border border-surface-container-high">
                  Storage:{" "}
                  {batch.cloudinaryConfigured
                    ? "Cloudinary (shrivi/products/{SKU}/)"
                    : "Non-Prod Local QA Staging Adapter"}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Catalogue: <strong>{batch.catalogueFilename}</strong> · Images Archive:{" "}
                <strong>{batch.imageArchiveName || "Not uploaded yet"}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {batch.status !== "COMPLETED" && batch.status !== "CANCELLED" && (
                <button
                  type="button"
                  disabled={executing || busyAction === "validate"}
                  onClick={() => void handleRevalidate()}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface border border-surface-container-high disabled:opacity-50"
                >
                  {busyAction === "validate" ? "Validating..." : "Re-Validate"}
                </button>
              )}
              {batch.status !== "COMPLETED" && batch.status !== "CANCELLED" && (
                <button
                  type="button"
                  disabled={busyAction === "cancel"}
                  onClick={() => void handleCancelBatch(batch.id)}
                  className="px-3 py-1.5 rounded-lg bg-error-container/30 hover:bg-error-container/50 text-xs font-semibold text-error border border-error/40 disabled:opacity-50"
                >
                  Cancel Batch
                </button>
              )}
            </div>
          </div>

          {/* Stage 2: Upload Catalogue & Images */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-sm font-bold text-on-surface">
                  1. Upload Catalogue (.xlsx)
                </h2>
                <span className="text-[11px] font-tabular-data text-primary">
                  {batch.totalRows} rows detected
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Reads <code className="text-primary">Product Catalogue</code> and optional{" "}
                <code className="text-primary">Image Index</code> sheets without fabricating metal purity, weights, or stones.
              </p>
              <label className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-surface-container-high hover:border-[#C6A66B]/60 bg-surface-container/60 cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-[28px] text-[#C6A66B] mb-1">
                  table_view
                </span>
                <span className="text-xs font-semibold text-on-surface">
                  {busyAction === "catalogue"
                    ? "Parsing Excel workbook..."
                    : "Choose .xlsx catalogue file"}
                </span>
                <span className="text-[11px] text-outline mt-0.5">
                  Max 15 MB · Excel OpenXML (.xlsx)
                </span>
                <input
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  disabled={isBatchLocked || busyAction === "catalogue"}
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleCatalogueSelected(file);
                    e.currentTarget.value = "";
                  }}
                  className="hidden"
                />
              </label>

              {batch.detectedHeaders.length > 0 && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-outline">
                    Detected {batch.detectedHeaders.length} columns
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMappingEditor((v) => !v)}
                    className="text-xs text-primary font-semibold hover:underline"
                  >
                    {showMappingEditor ? "Hide Column Mapping" : "Edit Column Mapping"}
                  </button>
                </div>
              )}
            </div>

            <div className="p-5 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-title-lg text-sm font-bold text-on-surface">
                  2. Upload Product Images (.zip or image files)
                </h2>
                <span className="text-[11px] font-tabular-data text-primary">
                  {batch.imagesReadyCount} usable asset(s)
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Supports ZIP archive extraction (Zip Slip &amp; bomb protected) or selecting multiple{" "}
                <code className="text-primary">.png/.jpg/.webp</code> files directly. Excludes promotional posters such as Image #35 automatically.
              </p>
              <label className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-surface-container-high hover:border-[#C6A66B]/60 bg-surface-container/60 cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-[28px] text-[#C6A66B] mb-1">
                  folder_zip
                </span>
                <span className="text-xs font-semibold text-on-surface">
                  {busyAction === "images"
                    ? imageUploadProgress || "Inspecting & staging images..."
                    : "Choose .zip archive or multiple image files"}
                </span>
                <span className="text-[11px] text-outline mt-0.5">
                  {batch.cloudinaryConfigured
                    ? "Browser ZIP extraction + direct Cloudinary upload (no 4.5 MB server upload)"
                    : "Max 220 MB ZIP · PNG/JPG/WebP validated by magic bytes"}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".zip,application/zip,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  disabled={isBatchLocked || busyAction === "images"}
                  onChange={(e) => {
                    void handleImagesSelected(e.target.files);
                    e.currentTarget.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Flexible Column Mapping Editor */}
          {showMappingEditor && batch.detectedHeaders.length > 0 && (
            <div className="p-5 rounded-xl bg-surface-container-low/95 border border-surface-container-high flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-title-lg text-sm font-bold text-on-surface">
                    Flexible Spreadsheet Column Mapping
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Map spreadsheet headers to SHRIVI product fields, then click Apply &amp; Re-Validate.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBatchLocked || busyAction === "remap"}
                  onClick={() => void handleApplyMapping()}
                  className="px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold border border-primary/20"
                >
                  {busyAction === "remap" ? "Applying..." : "Apply Mapping & Re-Validate"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MAPPING_FIELDS.map((field) => (
                  <div key={field.key} className="flex flex-col gap-1">
                    <label className="text-[11px] uppercase font-semibold text-outline">
                      {field.label} {field.required ? "*" : ""}
                    </label>
                    <select
                      disabled={isBatchLocked}
                      value={mappingDraft[field.key] ?? ""}
                      onChange={(e) =>
                        setMappingDraft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value || undefined,
                        }))
                      }
                      className="bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                    >
                      <option value="">(Unmapped)</option>
                      {batch.detectedHeaders.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stage 3 & 4: Metrics & Catalogue Preview */}
          {activeDetail.items.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-outline font-semibold">Unique SKUs</div>
                  <div className="text-lg font-bold text-on-surface font-tabular-data">
                    {batch.uniqueSkuCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-emerald-400 font-semibold">Ready Rows</div>
                  <div className="text-lg font-bold text-emerald-400 font-tabular-data">
                    {batch.validRows}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-rose-400 font-semibold">Errors</div>
                  <div className="text-lg font-bold text-rose-400 font-tabular-data">
                    {batch.invalidRows}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-outline font-semibold">Skipped</div>
                  <div className="text-lg font-bold text-on-surface-variant font-tabular-data">
                    {batch.skippedRows}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-[#C6A66B] font-semibold">Create / Update</div>
                  <div className="text-lg font-bold text-primary font-tabular-data">
                    {batch.createdCountEstimate} / {batch.updatedCountEstimate}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-high/60">
                  <div className="text-[10px] uppercase text-primary font-semibold">Imported / Failed</div>
                  <div className="text-lg font-bold text-on-surface font-tabular-data">
                    {batch.importedRows} / {batch.failedRows}
                  </div>
                </div>
              </div>

              <CataloguePreviewSection
                detail={activeDetail}
                busyItemId={busyItemId}
                locked={isBatchLocked}
                onToggleSkip={handleToggleSkip}
                onUpdateItem={handleUpdateItem}
              />

              {/* Stage 5 & 6: Confirmation, Chunked Execution & Publish Workflow */}
              <div className="p-5 rounded-xl bg-surface-container-low/95 border border-[#C6A66B]/35 flex flex-col gap-4 shadow-lg">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-title-lg text-base font-bold text-on-surface">
                      5. Confirm &amp; Execute Draft Import
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      All newly imported products are saved as <strong>Draft (unpublished)</strong> with{" "}
                      <strong>stock = 0</strong> and verified fields only — nothing goes live until reviewed and published.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-xs font-semibold text-outline">Import Mode:</label>
                    <select
                      disabled={isBatchLocked || busyAction === "mode"}
                      value={importMode}
                      onChange={(e) => void handleModeChange(e.target.value as AdminBulkImportMode)}
                      className="bg-surface-container text-on-surface text-xs font-semibold py-2 px-3 rounded-lg border border-surface-container-high outline-none"
                    >
                      <option value="CREATE_ONLY">Create Only (Reject Existing SKUs · Default)</option>
                      <option value="CREATE_OR_UPDATE">Create or Update Opted-In SKUs</option>
                    </select>
                  </div>
                </div>

                {batch.status !== "COMPLETED" && batch.status !== "CANCELLED" && (
                  <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#430F22]/25 border border-[#C6A66B]/30 text-xs text-[#F8F5EF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmDraftAck}
                      disabled={executing}
                      onChange={(e) => setConfirmDraftAck(e.target.checked)}
                      className="mt-0.5 accent-[#C6A66B]"
                    />
                    <span>
                      I confirm this import will create/update <strong>{readyCount}</strong> ready product(s) as{" "}
                      <strong>Draft (unpublished)</strong> with <strong>stock 0</strong>, skipping{" "}
                      <strong>{batch.skippedRows}</strong> row(s) and leaving existing QA catalogue untouched.
                    </span>
                  </label>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {readyCount > 0 && batch.status !== "COMPLETED" && batch.status !== "CANCELLED" && (
                    <button
                      type="button"
                      disabled={executing || !confirmDraftAck}
                      onClick={() => void runChunkedExecute(false)}
                      className="px-5 py-2.5 rounded-lg bg-[#430F22] hover:bg-[#5b1530] disabled:opacity-45 text-[#F8F5EF] text-xs font-bold border border-[#C6A66B]/40 shadow-md transition-all"
                    >
                      {executing
                        ? "Importing Chunks..."
                        : `Import ${readyCount} Ready Product(s) as Draft`}
                    </button>
                  )}

                  {executing && (
                    <button
                      type="button"
                      onClick={() => {
                        cancelExecutionRef.current = true;
                      }}
                      className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-amber-300 border border-amber-500/40"
                    >
                      Pause After Current Chunk
                    </button>
                  )}

                  {batch.failedRows > 0 && !executing && batch.status !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => void runChunkedExecute(true)}
                      className="px-4 py-2.5 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 text-xs font-bold border border-amber-500/40 transition-colors"
                    >
                      Retry {batch.failedRows} Failed Item(s) / Uploads
                    </button>
                  )}

                  {batch.importedRows > 0 && (
                    <Link
                      href="/products?status=Draft"
                      className="px-4 py-2.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 text-xs font-bold border border-emerald-500/40 transition-colors"
                    >
                      Review &amp; Publish {batch.importedRows} Draft(s) →
                    </Link>
                  )}
                </div>

                {executionLog.length > 0 && (
                  <div className="rounded-lg bg-surface-container p-3 border border-surface-container-high text-[11px] font-tabular-data text-on-surface-variant space-y-1 max-h-40 overflow-y-auto">
                    {executionLog.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Import History Table */}
      <div className="relative z-10 rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 overflow-hidden shadow-md">
        <div className="p-4 border-b border-surface-container-high/60 flex items-center justify-between">
          <div>
            <h2 className="font-title-lg text-sm font-bold text-on-surface">
              Import History
            </h2>
            <p className="text-xs text-outline">
              Select a batch to resume previewing, fix validation issues, retry failed uploads, or inspect imported draft counts.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingList}
            onClick={() => void loadBatches()}
            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface border border-surface-container-high"
          >
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-surface-container-high/60 text-primary-fixed-dim/80 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Batch ID</th>
                <th className="py-3 px-4">Catalogue File</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-center">Rows (Ready / Err / Imp)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/40 text-xs">
              {loadingList ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-outline">
                    Loading import batches...
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-outline">
                    No bulk import batches yet. Click <strong>New Import</strong> above to begin.
                  </td>
                </tr>
              ) : (
                batches.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-high/25 transition-colors">
                    <td className="py-3 px-4 font-tabular-data font-semibold text-primary">
                      {row.id}
                    </td>
                    <td className="py-3 px-4 text-on-surface">
                      <div className="font-medium truncate max-w-[220px]">
                        {row.catalogueFilename}
                      </div>
                      <div className="text-[11px] text-outline">
                        {row.createdByEmail}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[11px] font-semibold text-on-surface-variant">
                      {row.importMode}
                    </td>
                    <td className="py-3 px-4 text-center font-tabular-data">
                      <span>{row.totalRows}</span>
                      <span className="text-outline"> (</span>
                      <span className="text-emerald-400">{row.validRows}</span>
                      <span className="text-outline"> / </span>
                      <span className="text-rose-400">{row.invalidRows}</span>
                      <span className="text-outline"> / </span>
                      <span className="text-primary">{row.importedRows}</span>
                      <span className="text-outline">)</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                          BATCH_STATUS_BADGE[row.status] ||
                          "bg-surface-container text-on-surface border-surface-container-high"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-outline font-tabular-data">
                      {new Date(row.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openBatch(row.id)}
                          className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high border border-surface-container-high text-on-surface font-semibold"
                        >
                          {activeDetail?.batch.id === row.id ? "Viewing" : "Open"}
                        </button>
                        {row.importedRows === 0 && (
                          <button
                            type="button"
                            disabled={busyAction === `delete-${row.id}`}
                            onClick={() => void handleDeleteBatch(row.id)}
                            className="px-2 py-1 rounded bg-error-container/30 hover:bg-error-container/50 text-error font-semibold"
                          >
                            Delete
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
