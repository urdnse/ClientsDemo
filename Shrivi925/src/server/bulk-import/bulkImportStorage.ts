import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import {
  CloudinaryConfigError,
  getCloudinaryConfig,
  isCloudinaryConfigured,
} from "../security/cloudinary";
import { BulkImportSecurityError } from "./bulkImportSecurity";

const STAGING_ROOT = path.resolve(os.tmpdir(), "shrivi-bulk-import-staging");
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]{1,140}$/;

function assertWithinStagingRoot(resolvedPath: string): void {
  const normalizedRoot = STAGING_ROOT.endsWith(path.sep) ? STAGING_ROOT : `${STAGING_ROOT}${path.sep}`;
  if (!resolvedPath.startsWith(normalizedRoot)) {
    throw new BulkImportSecurityError("Unsafe staging path outside controlled directory.");
  }
}

export function resolveStagedAssetPath(batchId: string, safeFilename: string): string {
  const cleanBatch = batchId.trim();
  const cleanFile = safeFilename.trim();
  if (!SAFE_SEGMENT_RE.test(cleanBatch) || !SAFE_SEGMENT_RE.test(cleanFile) || cleanFile.includes("..")) {
    throw new BulkImportSecurityError("Invalid staged asset identifier.");
  }
  const target = path.resolve(STAGING_ROOT, cleanBatch, cleanFile);
  assertWithinStagingRoot(target);
  return target;
}

export function writeStagedAssetFile(
  batchId: string,
  safeFilename: string,
  buffer: Buffer
): { localStorageKey: string; absolutePath: string } {
  const target = resolveStagedAssetPath(batchId, safeFilename);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buffer);
  return {
    localStorageKey: `${batchId}/${safeFilename}`,
    absolutePath: target,
  };
}

export function readStagedAssetFile(batchId: string, safeFilename: string): Buffer | null {
  try {
    const target = resolveStagedAssetPath(batchId, safeFilename);
    if (!fs.existsSync(target)) return null;
    return fs.readFileSync(target);
  } catch {
    return null;
  }
}

export function normalizeSkuFolderSegment(sku: string): string {
  const cleaned = sku
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "UNASSIGNED";
}

export interface UploadedBulkAssetResult {
  url: string;
  publicId: string;
  adapter: "cloudinary" | "local_qa_mock";
  deduplicated?: boolean;
}

/**
 * Uploads a validated staged product image either to Cloudinary (`shrivi/products/{SKU}/`)
 * using server-only credentials or, in non-production local QA when Cloudinary env vars are
 * intentionally absent, registers a clearly labelled `local_qa_mock` reference.
 */
export async function uploadStagedAssetToStorage(params: {
  batchId: string;
  assetId: string;
  sku: string;
  safeFilename: string;
  mimeType: string;
  sha256: string;
  existingUrl?: string | null;
  existingPublicId?: string | null;
  existingAdapter?: string | null;
  fetchFn?: typeof fetch;
}): Promise<UploadedBulkAssetResult> {
  const skuFolder = normalizeSkuFolderSegment(params.sku);
  const cloudinaryReady = isCloudinaryConfigured();

  if (cloudinaryReady && params.existingUrl && params.existingPublicId && params.existingAdapter === "cloudinary") {
    return {
      url: params.existingUrl,
      publicId: params.existingPublicId,
      adapter: "cloudinary",
      deduplicated: true,
    };
  }

  if (!cloudinaryReady) {
    if (process.env.NODE_ENV === "production") {
      throw new CloudinaryConfigError(
        "Cloudinary credentials are required to upload bulk import images in production."
      );
    }

    return {
      url: `/api/v1/bulk-import/qa-mock-assets/${encodeURIComponent(params.batchId)}/${encodeURIComponent(params.assetId)}`,
      publicId: `qa-mock/shrivi/products/${skuFolder}/${params.sha256.slice(0, 12)}`,
      adapter: "local_qa_mock",
      deduplicated: Boolean(params.existingUrl && params.existingAdapter === "local_qa_mock"),
    };
  }

  const buffer = readStagedAssetFile(params.batchId, params.safeFilename);
  if (!buffer) {
    throw new BulkImportSecurityError(
      `Staged local image '${params.safeFilename}' could not be found on disk for retry/upload.`,
      409
    );
  }

  const config = getCloudinaryConfig();
  const folder = `shrivi/products/${skuFolder}`;
  const publicIdLeaf = `${skuFolder.toLowerCase()}_${params.sha256.slice(0, 12)}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = "jpg,jpeg,png,webp";

  // Alphabetical signing order required by Cloudinary Upload API
  const toSign = `allowed_formats=${allowedFormats}&folder=${folder}&overwrite=false&public_id=${publicIdLeaf}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: params.mimeType });
  formData.append("file", blob, params.safeFilename);
  formData.append("api_key", config.apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("public_id", publicIdLeaf);
  formData.append("overwrite", "false");
  formData.append("allowed_formats", allowedFormats);
  formData.append("signature", signature);

  const fetcher = params.fetchFn ?? fetch;
  let lastError = "Cloudinary upload failed.";

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetcher(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const json = (await res.json().catch(() => null)) as {
        secure_url?: unknown;
        public_id?: unknown;
        error?: { message?: string };
      } | null;

      if (res.ok && typeof json?.secure_url === "string" && typeof json?.public_id === "string") {
        return {
          url: json.secure_url,
          publicId: json.public_id,
          adapter: "cloudinary",
        };
      }

      lastError =
        json?.error?.message || `Cloudinary rejected image upload (HTTP ${res.status}).`;

      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        break;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error reaching Cloudinary.";
    }
  }

  throw new Error(lastError);
}
