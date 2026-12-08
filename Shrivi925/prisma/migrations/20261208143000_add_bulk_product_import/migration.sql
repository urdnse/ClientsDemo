-- CreateEnum
CREATE TYPE "BulkImportStatus" AS ENUM ('UPLOADED', 'VALIDATING', 'READY', 'IMPORTING', 'PARTIALLY_COMPLETED', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BulkImportItemStatus" AS ENUM ('PENDING', 'READY', 'INVALID', 'SKIPPED', 'UPLOADING_IMAGES', 'IMPORTED', 'FAILED');

-- CreateEnum
CREATE TYPE "BulkImportMode" AS ENUM ('CREATE_ONLY', 'CREATE_OR_UPDATE');

-- CreateTable
CREATE TABLE "BulkImportBatch" (
    "id" TEXT NOT NULL,
    "catalogueFilename" TEXT NOT NULL,
    "imageArchiveName" TEXT,
    "status" "BulkImportStatus" NOT NULL DEFAULT 'UPLOADED',
    "importMode" "BulkImportMode" NOT NULL DEFAULT 'CREATE_ONLY',
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "validRows" INTEGER NOT NULL DEFAULT 0,
    "invalidRows" INTEGER NOT NULL DEFAULT 0,
    "skippedRows" INTEGER NOT NULL DEFAULT 0,
    "importedRows" INTEGER NOT NULL DEFAULT 0,
    "failedRows" INTEGER NOT NULL DEFAULT 0,
    "createdByUserId" TEXT NOT NULL,
    "createdByEmail" TEXT NOT NULL,
    "columnMapping" JSONB NOT NULL DEFAULT '{}',
    "summaryJson" JSONB,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "BulkImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BulkImportAsset" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "safeFilename" TEXT NOT NULL,
    "imageIndex" INTEGER,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sha256" TEXT NOT NULL,
    "localStorageKey" TEXT NOT NULL,
    "uploadStatus" TEXT NOT NULL DEFAULT 'STAGED',
    "cloudinaryUrl" TEXT,
    "cloudinaryPublicId" TEXT,
    "uploadAdapter" TEXT,
    "uploadError" TEXT,
    "isExcluded" BOOLEAN NOT NULL DEFAULT false,
    "excludedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BulkImportAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BulkImportItem" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "categoryInput" TEXT NOT NULL,
    "categorySlug" TEXT,
    "description" TEXT NOT NULL,
    "price" INTEGER,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "verificationNotes" TEXT,
    "mainImageRef" TEXT,
    "galleryImageRefs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "matchedMainAssetId" TEXT,
    "matchedGalleryIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "candidateAssetIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "matchConfidence" TEXT,
    "status" "BulkImportItemStatus" NOT NULL DEFAULT 'PENDING',
    "skip" BOOLEAN NOT NULL DEFAULT false,
    "allowUpdateExisting" BOOLEAN NOT NULL DEFAULT false,
    "validationErrors" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "validationWarnings" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdProductId" TEXT,
    "importAction" TEXT,
    "importError" TEXT,
    "rawRowJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BulkImportItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BulkImportBatch_status_idx" ON "BulkImportBatch"("status");

-- CreateIndex
CREATE INDEX "BulkImportBatch_createdByUserId_idx" ON "BulkImportBatch"("createdByUserId");

-- CreateIndex
CREATE INDEX "BulkImportBatch_createdAt_idx" ON "BulkImportBatch"("createdAt");

-- CreateIndex
CREATE INDEX "BulkImportAsset_batchId_idx" ON "BulkImportAsset"("batchId");

-- CreateIndex
CREATE INDEX "BulkImportAsset_batchId_originalFilename_idx" ON "BulkImportAsset"("batchId", "originalFilename");

-- CreateIndex
CREATE UNIQUE INDEX "BulkImportAsset_batchId_safeFilename_key" ON "BulkImportAsset"("batchId", "safeFilename");

-- CreateIndex
CREATE INDEX "BulkImportItem_batchId_idx" ON "BulkImportItem"("batchId");

-- CreateIndex
CREATE INDEX "BulkImportItem_batchId_sku_idx" ON "BulkImportItem"("batchId", "sku");

-- CreateIndex
CREATE INDEX "BulkImportItem_batchId_status_idx" ON "BulkImportItem"("batchId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BulkImportItem_batchId_rowNumber_key" ON "BulkImportItem"("batchId", "rowNumber");

-- AddForeignKey
ALTER TABLE "BulkImportAsset" ADD CONSTRAINT "BulkImportAsset_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "BulkImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BulkImportItem" ADD CONSTRAINT "BulkImportItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "BulkImportBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

