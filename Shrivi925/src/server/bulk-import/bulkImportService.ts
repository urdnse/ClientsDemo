import crypto from "crypto";
import {
  BulkImportItemStatus,
  BulkImportMode,
  BulkImportStatus,
  Prisma,
  ProductStatus,
} from "@prisma/client";
import { prisma } from "../db/prisma";
import { DomainError } from "../errors/domainError";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  isCloudinaryConfigured,
  resolveUploadFolder,
  verifyCloudinaryAssetResponse,
} from "../security/cloudinary";
import {
  BulkImportAssetDto,
  BulkImportBatchStatus,
  BulkImportBatchSummary,
  BulkImportColumnMapping,
  BulkImportItemDto,
} from "../types/api";
import {
  mapRawRowsWithColumnMapping,
  parseExcelCatalogueBuffer,
  type ParsedCatalogueRow,
  type ParsedImageIndexEntry,
} from "./bulkImportParser";
import {
  BulkImportSecurityError,
  buildSafeInternalImageFilename,
  extractSafeImagesFromZip,
  inspectImageBuffer,
  isExcludedPosterAsset,
  sanitizeArchiveEntryFilename,
  type ExtractedZipImage,
} from "./bulkImportSecurity";
import { uploadStagedAssetToStorage, writeStagedAssetFile } from "./bulkImportStorage";

export interface RegisterDirectCloudinaryAssetInput {
  originalFilename: string;
  excludedOnly?: boolean;
  width?: number | null;
  height?: number | null;
  sha256?: string | null;
  mimeType?: string;
  byteSize?: number;
  folder?: string;
  publicId?: string;
  version?: number;
  signature?: string;
  resourceType?: string;
  secureUrl?: string;
  format?: string;
  bytes?: number;
  uploadGrantToken?: string;
}

interface BatchSummaryMeta {
  detectedHeaders?: string[];
  imageIndex?: ParsedImageIndexEntry[];
  warnings?: string[];
}

function slugifyProductName(name: string, sku: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  if (base.length >= 2) return base.slice(0, 140);
  const skuClean = sku.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return skuClean || `product-${crypto.randomBytes(3).toString("hex")}`;
}

function buildNeutralSpecifications(item: {
  seoTitle: string | null;
  seoDescription: string | null;
  verificationNotes: string | null;
}): Prisma.InputJsonValue {
  // Never invent metal, purity, weight, plating, or gemstone claims during bulk import.
  const specs: Record<string, string> = {};
  if (item.seoTitle?.trim()) specs.seoTitle = item.seoTitle.trim();
  if (item.seoDescription?.trim()) specs.seoDescription = item.seoDescription.trim();
  if (item.verificationNotes?.trim()) specs.verificationNotes = item.verificationNotes.trim();
  return specs as Prisma.InputJsonValue;
}

function mapAssetDto(row: {
  id: string;
  batchId: string;
  originalFilename: string;
  safeFilename: string;
  imageIndex: number | null;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  sha256: string;
  uploadStatus: string;
  cloudinaryUrl: string | null;
  cloudinaryPublicId: string | null;
  uploadAdapter: string | null;
  uploadError: string | null;
  isExcluded: boolean;
  excludedReason: string | null;
  createdAt: Date;
}): BulkImportAssetDto {
  return {
    id: row.id,
    batchId: row.batchId,
    originalFilename: row.originalFilename,
    safeFilename: row.safeFilename,
    imageIndex: row.imageIndex,
    mimeType: row.mimeType,
    byteSize: row.byteSize,
    width: row.width,
    height: row.height,
    sha256: row.sha256,
    uploadStatus: row.uploadStatus,
    cloudinaryUrl: row.cloudinaryUrl,
    cloudinaryPublicId: row.cloudinaryPublicId,
    uploadAdapter: row.uploadAdapter,
    uploadError: row.uploadError,
    isExcluded: row.isExcluded,
    excludedReason: row.excludedReason,
    previewUrl:
      row.cloudinaryUrl && row.uploadAdapter === "cloudinary"
        ? row.cloudinaryUrl
        : `/api/admin/bulk-import/batches/${encodeURIComponent(row.batchId)}/assets/${encodeURIComponent(row.id)}`,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapBatchSummary(
  batch: {
    id: string;
    catalogueFilename: string;
    imageArchiveName: string | null;
    status: BulkImportStatus;
    importMode: BulkImportMode;
    totalRows: number;
    validRows: number;
    invalidRows: number;
    skippedRows: number;
    importedRows: number;
    failedRows: number;
    createdByUserId: string;
    createdByEmail: string;
    columnMapping: Prisma.JsonValue;
    summaryJson: Prisma.JsonValue | null;
    errorMessage: string | null;
    createdAt: Date;
    updatedAt: Date;
    startedAt: Date | null;
    completedAt: Date | null;
  },
  counts?: {
    createdCountEstimate: number;
    updatedCountEstimate: number;
    uniqueSkuCount: number;
    imagesReadyCount: number;
  }
): BulkImportBatchSummary {
  const summaryMeta =
    batch.summaryJson && typeof batch.summaryJson === "object" && !Array.isArray(batch.summaryJson)
      ? (batch.summaryJson as BatchSummaryMeta)
      : {};
  const colMapping =
    batch.columnMapping && typeof batch.columnMapping === "object" && !Array.isArray(batch.columnMapping)
      ? (batch.columnMapping as BulkImportColumnMapping)
      : {};

  return {
    id: batch.id,
    catalogueFilename: batch.catalogueFilename,
    imageArchiveName: batch.imageArchiveName,
    status: batch.status as BulkImportBatchStatus,
    importMode: batch.importMode,
    totalRows: batch.totalRows,
    validRows: batch.validRows,
    invalidRows: batch.invalidRows,
    skippedRows: batch.skippedRows,
    importedRows: batch.importedRows,
    failedRows: batch.failedRows,
    createdByUserId: batch.createdByUserId,
    createdByEmail: batch.createdByEmail,
    columnMapping: colMapping,
    detectedHeaders: Array.isArray(summaryMeta.detectedHeaders) ? summaryMeta.detectedHeaders : [],
    createdCountEstimate: counts?.createdCountEstimate ?? 0,
    updatedCountEstimate: counts?.updatedCountEstimate ?? 0,
    uniqueSkuCount: counts?.uniqueSkuCount ?? batch.totalRows,
    imagesReadyCount: counts?.imagesReadyCount ?? 0,
    cloudinaryConfigured: isCloudinaryConfigured(),
    errorMessage: batch.errorMessage,
    createdAt: batch.createdAt.toISOString(),
    updatedAt: batch.updatedAt.toISOString(),
    startedAt: batch.startedAt?.toISOString() ?? null,
    completedAt: batch.completedAt?.toISOString() ?? null,
  };
}

function getBatchSummaryMeta(summaryJson: Prisma.JsonValue | null): BatchSummaryMeta {
  if (summaryJson && typeof summaryJson === "object" && !Array.isArray(summaryJson)) {
    return summaryJson as BatchSummaryMeta;
  }
  return {};
}

export class BulkImportService {
  public static async getDashboardAndHistory() {
    const [batches, awaitingReviewCount] = await Promise.all([
      prisma.bulkImportBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.product.count({
        where: { status: ProductStatus.DRAFT },
      }),
    ]);

    let totalProductsImported = 0;
    let totalValidationErrors = 0;
    for (const b of batches) {
      totalProductsImported += b.importedRows;
      totalValidationErrors += b.invalidRows;
    }

    return {
      stats: {
        totalBatches: batches.length,
        productsImported: totalProductsImported,
        productsAwaitingReview: awaitingReviewCount,
        productsWithValidationErrors: totalValidationErrors,
        lastImportAt: batches[0]?.createdAt.toISOString() ?? null,
      },
      batches: batches.map((b) => mapBatchSummary(b)),
    };
  }

  public static async createBatch(
    actor: { userId: string; email: string },
    input: { catalogueFilename?: string; importMode?: BulkImportMode }
  ): Promise<BulkImportBatchSummary> {
    const batch = await prisma.bulkImportBatch.create({
      data: {
        catalogueFilename: input.catalogueFilename?.trim() || "Untitled Catalogue",
        importMode: input.importMode === "CREATE_OR_UPDATE" ? "CREATE_OR_UPDATE" : "CREATE_ONLY",
        status: "UPLOADED",
        createdByUserId: actor.userId,
        createdByEmail: actor.email,
      },
    });
    return mapBatchSummary(batch);
  }

  public static async getBatchDetail(batchId: string) {
    const batch = await prisma.bulkImportBatch.findUnique({
      where: { id: batchId },
      include: {
        items: { orderBy: { rowNumber: "asc" } },
        assets: { orderBy: [{ imageIndex: "asc" }, { originalFilename: "asc" }] },
      },
    });
    if (!batch) return null;

    const skus = Array.from(
      new Set(batch.items.map((it) => it.sku.trim().toUpperCase()).filter(Boolean))
    );
    const [existingProducts, categories] = await Promise.all([
      skus.length
        ? prisma.product.findMany({
            where: {
              OR: skus.map((sku) => ({ sku: { equals: sku, mode: "insensitive" as const } })),
            },
            select: { id: true, sku: true, name: true },
          })
        : Promise.resolve([]),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { slug: true, name: true, isActive: true },
      }),
    ]);
    const existingBySku = new Map(existingProducts.map((p) => [p.sku.toUpperCase(), p]));

    let createdCountEstimate = 0;
    let updatedCountEstimate = 0;
    const readyAssetIds = new Set<string>();
    const uniqueSkus = new Set<string>();

    const itemDtos: BulkImportItemDto[] = batch.items.map((it) => {
      const upperSku = it.sku.trim().toUpperCase();
      if (upperSku) uniqueSkus.add(upperSku);
      const existing = upperSku ? existingBySku.get(upperSku) : undefined;

      if (it.status === "READY" && !it.skip) {
        if (existing) updatedCountEstimate += 1;
        else createdCountEstimate += 1;
        if (it.matchedMainAssetId) readyAssetIds.add(it.matchedMainAssetId);
        for (const gid of it.matchedGalleryIds) readyAssetIds.add(gid);
      }

      return {
        id: it.id,
        batchId: it.batchId,
        rowNumber: it.rowNumber,
        sku: it.sku,
        name: it.name,
        categoryInput: it.categoryInput,
        categorySlug: it.categorySlug,
        description: it.description,
        price: it.price,
        seoTitle: it.seoTitle,
        seoDescription: it.seoDescription,
        verificationNotes: it.verificationNotes,
        mainImageRef: it.mainImageRef,
        galleryImageRefs: it.galleryImageRefs,
        matchedMainAssetId: it.matchedMainAssetId,
        matchedGalleryIds: it.matchedGalleryIds,
        candidateAssetIds: it.candidateAssetIds,
        matchConfidence: it.matchConfidence,
        status: it.status as BulkImportItemDto["status"],
        skip: it.skip,
        allowUpdateExisting: it.allowUpdateExisting,
        validationErrors: it.validationErrors,
        validationWarnings: it.validationWarnings,
        createdProductId: it.createdProductId,
        importAction: it.importAction,
        importError: it.importError,
        existingProductId: existing?.id ?? null,
        existingProductName: existing?.name ?? null,
      };
    });

    const summary = mapBatchSummary(batch, {
      createdCountEstimate,
      updatedCountEstimate,
      uniqueSkuCount: uniqueSkus.size,
      imagesReadyCount: readyAssetIds.size,
    });

    const summaryMeta = getBatchSummaryMeta(batch.summaryJson);

    return {
      batch: summary,
      items: itemDtos,
      assets: batch.assets.map(mapAssetDto),
      categories,
      imageIndex: Array.isArray(summaryMeta.imageIndex)
        ? summaryMeta.imageIndex.map((e) => ({
            ...e,
            isExcluded: isExcludedPosterAsset(
              e.filename,
              e.imageNumber,
              e.catalogUse,
              e.visualIdentification
            ).excluded,
            excludedReason: isExcludedPosterAsset(
              e.filename,
              e.imageNumber,
              e.catalogUse,
              e.visualIdentification
            ).reason,
          }))
        : [],
      warnings: Array.isArray(summaryMeta.warnings) ? summaryMeta.warnings : [],
    };
  }

  public static async ingestCatalogueWorkbook(
    batchId: string,
    input: {
      filename: string;
      buffer: Buffer;
      columnMappingOverride?: BulkImportColumnMapping;
    }
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "IMPORTING" || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new DomainError(
        `Cannot replace catalogue while batch status is '${batch.status}'.`,
        409
      );
    }

    const cleanFilename = input.filename.trim();
    if (!cleanFilename.toLowerCase().endsWith(".xlsx")) {
      throw new BulkImportSecurityError("Catalogue file must use the .xlsx Excel format.", 400);
    }

    const parsed = parseExcelCatalogueBuffer(input.buffer, input.columnMappingOverride);
    const prevMeta = getBatchSummaryMeta(batch.summaryJson);

    await prisma.$transaction(async (tx) => {
      await tx.bulkImportItem.deleteMany({ where: { batchId } });

      await tx.bulkImportItem.createMany({
        data: parsed.rows.map((row: ParsedCatalogueRow) => ({
          batchId,
          rowNumber: row.rowNumber,
          sku: row.sku,
          name: row.name,
          categoryInput: row.categoryInput,
          description: row.description,
          price: row.price,
          seoTitle: row.seoTitle || null,
          seoDescription: row.seoDescription || null,
          verificationNotes: row.verificationNotes || null,
          mainImageRef: row.mainImageRefRaw || null,
          galleryImageRefs: row.imageFiles,
          status: "PENDING",
          rawRowJson: {
            ...row.rawRow,
            __galleryNumbers: row.galleryImageNumbers,
            __priceRaw: row.priceRaw,
            __priceError: row.priceError,
          } as Prisma.InputJsonValue,
        })),
      });

      await tx.bulkImportBatch.update({
        where: { id: batchId },
        data: {
          catalogueFilename: cleanFilename,
          status: "VALIDATING",
          columnMapping: parsed.columnMapping as Prisma.InputJsonValue,
          summaryJson: {
            ...prevMeta,
            detectedHeaders: parsed.detectedHeaders,
            imageIndex: parsed.imageIndex,
          } as unknown as Prisma.InputJsonValue,
          errorMessage: null,
        },
      });
    });

    await this.applyImageIndexMetadataToAssets(batchId, parsed.imageIndex);
    return this.runMatchingAndValidation(batchId);
  }

  public static async remapBatchColumns(
    batchId: string,
    columnMappingOverride: BulkImportColumnMapping
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({
      where: { id: batchId },
      include: { items: { orderBy: { rowNumber: "asc" } } },
    });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "IMPORTING" || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new DomainError(`Cannot remap columns while batch status is '${batch.status}'.`, 409);
    }

    const meta = getBatchSummaryMeta(batch.summaryJson);
    const headers = Array.isArray(meta.detectedHeaders) ? meta.detectedHeaders : [];
    const rawRows = batch.items.map((it) => {
      const rawObj =
        it.rawRowJson && typeof it.rawRowJson === "object" && !Array.isArray(it.rawRowJson)
          ? (it.rawRowJson as Record<string, string>)
          : {};
      return { rowNumber: it.rowNumber, rawRow: rawObj };
    });

    const mapped = mapRawRowsWithColumnMapping(rawRows, headers, columnMappingOverride);
    const byRowNum = new Map(mapped.rows.map((r) => [r.rowNumber, r]));

    await prisma.$transaction(async (tx) => {
      for (const item of batch.items) {
        const next = byRowNum.get(item.rowNumber);
        if (!next) continue;
        await tx.bulkImportItem.update({
          where: { id: item.id },
          data: {
            sku: next.sku,
            name: next.name,
            categoryInput: next.categoryInput,
            description: next.description,
            price: next.price,
            seoTitle: next.seoTitle || null,
            seoDescription: next.seoDescription || null,
            verificationNotes: next.verificationNotes || null,
            mainImageRef: next.mainImageRefRaw || null,
            galleryImageRefs: next.imageFiles,
            matchedMainAssetId: null,
            matchedGalleryIds: [],
            candidateAssetIds: [],
            matchConfidence: null,
            rawRowJson: {
              ...next.rawRow,
              __galleryNumbers: next.galleryImageNumbers,
              __priceRaw: next.priceRaw,
              __priceError: next.priceError,
            } as Prisma.InputJsonValue,
          },
        });
      }

      await tx.bulkImportBatch.update({
        where: { id: batchId },
        data: {
          columnMapping: mapped.columnMapping as Prisma.InputJsonValue,
        },
      });
    });

    return this.runMatchingAndValidation(batchId);
  }

  public static async ingestImagesFromZipOrFiles(
    batchId: string,
    input: {
      archiveName?: string;
      zipBuffer?: Buffer;
      imageFiles?: Array<{ filename: string; buffer: Buffer }>;
    }
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "IMPORTING" || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new DomainError(
        `Cannot upload images while batch status is '${batch.status}'.`,
        409
      );
    }

    const extractedImages: ExtractedZipImage[] = [];
    const warnings: Array<{ entryName: string; reason: string }> = [];

    if (input.zipBuffer) {
      const zipResult = extractSafeImagesFromZip(input.zipBuffer);
      extractedImages.push(...zipResult.images);
      warnings.push(...zipResult.warnings);
    }

    if (input.imageFiles && input.imageFiles.length > 0) {
      for (const f of input.imageFiles) {
        const cleanName = f.filename.replace(/\\/g, "/").split("/").pop()?.trim() || "";
        if (!cleanName || cleanName.includes("..")) {
          warnings.push({ entryName: f.filename, reason: "Invalid filename." });
          continue;
        }
        try {
          const info = inspectImageBuffer(f.buffer, cleanName);
          extractedImages.push({
            originalFilename: cleanName,
            safeFilename: buildSafeInternalImageFilename(info.ext),
            mimeType: info.mimeType,
            byteSize: f.buffer.length,
            width: info.width,
            height: info.height,
            sha256: info.sha256,
            buffer: f.buffer,
          });
        } catch (err) {
          warnings.push({
            entryName: cleanName,
            reason: err instanceof Error ? err.message : "Unsupported or corrupted image.",
          });
        }
      }
    }

    if (extractedImages.length === 0) {
      throw new BulkImportSecurityError(
        warnings[0]?.reason || "No valid JPG, JPEG, PNG, or WebP images were found in the upload."
      );
    }

    const meta = getBatchSummaryMeta(batch.summaryJson);
    const imageIndex = Array.isArray(meta.imageIndex) ? meta.imageIndex : [];
    const indexByFilename = new Map(
      imageIndex.map((entry) => [entry.filename.trim().toLowerCase(), entry])
    );

    const existingAssets = await prisma.bulkImportAsset.findMany({
      where: { batchId },
      select: { originalFilename: true, sha256: true },
    });
    const existingByHashAndName = new Set(
      existingAssets.map((a) => `${a.originalFilename.toLowerCase()}::${a.sha256}`)
    );

    const createdAssets: Prisma.BulkImportAssetCreateManyInput[] = [];
    for (const img of extractedImages) {
      const dedupKey = `${img.originalFilename.toLowerCase()}::${img.sha256}`;
      if (existingByHashAndName.has(dedupKey)) continue;
      existingByHashAndName.add(dedupKey);

      const staged = writeStagedAssetFile(batchId, img.safeFilename, img.buffer);
      const indexEntry = indexByFilename.get(img.originalFilename.toLowerCase());
      const excl = isExcludedPosterAsset(
        img.originalFilename,
        indexEntry?.imageNumber ?? null,
        indexEntry?.catalogUse ?? null,
        indexEntry?.visualIdentification ?? null
      );

      createdAssets.push({
        batchId,
        originalFilename: img.originalFilename,
        safeFilename: img.safeFilename,
        imageIndex: indexEntry?.imageNumber ?? null,
        mimeType: img.mimeType,
        byteSize: img.byteSize,
        width: img.width,
        height: img.height,
        sha256: img.sha256,
        localStorageKey: staged.localStorageKey,
        uploadStatus: excl.excluded ? "EXCLUDED" : "STAGED",
        isExcluded: excl.excluded,
        excludedReason: excl.reason,
      });
    }

    await prisma.$transaction(async (tx) => {
      if (createdAssets.length > 0) {
        await tx.bulkImportAsset.createMany({ data: createdAssets });
      }
      await tx.bulkImportBatch.update({
        where: { id: batchId },
        data: {
          imageArchiveName: input.archiveName || batch.imageArchiveName || "Direct Image Upload",
          summaryJson: {
            ...meta,
            warnings: warnings.map((w) => `${w.entryName}: ${w.reason}`),
          } as unknown as Prisma.InputJsonValue,
        },
      });
    });

    const detail = await this.runMatchingAndValidation(batchId);
    return {
      ...detail,
      extractionStats: {
        acceptedImagesCount: createdAssets.length,
        warnings,
      },
    };
  }

  public static async registerDirectCloudinaryAssets(
    batchId: string,
    actor: { userId: string; email: string },
    input: {
      archiveName?: string;
      warnings?: string[];
      assets: RegisterDirectCloudinaryAssetInput[];
    }
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "IMPORTING" || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new DomainError(
        `Cannot register images while batch status is '${batch.status}'.`,
        409
      );
    }

    const assetInputs = Array.isArray(input.assets) ? input.assets : [];
    const warnings = Array.isArray(input.warnings)
      ? input.warnings.map((w) => String(w || "").trim()).filter(Boolean).slice(0, 200)
      : [];

    if (assetInputs.length === 0) {
      throw new BulkImportSecurityError("At least one image asset is required for registration.", 400);
    }
    if (assetInputs.length > 50) {
      throw new BulkImportSecurityError(
        "Register at most 50 image assets per request so payloads stay well under serverless limits.",
        400
      );
    }

    const meta = getBatchSummaryMeta(batch.summaryJson);
    const imageIndex = Array.isArray(meta.imageIndex) ? meta.imageIndex : [];
    const indexByFilename = new Map(
      imageIndex.map((entry) => [entry.filename.trim().toLowerCase(), entry])
    );

    const existingAssets = await prisma.bulkImportAsset.findMany({
      where: { batchId },
      select: {
        id: true,
        originalFilename: true,
        sha256: true,
        cloudinaryPublicId: true,
        uploadAdapter: true,
        uploadStatus: true,
      },
    });
    const existingByKey = new Map(
      existingAssets.map((a) => [`${a.originalFilename.toLowerCase()}::${a.sha256}`, a])
    );

    const createdAssets: Prisma.BulkImportAssetCreateManyInput[] = [];
    const upgradeUpdates: Array<{
      id: string;
      cloudinaryUrl: string;
      cloudinaryPublicId: string;
      uploadStatus: string;
      localStorageKey: string;
      width: number | null;
      height: number | null;
      isExcluded: boolean;
      excludedReason: string | null;
    }> = [];
    let deduplicatedCount = 0;
    let excludedCount = 0;

    for (const rawAsset of assetInputs) {
      const checkName = sanitizeArchiveEntryFilename(String(rawAsset?.originalFilename || ""));
      if (checkName.kind !== "image") {
        throw new BulkImportSecurityError(
          checkName.kind === "reject"
            ? checkName.reason
            : "Invalid image filename during registration.",
          400
        );
      }
      const cleanFilename = checkName.cleanName;

      const indexEntry = indexByFilename.get(cleanFilename.toLowerCase());
      const excl = isExcludedPosterAsset(
        cleanFilename,
        indexEntry?.imageNumber ?? null,
        indexEntry?.catalogUse ?? null,
        indexEntry?.visualIdentification ?? null
      );

      const providedSha = typeof rawAsset.sha256 === "string" ? rawAsset.sha256.trim().toLowerCase() : "";
      const validSha = /^[a-f0-9]{64}$/.test(providedSha) ? providedSha : null;
      const safeWidth =
        typeof rawAsset.width === "number" && Number.isInteger(rawAsset.width) && rawAsset.width > 0
          ? rawAsset.width
          : null;
      const safeHeight =
        typeof rawAsset.height === "number" && Number.isInteger(rawAsset.height) && rawAsset.height > 0
          ? rawAsset.height
          : null;

      if (rawAsset.excludedOnly === true) {
        if (!excl.excluded) {
          throw new BulkImportSecurityError(
            `Image '${cleanFilename}' is not an excluded poster asset and must be uploaded to Cloudinary.`,
            400
          );
        }
        const sha256 =
          validSha ??
          crypto.createHash("sha256").update(`excluded:${cleanFilename.toLowerCase()}`).digest("hex");
        const dedupKey = `${cleanFilename.toLowerCase()}::${sha256}`;
        if (existingByKey.has(dedupKey)) {
          deduplicatedCount += 1;
          continue;
        }
        const extMatch = cleanFilename.toLowerCase().match(/\.(png|jpe?g|webp)$/);
        const ext = extMatch?.[1] === "jpeg" ? "jpg" : extMatch?.[1] ?? "png";
        const safeFilename = buildSafeInternalImageFilename(ext);
        const mimeType =
          rawAsset.mimeType && rawAsset.mimeType in ALLOWED_UPLOAD_MIME_TYPES
            ? rawAsset.mimeType
            : ext === "png"
            ? "image/png"
            : ext === "webp"
            ? "image/webp"
            : "image/jpeg";
        const byteSize =
          typeof rawAsset.byteSize === "number" && Number.isInteger(rawAsset.byteSize) && rawAsset.byteSize > 0
            ? rawAsset.byteSize
            : 1;

        excludedCount += 1;
        existingByKey.set(dedupKey, {
          id: "pending",
          originalFilename: cleanFilename,
          sha256,
          cloudinaryPublicId: null,
          uploadAdapter: null,
          uploadStatus: "EXCLUDED",
        });
        createdAssets.push({
          batchId,
          originalFilename: cleanFilename,
          safeFilename,
          imageIndex: indexEntry?.imageNumber ?? null,
          mimeType,
          byteSize,
          width: safeWidth,
          height: safeHeight,
          sha256,
          localStorageKey: `excluded:${safeFilename}`,
          uploadStatus: "EXCLUDED",
          uploadAdapter: null,
          isExcluded: true,
          excludedReason: excl.reason,
        });
        continue;
      }

      const folder = resolveUploadFolder(rawAsset.folder ?? "shrivi/products");
      if (folder !== "shrivi/products") {
        throw new BulkImportSecurityError(
          "Bulk import product images must use the 'shrivi/products' upload folder.",
          400
        );
      }

      const publicId = typeof rawAsset.publicId === "string" ? rawAsset.publicId.trim() : "";
      const version = Number(rawAsset.version);
      const signature = typeof rawAsset.signature === "string" ? rawAsset.signature.trim() : "";
      const resourceType =
        typeof rawAsset.resourceType === "string" ? rawAsset.resourceType.trim().toLowerCase() : "image";
      const secureUrl = typeof rawAsset.secureUrl === "string" ? rawAsset.secureUrl.trim() : "";
      const format = typeof rawAsset.format === "string" ? rawAsset.format.trim().toLowerCase() : "";
      const bytes = Number(rawAsset.bytes);
      const uploadGrantToken =
        typeof rawAsset.uploadGrantToken === "string" ? rawAsset.uploadGrantToken.trim() : "";

      const verified = verifyCloudinaryAssetResponse({
        folder,
        publicId,
        version,
        signature,
        resourceType,
        secureUrl,
        format,
        bytes,
        uploadGrantToken,
        userId: actor.userId,
      });
      if (!verified.valid) {
        throw new BulkImportSecurityError(verified.error, 400);
      }

      const mimeType =
        format === "png"
          ? "image/png"
          : format === "webp"
          ? "image/webp"
          : "image/jpeg";
      const ext = format === "jpeg" ? "jpg" : format;
      const sha256 =
        validSha ??
        crypto.createHash("sha256").update(`cloudinary:${publicId}`).digest("hex");
      const dedupKey = `${cleanFilename.toLowerCase()}::${sha256}`;
      const existing = existingByKey.get(dedupKey);
      if (existing) {
        if (existing.uploadAdapter === "cloudinary" && existing.cloudinaryPublicId === publicId) {
          deduplicatedCount += 1;
          continue;
        }
        if (existing.id !== "pending") {
          upgradeUpdates.push({
            id: existing.id,
            cloudinaryUrl: verified.url,
            cloudinaryPublicId: publicId,
            uploadStatus: excl.excluded ? "EXCLUDED" : "UPLOADED_CLOUDINARY",
            localStorageKey: `cloudinary:${publicId}`,
            width: safeWidth,
            height: safeHeight,
            isExcluded: excl.excluded,
            excludedReason: excl.reason,
          });
          if (excl.excluded) excludedCount += 1;
          continue;
        }
        deduplicatedCount += 1;
        continue;
      }

      if (excl.excluded) excludedCount += 1;
      const safeFilename = buildSafeInternalImageFilename(ext);
      existingByKey.set(dedupKey, {
        id: "pending",
        originalFilename: cleanFilename,
        sha256,
        cloudinaryPublicId: publicId,
        uploadAdapter: "cloudinary",
        uploadStatus: excl.excluded ? "EXCLUDED" : "UPLOADED_CLOUDINARY",
      });

      createdAssets.push({
        batchId,
        originalFilename: cleanFilename,
        safeFilename,
        imageIndex: indexEntry?.imageNumber ?? null,
        mimeType,
        byteSize: bytes,
        width: safeWidth,
        height: safeHeight,
        sha256,
        localStorageKey: `cloudinary:${publicId}`,
        uploadStatus: excl.excluded ? "EXCLUDED" : "UPLOADED_CLOUDINARY",
        cloudinaryUrl: verified.url,
        cloudinaryPublicId: publicId,
        uploadAdapter: "cloudinary",
        uploadError: null,
        isExcluded: excl.excluded,
        excludedReason: excl.reason,
      });
    }

    await prisma.$transaction(async (tx) => {
      if (createdAssets.length > 0) {
        await tx.bulkImportAsset.createMany({ data: createdAssets });
      }
      for (const upg of upgradeUpdates) {
        await tx.bulkImportAsset.update({
          where: { id: upg.id },
          data: {
            cloudinaryUrl: upg.cloudinaryUrl,
            cloudinaryPublicId: upg.cloudinaryPublicId,
            uploadAdapter: "cloudinary",
            uploadStatus: upg.uploadStatus,
            localStorageKey: upg.localStorageKey,
            uploadError: null,
            isExcluded: upg.isExcluded,
            excludedReason: upg.excludedReason,
            ...(upg.width !== null ? { width: upg.width } : {}),
            ...(upg.height !== null ? { height: upg.height } : {}),
          },
        });
      }
      const mergedWarnings = Array.from(
        new Set([...(Array.isArray(meta.warnings) ? meta.warnings : []), ...warnings])
      );
      await tx.bulkImportBatch.update({
        where: { id: batchId },
        data: {
          imageArchiveName: input.archiveName || batch.imageArchiveName || "Cloudinary Direct Upload",
          summaryJson: {
            ...meta,
            warnings: mergedWarnings,
          } as unknown as Prisma.InputJsonValue,
        },
      });
    });

    const detail = await this.runMatchingAndValidation(batchId);
    return {
      ...detail,
      registrationStats: {
        registeredCount: createdAssets.length + upgradeUpdates.length,
        deduplicatedCount,
        excludedCount,
        warningsCount: warnings.length,
      },
    };
  }

  private static async applyImageIndexMetadataToAssets(
    batchId: string,
    imageIndex: ParsedImageIndexEntry[]
  ): Promise<void> {
    if (imageIndex.length === 0) return;
    const assets = await prisma.bulkImportAsset.findMany({ where: { batchId } });
    if (assets.length === 0) return;

    const indexByFilename = new Map(
      imageIndex.map((entry) => [entry.filename.trim().toLowerCase(), entry])
    );

    for (const asset of assets) {
      const entry = indexByFilename.get(asset.originalFilename.toLowerCase());
      const excl = isExcludedPosterAsset(
        asset.originalFilename,
        entry?.imageNumber ?? asset.imageIndex,
        entry?.catalogUse ?? null,
        entry?.visualIdentification ?? null
      );
      if (entry || excl.excluded !== asset.isExcluded) {
        await prisma.bulkImportAsset.update({
          where: { id: asset.id },
          data: {
            imageIndex: entry?.imageNumber ?? asset.imageIndex,
            isExcluded: excl.excluded,
            excludedReason: excl.reason,
            uploadStatus: excl.excluded
              ? "EXCLUDED"
              : asset.uploadStatus === "EXCLUDED"
              ? asset.cloudinaryUrl && asset.uploadAdapter === "cloudinary"
                ? "UPLOADED_CLOUDINARY"
                : "STAGED"
              : asset.uploadStatus,
          },
        });
      }
    }
  }

  public static async runMatchingAndValidation(batchId: string) {
    const batch = await prisma.bulkImportBatch.findUnique({
      where: { id: batchId },
      include: {
        items: { orderBy: { rowNumber: "asc" } },
        assets: { orderBy: [{ imageIndex: "asc" }, { originalFilename: "asc" }] },
      },
    });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);

    const normalizedBatchSkus = Array.from(
      new Set(batch.items.map((i) => i.sku.trim().toUpperCase()).filter(Boolean))
    );
    const [categories, existingProducts] = await Promise.all([
      prisma.category.findMany({ select: { slug: true, name: true, isActive: true } }),
      normalizedBatchSkus.length > 0
        ? prisma.product.findMany({
            where: {
              OR: normalizedBatchSkus.map((sku) => ({
                sku: { equals: sku, mode: "insensitive" as const },
              })),
            },
            select: { id: true, sku: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    const categoryByKey = new Map<string, { slug: string; name: string }>();
    for (const c of categories) {
      categoryByKey.set(c.slug.toLowerCase(), { slug: c.slug, name: c.name });
      categoryByKey.set(c.name.toLowerCase(), { slug: c.slug, name: c.name });
    }

    const existingProductBySku = new Map(existingProducts.map((p) => [p.sku.toUpperCase(), p]));
    const meta = getBatchSummaryMeta(batch.summaryJson);
    const imageIndex = Array.isArray(meta.imageIndex) ? meta.imageIndex : [];
    const indexNumToFilename = new Map(
      imageIndex.map((e) => [e.imageNumber, e.filename.trim().toLowerCase()])
    );

    type BatchAssetRecord = (typeof batch.assets)[number];
    const assetById = new Map(batch.assets.map((a) => [a.id, a]));
    const assetsByLowerFilename = new Map<string, BatchAssetRecord[]>();
    const assetsByImageIndex = new Map<number, BatchAssetRecord>();
    for (const a of batch.assets) {
      const key = a.originalFilename.toLowerCase();
      const list = assetsByLowerFilename.get(key) ?? [];
      list.push(a);
      assetsByLowerFilename.set(key, list);
      if (a.imageIndex !== null) {
        assetsByImageIndex.set(a.imageIndex, a);
      }
    }

    // Track duplicate SKUs within non-skipped rows
    const skuCountMap = new Map<string, number>();
    for (const it of batch.items) {
      if (it.skip) continue;
      const cleanSku = it.sku.trim().toUpperCase();
      if (cleanSku) {
        skuCountMap.set(cleanSku, (skuCountMap.get(cleanSku) ?? 0) + 1);
      }
    }

    // Pass 1: Image Matching for every item
    interface ComputedItemUpdate {
      id: string;
      sku: string;
      categorySlug: string | null;
      matchedMainAssetId: string | null;
      matchedGalleryIds: string[];
      candidateAssetIds: string[];
      matchConfidence: string | null;
      validationErrors: string[];
      validationWarnings: string[];
      status: BulkImportItemStatus;
    }

    const computed: ComputedItemUpdate[] = [];
    const mainAssetAssignments = new Map<string, string[]>();

    for (const item of batch.items) {
      const errors: string[] = [];
      const warnings: string[] = [];
      const cleanSku = item.sku.trim().toUpperCase();
      const rawObj =
        item.rawRowJson && typeof item.rawRowJson === "object" && !Array.isArray(item.rawRowJson)
          ? (item.rawRowJson as Record<string, unknown>)
          : {};

      const findAssetByIndexNum = (num: number) => {
        const direct = assetsByImageIndex.get(num);
        if (direct) return direct;
        const idxFilename = indexNumToFilename.get(num);
        if (idxFilename) {
          return assetsByLowerFilename.get(idxFilename)?.[0] ?? null;
        }
        return null;
      };

      let matchedMainId: string | null = item.matchedMainAssetId;
      let matchedGalleryIds: string[] = item.matchedGalleryIds.filter((id) => assetById.has(id));
      let candidateAssetIds: string[] = [];
      let matchConfidence = item.matchConfidence;

      const preserveManual =
        matchConfidence === "MANUAL" &&
        matchedMainId &&
        assetById.has(matchedMainId) &&
        !assetById.get(matchedMainId)?.isExcluded;

      if (!preserveManual && batch.assets.length > 0) {
        matchedMainId = null;
        matchedGalleryIds = [];
        matchConfidence = "NONE";

        const galleryNums = Array.isArray(rawObj.__galleryNumbers)
          ? (rawObj.__galleryNumbers as number[])
          : [];
        const mainNum = item.mainImageRef ? Number.parseInt(item.mainImageRef, 10) : NaN;
        const validMainNum = Number.isInteger(mainNum) && mainNum > 0 ? mainNum : null;

        // Priority 1: Explicit filenames in catalogue (`Image File(s)`)
        if (item.galleryImageRefs.length > 0) {
          const explicitMatches: BatchAssetRecord[] = [];
          for (const rawFile of item.galleryImageRefs) {
            const cleanBase = rawFile.replace(/\\/g, "/").split("/").pop()?.trim().toLowerCase() || "";
            if (!cleanBase) continue;
            const foundList = assetsByLowerFilename.get(cleanBase) ?? [];
            if (foundList.length === 0) {
              errors.push(`Explicit image file '${rawFile}' was not found in uploaded images.`);
            } else if (foundList.some((a) => a.isExcluded)) {
              errors.push(`Image '${rawFile}' is excluded (business poster / non-jewellery asset).`);
            } else {
              explicitMatches.push(foundList[0]);
            }
          }

          if (explicitMatches.length > 0) {
            let mainCandidate = explicitMatches[0];
            if (validMainNum !== null) {
              const idxFile = indexNumToFilename.get(validMainNum);
              const matchedExplicitMain = explicitMatches.find(
                (a) => a.imageIndex === validMainNum || (idxFile && a.originalFilename.toLowerCase() === idxFile)
              );
              if (matchedExplicitMain) {
                mainCandidate = matchedExplicitMain;
              }
            }
            matchedMainId = mainCandidate.id;
            matchedGalleryIds = explicitMatches
              .filter((a) => a.id !== mainCandidate.id)
              .map((a) => a.id);
            matchConfidence = "EXPLICIT_FILENAME";
          }
        }

        // Priority 2: Main Image # / Gallery Image #s via Image Index
        if (!matchedMainId && validMainNum !== null) {
          const mainFromIndex = findAssetByIndexNum(validMainNum);
          if (!mainFromIndex) {
            errors.push(`Main Image #${validMainNum} could not be matched to an uploaded image.`);
          } else if (mainFromIndex.isExcluded) {
            errors.push(`Main Image #${validMainNum} (${mainFromIndex.originalFilename}) is excluded (${mainFromIndex.excludedReason || "poster"}).`);
          } else {
            matchedMainId = mainFromIndex.id;
            matchConfidence = "MAIN_INDEX";
          }

          for (const gNum of galleryNums) {
            const gAsset = findAssetByIndexNum(gNum);
            if (!gAsset) {
              errors.push(`Gallery Image #${gNum} was not found in uploaded images.`);
            } else if (gAsset.isExcluded) {
              errors.push(`Gallery Image #${gNum} (${gAsset.originalFilename}) is excluded.`);
            } else if (gAsset.id !== matchedMainId && !matchedGalleryIds.includes(gAsset.id)) {
              matchedGalleryIds.push(gAsset.id);
            }
          }
        }

        // Priority 3: Exact SKU-based filenames (e.g. SHR-RNG-001.png, SHR-RNG-001_1.png, SHR-RNG-001-main.png)
        if (!matchedMainId && cleanSku) {
          const skuLower = cleanSku.toLowerCase();
          const skuMatches = batch.assets
            .filter((a) => {
              if (a.isExcluded) return false;
              const stem = a.originalFilename.replace(/\.[^.]+$/, "").toLowerCase();
              return (
                stem === skuLower ||
                stem.startsWith(`${skuLower}_`) ||
                stem.startsWith(`${skuLower}-`) ||
                stem.startsWith(`${skuLower} `)
              );
            })
            .sort((a, b) => a.originalFilename.localeCompare(b.originalFilename, undefined, { numeric: true }));

          if (skuMatches.length === 1) {
            matchedMainId = skuMatches[0].id;
            matchConfidence = "SKU_FILENAME";
          } else if (skuMatches.length > 1) {
            const primaryExplicit = skuMatches.filter((a) => {
              const stem = a.originalFilename.replace(/\.[^.]+$/, "").toLowerCase();
              return stem === skuLower || stem === `${skuLower}_1` || stem === `${skuLower}-1` || stem.endsWith("main");
            });

            if (primaryExplicit.length === 1) {
              matchedMainId = primaryExplicit[0].id;
              matchedGalleryIds = skuMatches
                .filter((a) => a.id !== primaryExplicit[0].id)
                .map((a) => a.id);
              matchConfidence = "SKU_FILENAME";
            } else {
              // Never guess among ambiguous multiple SKU matches
              matchConfidence = "AMBIGUOUS";
              candidateAssetIds = skuMatches.map((a) => a.id);
              errors.push(
                `Multiple matching images found for SKU '${cleanSku}' (${skuMatches.map((m) => m.originalFilename).join(", ")}). Please select the main image manually.`
              );
            }
          }
        }
      }

      // Track duplicate main image usage across non-skipped rows
      if (!item.skip && matchedMainId) {
        const owners = mainAssetAssignments.get(matchedMainId) ?? [];
        owners.push(cleanSku || `Row ${item.rowNumber}`);
        mainAssetAssignments.set(matchedMainId, owners);
      }

      // Field validation
      if (!cleanSku || cleanSku.length < 2 || cleanSku.length > 80) {
        errors.push("SKU is required (2-80 characters).");
      } else if ((skuCountMap.get(cleanSku) ?? 0) > 1 && !item.skip) {
        errors.push(`Duplicate SKU '${cleanSku}' detected inside this import batch.`);
      }

      if (!item.name.trim() || item.name.trim().length < 2) {
        errors.push("Product name is required.");
      }

      const matchedCategory = item.categoryInput.trim()
        ? categoryByKey.get(item.categoryInput.trim().toLowerCase()) ?? null
        : null;
      if (!matchedCategory) {
        errors.push(
          item.categoryInput.trim()
            ? `Category '${item.categoryInput}' does not match an existing store category.`
            : "Category is required."
        );
      }

      if (!item.description.trim() || item.description.trim().length < 5) {
        errors.push("Product description is required.");
      }

      if (typeof rawObj.__priceError === "string" && rawObj.__priceError && item.price === null) {
        errors.push(rawObj.__priceError);
      } else if (item.price === null || !Number.isInteger(item.price) || item.price <= 0) {
        errors.push("Selling price must be a positive valid INR number.");
      }

      if (!matchedMainId) {
        if (!errors.some((e) => e.includes("Multiple matching") || e.includes("Main Image #") || e.includes("Explicit image"))) {
          errors.push("Main product image is required and could not be matched automatically.");
        }
      } else {
        const mainAsset = assetById.get(matchedMainId);
        if (!mainAsset) {
          errors.push("Assigned main image no longer exists in batch assets.");
        } else if (mainAsset.isExcluded) {
          errors.push(`Assigned main image '${mainAsset.originalFilename}' is excluded (poster/non-jewellery).`);
        }
      }

      for (const gid of matchedGalleryIds) {
        const gAsset = assetById.get(gid);
        if (!gAsset) {
          errors.push("One or more assigned gallery images do not exist in batch assets.");
        } else if (gAsset.isExcluded) {
          errors.push(`Gallery image '${gAsset.originalFilename}' is excluded (poster/non-jewellery).`);
        }
      }

      const existingProduct = cleanSku ? existingProductBySku.get(cleanSku) : undefined;
      if (existingProduct && !item.createdProductId && !item.skip) {
        const updatePermitted = batch.importMode === "CREATE_OR_UPDATE" || item.allowUpdateExisting;
        if (!updatePermitted) {
          errors.push(
            `SKU '${cleanSku}' already exists in database ('${existingProduct.name}'). Skip this row or explicitly enable update mode.`
          );
        } else {
          warnings.push(`Explicit update enabled: will update existing product '${existingProduct.name}' (kept DRAFT).`);
        }
      }

      let nextStatus: BulkImportItemStatus;
      if (item.status === "IMPORTED" && item.createdProductId) {
        nextStatus = "IMPORTED";
      } else if (item.skip) {
        nextStatus = "SKIPPED";
      } else if (errors.length > 0) {
        nextStatus = "INVALID";
      } else if (item.status === "FAILED") {
        nextStatus = "FAILED";
      } else {
        nextStatus = "READY";
      }

      computed.push({
        id: item.id,
        sku: cleanSku,
        categorySlug: matchedCategory?.slug ?? null,
        matchedMainAssetId: matchedMainId,
        matchedGalleryIds,
        candidateAssetIds,
        matchConfidence: matchConfidence ?? null,
        validationErrors: Array.from(new Set(errors)),
        validationWarnings: warnings,
        status: nextStatus,
      });
    }

    // Attach duplicate main-image warnings across rows
    for (const c of computed) {
      if (c.matchedMainAssetId && mainAssetAssignments.has(c.matchedMainAssetId)) {
        const skusUsingSame = mainAssetAssignments.get(c.matchedMainAssetId)!;
        if (skusUsingSame.length > 1) {
          const assetName = assetById.get(c.matchedMainAssetId)?.originalFilename ?? c.matchedMainAssetId;
          c.validationWarnings.push(
            `Main image '${assetName}' is also assigned to ${skusUsingSame.filter((s) => s !== c.sku).join(", ")}. Verify before importing.`
          );
        }
      }
    }

    let validRows = 0;
    let invalidRows = 0;
    let skippedRows = 0;
    let importedRows = 0;
    let failedRows = 0;

    await prisma.$transaction(async (tx) => {
      for (const upd of computed) {
        if (upd.status === "READY") validRows += 1;
        else if (upd.status === "INVALID") invalidRows += 1;
        else if (upd.status === "SKIPPED") skippedRows += 1;
        else if (upd.status === "IMPORTED") importedRows += 1;
        else if (upd.status === "FAILED") failedRows += 1;

        await tx.bulkImportItem.update({
          where: { id: upd.id },
          data: {
            sku: upd.sku,
            categorySlug: upd.categorySlug,
            matchedMainAssetId: upd.matchedMainAssetId,
            matchedGalleryIds: upd.matchedGalleryIds,
            candidateAssetIds: upd.candidateAssetIds,
            matchConfidence: upd.matchConfidence,
            validationErrors: upd.validationErrors,
            validationWarnings: upd.validationWarnings,
            status: upd.status,
          },
        });
      }

      const nextBatchStatus: BulkImportStatus =
        batch.status === "CANCELLED"
          ? "CANCELLED"
          : batch.items.length === 0
          ? "UPLOADED"
          : importedRows > 0 && validRows === 0 && failedRows === 0
          ? "COMPLETED"
          : importedRows > 0 && failedRows > 0 && validRows === 0
          ? "PARTIALLY_COMPLETED"
          : "READY";

      await tx.bulkImportBatch.update({
        where: { id: batchId },
        data: {
          totalRows: batch.items.length,
          validRows,
          invalidRows,
          skippedRows,
          importedRows,
          failedRows,
          status: nextBatchStatus,
        },
      });
    });

    return this.getBatchDetail(batchId);
  }

  public static async updateItem(
    batchId: string,
    itemId: string,
    updates: {
      sku?: string;
      name?: string;
      category?: string;
      description?: string;
      price?: number | string | null;
      seoTitle?: string | null;
      seoDescription?: string | null;
      verificationNotes?: string | null;
      matchedMainAssetId?: string | null;
      matchedGalleryIds?: string[];
      skip?: boolean;
      allowUpdateExisting?: boolean;
    }
  ) {
    const item = await prisma.bulkImportItem.findFirst({
      where: { id: itemId, batchId },
    });
    if (!item) throw new DomainError(`Import item '${itemId}' not found in batch '${batchId}'.`, 404);
    if (item.status === "IMPORTED") {
      throw new DomainError("Already imported items cannot be modified inside the batch.", 409);
    }

    const data: Prisma.BulkImportItemUpdateInput = {};
    if (updates.sku !== undefined) data.sku = updates.sku.trim().toUpperCase();
    if (updates.name !== undefined) data.name = updates.name.trim();
    if (updates.category !== undefined) data.categoryInput = updates.category.trim();
    if (updates.description !== undefined) data.description = updates.description.trim();
    if (updates.seoTitle !== undefined) data.seoTitle = updates.seoTitle?.trim() || null;
    if (updates.seoDescription !== undefined) data.seoDescription = updates.seoDescription?.trim() || null;
    if (updates.verificationNotes !== undefined) data.verificationNotes = updates.verificationNotes?.trim() || null;
    if (updates.skip !== undefined) data.skip = Boolean(updates.skip);
    if (updates.allowUpdateExisting !== undefined) {
      data.allowUpdateExisting = Boolean(updates.allowUpdateExisting);
    }

    if (updates.price !== undefined) {
      if (updates.price === null || updates.price === "") {
        data.price = null;
      } else {
        const parsed = typeof updates.price === "number" ? updates.price : Number(String(updates.price).replace(/[₹,\s]/g, ""));
        data.price = Number.isInteger(parsed) && parsed > 0 ? parsed : null;
        if (data.price === null) {
          throw new DomainError("Selling price must be a positive integer in INR.", 400);
        }
      }
    }

    if (updates.matchedMainAssetId !== undefined) {
      if (updates.matchedMainAssetId === null || updates.matchedMainAssetId === "") {
        data.matchedMainAssetId = null;
        data.matchConfidence = "NONE";
      } else {
        const asset = await prisma.bulkImportAsset.findFirst({
          where: { id: updates.matchedMainAssetId, batchId },
        });
        if (!asset) throw new DomainError("Selected main image asset does not belong to this batch.", 400);
        if (asset.isExcluded) throw new DomainError("Excluded poster images cannot be assigned to products.", 400);
        data.matchedMainAssetId = asset.id;
        data.matchConfidence = "MANUAL";
      }
    }

    if (updates.matchedGalleryIds !== undefined) {
      const cleanGalleryIds: string[] = [];
      for (const gid of updates.matchedGalleryIds) {
        const asset = await prisma.bulkImportAsset.findFirst({
          where: { id: gid, batchId },
        });
        if (!asset || asset.isExcluded) continue;
        if (!cleanGalleryIds.includes(asset.id)) cleanGalleryIds.push(asset.id);
      }
      data.matchedGalleryIds = cleanGalleryIds;
    }

    // Clear previous failure status when admin edits row so it re-validates cleanly
    if (item.status === "FAILED") {
      data.status = "PENDING";
      data.importError = null;
    }

    await prisma.bulkImportItem.update({
      where: { id: item.id },
      data,
    });

    return this.runMatchingAndValidation(batchId);
  }

  public static async updateBatchSettings(
    batchId: string,
    input: { importMode?: BulkImportMode }
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new DomainError(`Cannot modify batch settings in '${batch.status}' state.`, 409);
    }

    if (input.importMode) {
      await prisma.bulkImportBatch.update({
        where: { id: batchId },
        data: { importMode: input.importMode },
      });
    }

    return this.runMatchingAndValidation(batchId);
  }

  public static async executeBatchChunk(
    batchId: string,
    actor: { userId: string; email: string },
    options: {
      confirm?: boolean;
      mode?: BulkImportMode;
      chunkSize?: number;
      fetchFn?: typeof fetch;
    }
  ) {
    if (options.confirm !== true) {
      throw new DomainError(
        "Explicit administrator confirmation (`confirm: true`) is required before importing products.",
        400
      );
    }

    const detailBefore = await this.getBatchDetail(batchId);
    if (!detailBefore) throw new DomainError(`Import batch '${batchId}' not found.`, 404);

    if (detailBefore.batch.status === "CANCELLED") {
      throw new DomainError("Cancelled import batches cannot be executed.", 409);
    }

    if (options.mode && options.mode !== detailBefore.batch.importMode) {
      await prisma.bulkImportBatch.update({
        where: { id: batchId },
        data: { importMode: options.mode },
      });
    }

    await this.runMatchingAndValidation(batchId);

    const batch = await prisma.bulkImportBatch.findUnique({
      where: { id: batchId },
      include: {
        items: {
          where: { status: "READY", skip: false },
          orderBy: { rowNumber: "asc" },
          take: Math.max(1, Math.min(25, options.chunkSize ?? 10)),
        },
        assets: true,
      },
    });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);

    if (batch.items.length === 0) {
      return this.finalizeBatchStatus(batchId);
    }

    await prisma.bulkImportBatch.update({
      where: { id: batchId },
      data: {
        status: "IMPORTING",
        startedAt: batch.startedAt ?? new Date(),
        errorMessage: null,
      },
    });

    const assetMap = new Map(batch.assets.map((a) => [a.id, a]));

    for (const item of batch.items) {
      try {
        // Batch/item-level idempotency: skip if product was already created by this item
        if (item.createdProductId) {
          const alreadyExists = await prisma.product.findUnique({
            where: { id: item.createdProductId },
            select: { id: true },
          });
          if (alreadyExists) {
            await prisma.bulkImportItem.update({
              where: { id: item.id },
              data: { status: "IMPORTED", importAction: "CREATED_DRAFT", importError: null },
            });
            continue;
          }
        }

        const mainAsset = item.matchedMainAssetId ? assetMap.get(item.matchedMainAssetId) : undefined;
        if (!mainAsset || mainAsset.isExcluded) {
          throw new Error("Matched main product image is missing or excluded.");
        }

        const orderedAssetIds = [
          mainAsset.id,
          ...item.matchedGalleryIds.filter((gid) => gid !== mainAsset.id),
        ];

        const uploadedUrls: string[] = [];
        for (const assetId of orderedAssetIds) {
          const asset = assetMap.get(assetId);
          if (!asset || asset.isExcluded) {
            throw new Error(`Image asset '${assetId}' is missing or excluded.`);
          }
          try {
            const uploaded = await uploadStagedAssetToStorage({
              batchId: batch.id,
              assetId: asset.id,
              sku: item.sku,
              safeFilename: asset.safeFilename,
              mimeType: asset.mimeType,
              sha256: asset.sha256,
              existingUrl: asset.cloudinaryUrl,
              existingPublicId: asset.cloudinaryPublicId,
              existingAdapter: asset.uploadAdapter,
              fetchFn: options.fetchFn,
            });

            const updatedAsset = await prisma.bulkImportAsset.update({
              where: { id: asset.id },
              data: {
                cloudinaryUrl: uploaded.url,
                cloudinaryPublicId: uploaded.publicId,
                uploadAdapter: uploaded.adapter,
                uploadStatus:
                  uploaded.adapter === "cloudinary" ? "UPLOADED_CLOUDINARY" : "UPLOADED_LOCAL_QA",
                uploadError: null,
              },
            });
            assetMap.set(asset.id, updatedAsset);
            uploadedUrls.push(uploaded.url);
          } catch (uploadErr) {
            const msg = uploadErr instanceof Error ? uploadErr.message : "Image upload failed.";
            await prisma.bulkImportAsset.update({
              where: { id: asset.id },
              data: { uploadStatus: "FAILED", uploadError: msg },
            });
            throw new Error(`Image upload failed (${asset.originalFilename}): ${msg}`);
          }
        }

        const mainImageUrl = uploadedUrls[0];
        const galleryUrls = uploadedUrls;
        const secondaryImageUrl = galleryUrls.length > 1 ? galleryUrls[1] : null;

        if (!item.categorySlug || !item.price || item.price <= 0) {
          throw new Error("Category and valid positive selling price are required.");
        }

        // Atomic product creation/update strictly as unpublished DRAFT (`ProductStatus.DRAFT`)
        await prisma.$transaction(async (tx) => {
          const category = await tx.category.findUnique({
            where: { slug: item.categorySlug! },
          });
          if (!category) {
            throw new Error(`Category '${item.categorySlug}' no longer exists.`);
          }

          const existingBySku = await tx.product.findFirst({
            where: { sku: { equals: item.sku, mode: "insensitive" } },
          });

          if (existingBySku) {
            const allowUpdate = batch.importMode === "CREATE_OR_UPDATE" || item.allowUpdateExisting;
            if (!allowUpdate) {
              throw new Error(`SKU '${item.sku}' already exists in database (CREATE_ONLY mode).`);
            }

            const existingSpecs =
              existingBySku.specifications &&
              typeof existingBySku.specifications === "object" &&
              !Array.isArray(existingBySku.specifications)
                ? (existingBySku.specifications as Record<string, unknown>)
                : {};

            const mergedSpecs: Record<string, unknown> = {
              ...existingSpecs,
              ...(buildNeutralSpecifications(item) as Record<string, unknown>),
            };

            const updatedProd = await tx.product.update({
              where: { id: existingBySku.id },
              data: {
                name: item.name,
                categoryId: category.id,
                categorySlug: category.slug,
                price: item.price!,
                originalPrice: Math.max(existingBySku.originalPrice, item.price!),
                description: item.description,
                image: mainImageUrl,
                secondaryImage: secondaryImageUrl,
                gallery: galleryUrls,
                status: ProductStatus.DRAFT,
                specifications: mergedSpecs as Prisma.InputJsonValue,
              },
            });

            if (existingBySku.status === ProductStatus.ACTIVE || existingBySku.categoryId !== category.id) {
              const activeCount = await tx.product.count({
                where: {
                  status: ProductStatus.ACTIVE,
                  OR: [{ categoryId: category.id }, { categorySlug: category.slug }],
                },
              });
              await tx.category.update({
                where: { id: category.id },
                data: { productCount: activeCount },
              });
            }

            await tx.bulkImportItem.update({
              where: { id: item.id },
              data: {
                status: "IMPORTED",
                createdProductId: updatedProd.id,
                importAction: "UPDATED_DRAFT",
                importError: null,
              },
            });
            return;
          }

          const baseSlug = slugifyProductName(item.name, item.sku);
          const slugTaken = await tx.product.findUnique({
            where: { slug: baseSlug },
            select: { id: true },
          });
          const uniqueSlug = slugTaken
            ? `${baseSlug}-${item.sku.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
            : baseSlug;

          const newId = `shr-${crypto.randomBytes(4).toString("hex")}`;
          const createdProd = await tx.product.create({
            data: {
              id: newId,
              slug: uniqueSlug,
              sku: item.sku,
              name: item.name,
              categoryId: category.id,
              categorySlug: category.slug,
              price: item.price!,
              originalPrice: item.price!,
              matchSilverPrice: false,
              referenceSilverRate: null,
              stock: 0,
              image: mainImageUrl,
              secondaryImage: secondaryImageUrl,
              gallery: galleryUrls,
              description: item.description,
              specifications: buildNeutralSpecifications(item),
              finishOptions: [],
              sizeOptions: [],
              status: ProductStatus.DRAFT,
              isNewArrival: false,
              isBestseller: false,
              rating: 0,
              reviewCount: 0,
            },
          });

          await tx.bulkImportItem.update({
            where: { id: item.id },
            data: {
              status: "IMPORTED",
              createdProductId: createdProd.id,
              importAction: "CREATED_DRAFT",
              importError: null,
            },
          });
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Product import failed.";
        await prisma.bulkImportItem.update({
          where: { id: item.id },
          data: {
            status: "FAILED",
            importAction: "FAILED",
            importError: errorMsg,
          },
        });
      }
    }

    return this.finalizeBatchStatus(batchId);
  }

  private static async finalizeBatchStatus(batchId: string) {
    const items = await prisma.bulkImportItem.findMany({ where: { batchId } });
    let readyCount = 0;
    let invalidCount = 0;
    let skippedCount = 0;
    let importedCount = 0;
    let failedCount = 0;

    for (const it of items) {
      if (it.status === "READY") readyCount += 1;
      else if (it.status === "INVALID") invalidCount += 1;
      else if (it.status === "SKIPPED" || it.skip) skippedCount += 1;
      else if (it.status === "IMPORTED") importedCount += 1;
      else if (it.status === "FAILED") failedCount += 1;
    }

    let nextStatus: BulkImportStatus;
    if (readyCount > 0) {
      nextStatus = "IMPORTING";
    } else if (importedCount > 0 && failedCount === 0 && invalidCount === 0) {
      nextStatus = "COMPLETED";
    } else if (importedCount > 0 && (failedCount > 0 || invalidCount > 0)) {
      nextStatus = "PARTIALLY_COMPLETED";
    } else if (failedCount > 0) {
      nextStatus = "FAILED";
    } else {
      nextStatus = "READY";
    }

    await prisma.bulkImportBatch.update({
      where: { id: batchId },
      data: {
        totalRows: items.length,
        validRows: readyCount,
        invalidRows: invalidCount,
        skippedRows: skippedCount,
        importedRows: importedCount,
        failedRows: failedCount,
        status: nextStatus,
        ...(nextStatus === "COMPLETED" || nextStatus === "PARTIALLY_COMPLETED" || nextStatus === "FAILED"
          ? { completedAt: new Date() }
          : {}),
      },
    });

    return this.getBatchDetail(batchId);
  }

  public static async retryFailedItems(
    batchId: string,
    actor: { userId: string; email: string },
    options: { itemIds?: string[]; chunkSize?: number; fetchFn?: typeof fetch } = {}
  ) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "CANCELLED") {
      throw new DomainError("Cancelled batches cannot be retried.", 409);
    }

    await prisma.bulkImportItem.updateMany({
      where: {
        batchId,
        status: "FAILED",
        ...(options.itemIds && options.itemIds.length > 0 ? { id: { in: options.itemIds } } : {}),
      },
      data: {
        status: "PENDING",
        importError: null,
      },
    });

    await this.runMatchingAndValidation(batchId);
    return this.executeBatchChunk(batchId, actor, {
      confirm: true,
      chunkSize: options.chunkSize,
      fetchFn: options.fetchFn,
    });
  }

  public static async cancelBatch(batchId: string) {
    const batch = await prisma.bulkImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) throw new DomainError(`Import batch '${batchId}' not found.`, 404);
    if (batch.status === "COMPLETED") {
      throw new DomainError("Completed import batches cannot be cancelled.", 409);
    }

    await prisma.bulkImportBatch.update({
      where: { id: batchId },
      data: {
        status: "CANCELLED",
        completedAt: new Date(),
      },
    });

    return this.getBatchDetail(batchId);
  }

  public static async getBatchAssetForPreview(batchId: string, assetId: string) {
    return prisma.bulkImportAsset.findFirst({
      where: { id: assetId, batchId },
    });
  }
}
