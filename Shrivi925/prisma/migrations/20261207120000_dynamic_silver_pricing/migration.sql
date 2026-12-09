-- Additive migration for minimal dynamic silver pricing support
-- Adds opt-in dynamic pricing fields to Product (defaulting existing rows to OFF)
-- and SilverRateConfig singleton table for admin-managed silver market rates.

ALTER TABLE "Product"
  ADD COLUMN "matchSilverPrice" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "referenceSilverRate" DECIMAL(12,2);

CREATE TABLE "SilverRateConfig" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "rate" DECIMAL(12,2) NOT NULL,
  "purity" TEXT NOT NULL DEFAULT '925',
  "unit" TEXT NOT NULL DEFAULT 'INR_PER_10G',
  "source" TEXT NOT NULL DEFAULT 'Manual Admin Entry',
  "updatedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "SilverRateConfig_pkey" PRIMARY KEY ("id")
);
