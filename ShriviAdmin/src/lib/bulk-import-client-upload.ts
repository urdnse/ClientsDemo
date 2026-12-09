import { Unzip, UnzipInflate } from "fflate";
import type {
  AdminBulkImportBatchDetail,
  AdminBulkImportRegisterAssetInput,
  AdminUploadFolder,
  AdminUploadSignResult,
} from "./api-client";

export interface DirectApiResponse<T = unknown> {
  success: boolean;
  status?: number;
  data?: T;
  error?: string;
}

export const MAX_ZIP_ARCHIVE_BYTES = 220 * 1024 * 1024;
export const MAX_ZIP_ENTRIES = 600;
export const MAX_SINGLE_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_TOTAL_DECOMPRESSED_BYTES = 380 * 1024 * 1024;
export const MAX_COMPRESSION_RATIO = 120;
export const MIN_IMAGE_DIMENSION_PX = 50;
export const MAX_IMAGE_DIMENSION_PX = 10_000;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const REGISTER_CHUNK_SIZE = 5;

export const KNOWN_EXCLUDED_POSTER_FILENAMES = new Set([
  "file_00000000e8288211b2ebc0ddb55e4d52.png",
]);

const ALLOWED_IMAGE_EXTENSIONS: Record<string, "image/jpeg" | "image/png" | "image/webp"> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const DISALLOWED_EXECUTABLE_EXTENSIONS = new Set([
  ".exe", ".bat", ".cmd", ".sh", ".ps1", ".js", ".mjs", ".cjs", ".ts",
  ".php", ".py", ".rb", ".pl", ".html", ".htm", ".svg", ".dll", ".so",
  ".dylib", ".msi", ".vbs", ".jar", ".com", ".scr",
]);

export interface ClientExtractedImage {
  originalFilename: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  byteSize: number;
  width: number;
  height: number;
  sha256: string;
  bytes: Uint8Array;
  isKnownExcludedPoster: boolean;
}

export interface ClientZipExtractionResult {
  images: ClientExtractedImage[];
  warnings: string[];
}

export interface CloudinaryRawUploadResponse {
  public_id?: unknown;
  version?: unknown;
  signature?: unknown;
  resource_type?: unknown;
  secure_url?: unknown;
  format?: unknown;
  bytes?: unknown;
  error?: { message?: string };
}

function getExt(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

export function sanitizeClientArchiveEntryName(
  rawEntryName: string,
  externalAttr = 0
):
  | { kind: "image"; cleanName: string; ext: string }
  | { kind: "skip_meta" }
  | { kind: "reject"; reason: string } {
  if (!rawEntryName || rawEntryName.includes("\0")) {
    return { kind: "reject", reason: "Entry contains empty name or null byte." };
  }

  const unixMode = (externalAttr >>> 16) & 0o170000;
  if (unixMode === 0o120000) {
    return { kind: "reject", reason: "Symbolic links inside ZIP archives are forbidden." };
  }

  const normalized = rawEntryName.replace(/\\/g, "/");
  if (normalized.endsWith("/")) {
    return { kind: "skip_meta" };
  }

  if (
    normalized.startsWith("/") ||
    /^[a-zA-Z]:/.test(normalized) ||
    normalized.split("/").some((seg) => seg === ".." || seg === ".")
  ) {
    return {
      kind: "reject",
      reason: `Unsafe path traversal entry '${rawEntryName}' rejected.`,
    };
  }

  const parts = normalized.split("/");
  const basename = (parts[parts.length - 1] || "").trim();
  if (normalized.startsWith("__MACOSX/") || basename === ".DS_Store") {
    return { kind: "skip_meta" };
  }

  if (!basename || basename.length > 180 || basename.startsWith(".")) {
    return { kind: "reject", reason: `Invalid filename '${rawEntryName}'.` };
  }

  const ext = getExt(basename);
  if (!ext || DISALLOWED_EXECUTABLE_EXTENSIONS.has(ext)) {
    return { kind: "reject", reason: `Disallowed or executable file '${basename}' rejected.` };
  }

  if (!(ext in ALLOWED_IMAGE_EXTENSIONS)) {
    return {
      kind: "reject",
      reason: `Unsupported file format '${basename}'. Only JPG, JPEG, PNG, and WebP images are allowed.`,
    };
  }

  return { kind: "image", cleanName: basename, ext };
}

function readUInt16BE(buf: Uint8Array, off: number): number {
  return (buf[off] << 8) | buf[off + 1];
}

function readUInt32BE(buf: Uint8Array, off: number): number {
  return ((buf[off] << 24) | (buf[off + 1] << 16) | (buf[off + 2] << 8) | buf[off + 3]) >>> 0;
}

function readUInt16LE(buf: Uint8Array, off: number): number {
  return buf[off] | (buf[off + 1] << 8);
}

function asciiAt(buf: Uint8Array, start: number, len: number): string {
  let out = "";
  for (let i = 0; i < len && start + i < buf.length; i++) {
    out += String.fromCharCode(buf[start + i]);
  }
  return out;
}

function readPngDimensions(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  if (
    buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47 ||
    buf[4] !== 0x0d || buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a
  ) {
    return null;
  }
  if (asciiAt(buf, 12, 4) !== "IHDR") return null;
  return { width: readUInt32BE(buf, 16), height: readUInt32BE(buf, 20) };
}

function readJpegDimensions(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;
    const marker = buf[offset++];
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 1 >= buf.length) break;
    const segmentLen = readUInt16BE(buf, offset);
    if (segmentLen < 2 || offset + segmentLen > buf.length) break;
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (offset + 6 < buf.length) {
        return {
          height: readUInt16BE(buf, offset + 3),
          width: readUInt16BE(buf, offset + 5),
        };
      }
      break;
    }
    offset += segmentLen;
  }
  return null;
}

function readWebpDimensions(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.length < 30) return null;
  if (asciiAt(buf, 0, 4) !== "RIFF" || asciiAt(buf, 8, 4) !== "WEBP") return null;
  const chunk = asciiAt(buf, 12, 4);
  if (chunk === "VP8 " && buf.length >= 30) {
    return {
      width: readUInt16LE(buf, 26) & 0x3fff,
      height: readUInt16LE(buf, 28) & 0x3fff,
    };
  }
  if (chunk === "VP8L" && buf.length >= 25 && buf[20] === 0x2f) {
    const b1 = buf[21], b2 = buf[22], b3 = buf[23], b4 = buf[24];
    return {
      width: 1 + (((b2 & 0x3f) << 8) | b1),
      height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
    };
  }
  if (chunk === "VP8X" && buf.length >= 30) {
    return {
      width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
      height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
    };
  }
  return null;
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function inspectClientImageBytes(
  bytes: Uint8Array,
  filenameForError: string
): Promise<Omit<ClientExtractedImage, "originalFilename" | "bytes">> {
  if (!bytes || bytes.length === 0) {
    throw new Error(`File '${filenameForError}' is empty.`);
  }
  if (bytes.length > MAX_SINGLE_IMAGE_BYTES) {
    throw new Error(`Image '${filenameForError}' exceeds the 5 MB per-file size limit.`);
  }

  let mimeType: "image/jpeg" | "image/png" | "image/webp" | null = null;
  let dims: { width: number; height: number } | null = null;

  const png = readPngDimensions(bytes);
  if (png) {
    mimeType = "image/png";
    dims = png;
  } else {
    const jpeg = readJpegDimensions(bytes);
    if (jpeg) {
      mimeType = "image/jpeg";
      dims = jpeg;
    } else {
      const webp = readWebpDimensions(bytes);
      if (webp) {
        mimeType = "image/webp";
        dims = webp;
      }
    }
  }

  if (!mimeType || !dims) {
    throw new Error(
      `File '${filenameForError}' does not contain valid JPEG, PNG, or WebP image headers.`
    );
  }

  if (
    dims.width < MIN_IMAGE_DIMENSION_PX ||
    dims.height < MIN_IMAGE_DIMENSION_PX ||
    dims.width > MAX_IMAGE_DIMENSION_PX ||
    dims.height > MAX_IMAGE_DIMENSION_PX ||
    dims.width * dims.height > MAX_IMAGE_PIXELS
  ) {
    throw new Error(
      `Image '${filenameForError}' dimensions (${dims.width}x${dims.height}) are outside safe bounds.`
    );
  }

  return {
    mimeType,
    byteSize: bytes.length,
    width: dims.width,
    height: dims.height,
    sha256: await sha256Hex(bytes),
    isKnownExcludedPoster: KNOWN_EXCLUDED_POSTER_FILENAMES.has(
      filenameForError.trim().toLowerCase()
    ),
  };
}

export async function extractSafeImagesFromZipBytes(
  zipBytes: Uint8Array
): Promise<ClientZipExtractionResult> {
  if (zipBytes.length === 0) {
    throw new Error("Uploaded ZIP archive is empty.");
  }
  if (zipBytes.length > MAX_ZIP_ARCHIVE_BYTES) {
    throw new Error("ZIP archive exceeds maximum allowed size (220 MB).");
  }

  const warnings: string[] = [];
  const rawEntries: Array<{ cleanName: string; bytes: Uint8Array }> = [];
  let entryCount = 0;
  let totalDecompressed = 0;

  const unzip = new Unzip((file) => {
    entryCount += 1;
    if (entryCount > MAX_ZIP_ENTRIES) {
      throw new Error("ZIP archive exceeds maximum allowed file count (600 entries).");
    }

    if ((file.originalSize ?? 0) > MAX_SINGLE_IMAGE_BYTES) {
      warnings.push(`${file.name}: Exceeds 5 MB per-image limit.`);
      return;
    }
    if (
      file.size &&
      file.originalSize &&
      file.size > 0 &&
      file.originalSize / file.size > MAX_COMPRESSION_RATIO
    ) {
      throw new Error(`ZIP entry '${file.name}' triggered zip-bomb compression ratio protection.`);
    }

    const check = sanitizeClientArchiveEntryName(
      file.name,
      (file as unknown as { attrs?: number }).attrs ?? 0
    );
    if (check.kind === "skip_meta") return;
    if (check.kind === "reject") {
      warnings.push(`${file.name}: ${check.reason}`);
      return;
    }

    const chunks: Uint8Array[] = [];
    let entryBytes = 0;
    file.ondata = (err, data, final) => {
      if (err) {
        warnings.push(`${check.cleanName}: Decompression error (${err.message}).`);
        return;
      }
      if (data && data.length > 0) {
        entryBytes += data.length;
        totalDecompressed += data.length;
        if (entryBytes > MAX_SINGLE_IMAGE_BYTES) {
          throw new Error(`Image '${check.cleanName}' exceeds 5 MB limit.`);
        }
        if (totalDecompressed > MAX_TOTAL_DECOMPRESSED_BYTES) {
          throw new Error("ZIP archive exceeds total decompressed safety limit (380 MB).");
        }
        chunks.push(data);
      }
      if (final) {
        const merged = new Uint8Array(entryBytes);
        let pos = 0;
        for (const chunk of chunks) {
          merged.set(chunk, pos);
          pos += chunk.length;
        }
        rawEntries.push({ cleanName: check.cleanName, bytes: merged });
      }
    };
    file.start();
  });

  unzip.register(UnzipInflate);
  unzip.push(zipBytes, true);

  const images: ClientExtractedImage[] = [];
  for (const entry of rawEntries) {
    try {
      const info = await inspectClientImageBytes(entry.bytes, entry.cleanName);
      images.push({
        originalFilename: entry.cleanName,
        bytes: entry.bytes,
        ...info,
      });
    } catch (err) {
      warnings.push(
        `${entry.cleanName}: ${err instanceof Error ? err.message : "Invalid image file."}`
      );
    }
  }

  return { images, warnings };
}

function defaultUploadToCloudinary(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  sign: AdminUploadSignResult
): Promise<CloudinaryRawUploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: mimeType });
    formData.append("file", blob, filename);
    formData.append("api_key", sign.apiKey);
    formData.append("timestamp", String(sign.timestamp));
    formData.append("signature", sign.signature);
    formData.append("folder", sign.folder);
    formData.append("allowed_formats", sign.allowedFormats);

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as CloudinaryRawUploadResponse;
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed?.error?.message || `Cloudinary upload failed (${xhr.status}).`));
        }
      } catch {
        reject(new Error(`Unexpected Cloudinary response (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading image directly to Cloudinary."));
    xhr.open("POST", sign.uploadUrl, true);
    xhr.send(formData);
  });
}

export async function prepareAndUploadBulkImagesDirect(params: {
  batchId: string;
  files: File[];
  signUpload: (input: {
    folder: AdminUploadFolder;
    mimeType: string;
    fileSize: number;
  }) => Promise<DirectApiResponse<AdminUploadSignResult>>;
  registerAssets: (
    batchId: string,
    input: {
      archiveName?: string;
      warnings?: string[];
      assets: AdminBulkImportRegisterAssetInput[];
    }
  ) => Promise<DirectApiResponse<AdminBulkImportBatchDetail>>;
  uploadToCloudinary?: (
    bytes: Uint8Array,
    filename: string,
    mimeType: string,
    sign: AdminUploadSignResult
  ) => Promise<CloudinaryRawUploadResponse>;
  onProgress?: (statusText: string) => void;
}): Promise<DirectApiResponse<AdminBulkImportBatchDetail>> {
  const extracted: ClientExtractedImage[] = [];
  const allWarnings: string[] = [];
  let archiveName: string | undefined;

  for (const file of params.files) {
    const lowerName = file.name.toLowerCase();
    const rawBytes = new Uint8Array(await file.arrayBuffer());
    if (lowerName.endsWith(".zip")) {
      archiveName = archiveName ?? file.name;
      params.onProgress?.(`Extracting "${file.name}" securely in browser...`);
      const res = await extractSafeImagesFromZipBytes(rawBytes);
      extracted.push(...res.images);
      allWarnings.push(...res.warnings);
    } else {
      const cleanName = file.name.replace(/\\/g, "/").split("/").pop()?.trim() || "";
      if (!cleanName || cleanName.includes("..")) {
        allWarnings.push(`${file.name}: Invalid filename.`);
        continue;
      }
      try {
        const info = await inspectClientImageBytes(rawBytes, cleanName);
        extracted.push({ originalFilename: cleanName, bytes: rawBytes, ...info });
      } catch (err) {
        allWarnings.push(
          `${cleanName}: ${err instanceof Error ? err.message : "Unsupported image file."}`
        );
      }
    }
  }

  if (extracted.length === 0) {
    return {
      success: false,
      status: 400,
      error:
        allWarnings[0] || "No valid JPG, JPEG, PNG, or WebP images were found in the selection.",
    };
  }

  const uploader = params.uploadToCloudinary ?? defaultUploadToCloudinary;
  const usableCount = extracted.filter((e) => !e.isKnownExcludedPoster).length;
  const totalToRegister = extracted.length;
  let pendingUploads: AdminBulkImportRegisterAssetInput[] = [];
  const pendingExcluded: AdminBulkImportRegisterAssetInput[] = [];
  let uploadedSoFar = 0;
  let registeredSoFar = 0;
  let sentFirstWarnings = false;
  let latestDetailResponse: DirectApiResponse<AdminBulkImportBatchDetail> = {
    success: false,
    status: 500,
    error: "No assets registered.",
  };

  const flushChunk = async (
    chunk: AdminBulkImportRegisterAssetInput[]
  ): Promise<DirectApiResponse<AdminBulkImportBatchDetail> | null> => {
    if (chunk.length === 0) return null;
    registeredSoFar += chunk.length;
    params.onProgress?.(
      `Registering ${Math.min(registeredSoFar, totalToRegister)} of ${totalToRegister} asset(s)...`
    );
    const warningsPayload = !sentFirstWarnings ? allWarnings : undefined;
    sentFirstWarnings = true;
    const regRes = await params.registerAssets(params.batchId, {
      archiveName: archiveName || "Cloudinary Direct Upload",
      warnings: warningsPayload,
      assets: chunk,
    });
    if (regRes.success && regRes.data) {
      latestDetailResponse = regRes;
    }
    return regRes;
  };

  const flushCompletedUploadsOnError = async () => {
    if (pendingUploads.length === 0) return;
    const partial = pendingUploads;
    pendingUploads = [];
    try {
      await flushChunk(partial);
    } catch {
      // Preserve primary upload failure error when checkpoint flush also fails.
    }
  };

  for (const img of extracted) {
    if (img.isKnownExcludedPoster) {
      pendingExcluded.push({
        originalFilename: img.originalFilename,
        excludedOnly: true,
        mimeType: img.mimeType,
        byteSize: img.byteSize,
        width: img.width,
        height: img.height,
        sha256: img.sha256,
      });
      continue;
    }

    uploadedSoFar += 1;
    params.onProgress?.(
      `Uploading image ${uploadedSoFar} of ${usableCount} directly to Cloudinary (${img.originalFilename})...`
    );

    const signRes = await params.signUpload({
      folder: "shrivi/products",
      mimeType: img.mimeType,
      fileSize: img.byteSize,
    });
    if (!signRes.success || !signRes.data) {
      await flushCompletedUploadsOnError();
      return {
        success: false,
        status: signRes.status || 500,
        error: signRes.error || `Failed to authorize Cloudinary upload for '${img.originalFilename}'.`,
      };
    }

    let cloudRes: CloudinaryRawUploadResponse;
    try {
      cloudRes = await uploader(img.bytes, img.originalFilename, img.mimeType, signRes.data);
    } catch (uploadErr) {
      await flushCompletedUploadsOnError();
      return {
        success: false,
        status: 502,
        error:
          uploadErr instanceof Error
            ? uploadErr.message
            : `Cloudinary upload failed for '${img.originalFilename}'.`,
      };
    }

    pendingUploads.push({
      originalFilename: img.originalFilename,
      width: img.width,
      height: img.height,
      sha256: img.sha256,
      folder: signRes.data.folder,
      publicId: String(cloudRes.public_id || ""),
      version: Number(cloudRes.version),
      signature: String(cloudRes.signature || ""),
      resourceType: String(cloudRes.resource_type || "image"),
      secureUrl: String(cloudRes.secure_url || ""),
      format: String(cloudRes.format || ""),
      bytes: Number(cloudRes.bytes),
      uploadGrantToken: signRes.data.uploadGrantToken,
    });

    if (pendingUploads.length >= REGISTER_CHUNK_SIZE) {
      const chunk = pendingUploads;
      pendingUploads = [];
      const regRes = await flushChunk(chunk);
      if (!regRes || !regRes.success || !regRes.data) {
        return regRes ?? {
          success: false,
          status: 500,
          error: "Asset registration failed.",
        };
      }
    }
  }

  const finalRemaining = [...pendingUploads, ...pendingExcluded];
  if (finalRemaining.length > 0) {
    const regRes = await flushChunk(finalRemaining);
    if (!regRes || !regRes.success || !regRes.data) {
      return regRes ?? {
        success: false,
        status: 500,
        error: "Final asset registration flush failed.",
      };
    }
  }

  return latestDetailResponse;
}
