import crypto from "crypto";
import path from "path";
import { Unzip, UnzipInflate } from "fflate";
import { MAX_UPLOAD_FILE_SIZE_BYTES } from "../security/cloudinary";

export const MAX_XLSX_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_ZIP_ARCHIVE_BYTES = 220 * 1024 * 1024; // 220 MB compressed archive cap
export const MAX_ZIP_ENTRIES = 600;
export const MAX_IMAGE_FILES_PER_BATCH = 400;
export const MAX_SINGLE_IMAGE_BYTES = MAX_UPLOAD_FILE_SIZE_BYTES; // 5 MB
export const MAX_TOTAL_DECOMPRESSED_BYTES = 380 * 1024 * 1024; // 380 MB total
export const MAX_COMPRESSION_RATIO = 120;
export const MIN_IMAGE_DIMENSION_PX = 50;
export const MAX_IMAGE_DIMENSION_PX = 10_000;
export const MAX_IMAGE_PIXELS = 40_000_000;

// Known non-product business-environment poster (Image #35 in original SHRIVI catalogue)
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
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".php",
  ".py",
  ".rb",
  ".pl",
  ".html",
  ".htm",
  ".svg",
  ".dll",
  ".so",
  ".dylib",
  ".msi",
  ".vbs",
  ".jar",
  ".com",
  ".scr",
]);

export class BulkImportSecurityError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "BulkImportSecurityError";
    this.status = status;
  }
}

export interface InspectedImageInfo {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
  width: number;
  height: number;
  sha256: string;
}

export interface ExtractedZipImage {
  originalFilename: string;
  safeFilename: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  byteSize: number;
  width: number;
  height: number;
  sha256: string;
  buffer: Buffer;
}

export interface ZipExtractionWarning {
  entryName: string;
  reason: string;
}

export interface SafeZipExtractionResult {
  images: ExtractedZipImage[];
  warnings: ZipExtractionWarning[];
  totalEntriesInspected: number;
  totalDecompressedBytes: number;
}

/**
 * Validates archive entry names strictly against Zip Slip / traversal, symlinks,
 * null bytes, Windows drive prefixes, hidden metadata noise, and unsupported formats.
 */
export function sanitizeArchiveEntryFilename(
  rawEntryName: string,
  externalAttr = 0
): { kind: "image"; cleanName: string; ext: string } | { kind: "skip_meta" } | { kind: "reject"; reason: string } {
  if (!rawEntryName || rawEntryName.includes("\0")) {
    return { kind: "reject", reason: "Entry contains empty name or null byte." };
  }

  // Reject POSIX symlink mode bits (S_IFLNK = 0120000 in upper 16 bits of external attributes)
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
    normalized.split("/").some((segment) => segment === ".." || segment === ".")
  ) {
    return {
      kind: "reject",
      reason: `Unsafe path traversal entry '${rawEntryName}' rejected.`,
    };
  }

  if (normalized.startsWith("__MACOSX/") || path.posix.basename(normalized) === ".DS_Store") {
    return { kind: "skip_meta" };
  }

  const basename = path.posix.basename(normalized).trim();
  if (!basename || basename.length > 180 || basename.startsWith(".")) {
    return {
      kind: "reject",
      reason: `Invalid filename '${rawEntryName}'.`,
    };
  }

  const ext = path.extname(basename).toLowerCase();
  if (!ext || DISALLOWED_EXECUTABLE_EXTENSIONS.has(ext)) {
    return {
      kind: "reject",
      reason: `Disallowed or executable file '${basename}' rejected.`,
    };
  }

  if (!(ext in ALLOWED_IMAGE_EXTENSIONS)) {
    return {
      kind: "reject",
      reason: `Unsupported file format '${basename}'. Only JPG, JPEG, PNG, and WebP images are allowed.`,
    };
  }

  return { kind: "image", cleanName: basename, ext };
}

function readPngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    if (buf[i] !== sig[i]) return null;
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

function readJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    return null;
  }
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) break;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && segLen >= 7) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }
    offset += segLen;
  }
  return null;
}

function readWebpDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 30) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") {
    return null;
  }
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 " && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (chunk === "VP8L" && buf.length >= 25 && buf[20] === 0x2f) {
    const b1 = buf[21];
    const b2 = buf[22];
    const b3 = buf[23];
    const b4 = buf[24];
    const width = 1 + (((b2 & 0x3f) << 8) | b1);
    const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
    return { width, height };
  }
  if (chunk === "VP8X" && buf.length >= 30) {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height };
  }
  return null;
}

/**
 * Inspects image magic bytes and pixel dimensions without relying solely on file extension.
 */
export function inspectImageBuffer(
  buffer: Buffer,
  filenameForError = "image"
): InspectedImageInfo {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new BulkImportSecurityError(`File '${filenameForError}' is empty.`);
  }
  if (buffer.length > MAX_SINGLE_IMAGE_BYTES) {
    throw new BulkImportSecurityError(
      `Image '${filenameForError}' exceeds the 5 MB per-file size limit.`
    );
  }

  let detectedMime: "image/jpeg" | "image/png" | "image/webp" | null = null;
  let ext: "jpg" | "png" | "webp" | null = null;
  let dims: { width: number; height: number } | null = null;

  const pngDims = readPngDimensions(buffer);
  if (pngDims) {
    detectedMime = "image/png";
    ext = "png";
    dims = pngDims;
  } else {
    const jpegDims = readJpegDimensions(buffer);
    if (jpegDims) {
      detectedMime = "image/jpeg";
      ext = "jpg";
      dims = jpegDims;
    } else {
      const webpDims = readWebpDimensions(buffer);
      if (webpDims) {
        detectedMime = "image/webp";
        ext = "webp";
        dims = webpDims;
      }
    }
  }

  if (!detectedMime || !ext || !dims) {
    throw new BulkImportSecurityError(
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
    throw new BulkImportSecurityError(
      `Image '${filenameForError}' dimensions (${dims.width}x${dims.height}) are outside safe bounds (${MIN_IMAGE_DIMENSION_PX}px-${MAX_IMAGE_DIMENSION_PX}px).`
    );
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return { mimeType: detectedMime, ext, width: dims.width, height: dims.height, sha256 };
}

export function buildSafeInternalImageFilename(ext: string): string {
  const cleanExt = ext.replace(/^\./, "").toLowerCase();
  return `${crypto.randomUUID()}.${cleanExt}`;
}

export function isExcludedPosterAsset(
  filename: string,
  imageIndex?: number | null,
  catalogUse?: string | null,
  visualIdentification?: string | null
): { excluded: boolean; reason: string | null } {
  const lowerName = filename.trim().toLowerCase();
  if (imageIndex === 35 || KNOWN_EXCLUDED_POSTER_FILENAMES.has(lowerName)) {
    return {
      excluded: true,
      reason: "Image #35 is a business-environment poster, not jewellery (excluded automatically).",
    };
  }
  if (catalogUse && /\bexclude\b/i.test(catalogUse)) {
    return {
      excluded: true,
      reason: `Marked '${catalogUse.trim()}' in Image Index sheet.`,
    };
  }
  if (visualIdentification && /business[- ]environment poster/i.test(visualIdentification)) {
    return {
      excluded: true,
      reason: "Identified as non-jewellery poster in Image Index sheet.",
    };
  }
  return { excluded: false, reason: null };
}

/**
 * Parses ZIP Central Directory external file attributes (if present) so symlinks can be detected.
 */
function extractZipExternalAttrMap(zipBuffer: Buffer): Map<string, number> {
  const attrs = new Map<string, number>();
  // Locate End of Central Directory (PK\x05\x06) scanning backwards from end
  const minOffset = Math.max(0, zipBuffer.length - 65_557);
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (
      zipBuffer[i] === 0x50 &&
      zipBuffer[i + 1] === 0x4b &&
      zipBuffer[i + 2] === 0x05 &&
      zipBuffer[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return attrs;

  const cdSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  if (cdOffset + cdSize > zipBuffer.length) return attrs;

  let cursor = cdOffset;
  let guard = 0;
  while (cursor + 46 <= cdOffset + cdSize && guard < MAX_ZIP_ENTRIES + 50) {
    guard += 1;
    if (
      zipBuffer[cursor] !== 0x50 ||
      zipBuffer[cursor + 1] !== 0x4b ||
      zipBuffer[cursor + 2] !== 0x01 ||
      zipBuffer[cursor + 3] !== 0x02
    ) {
      break;
    }
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const externalAttr = zipBuffer.readUInt32LE(cursor + 38);
    const nameStart = cursor + 46;
    if (nameStart + nameLen > zipBuffer.length) break;
    const entryName = zipBuffer.toString("utf8", nameStart, nameStart + nameLen);
    attrs.set(entryName, externalAttr);
    cursor = nameStart + nameLen + extraLen + commentLen;
  }
  return attrs;
}

/**
 * Extracts validated images from a ZIP buffer with streaming ZIP-bomb & Zip-Slip defense.
 */
export function extractSafeImagesFromZip(
  zipBuffer: Buffer,
  limits: {
    maxArchiveBytes?: number;
    maxEntries?: number;
    maxImages?: number;
    maxSingleFileBytes?: number;
    maxTotalDecompressedBytes?: number;
    maxCompressionRatio?: number;
  } = {}
): SafeZipExtractionResult {
  const maxArchiveBytes = limits.maxArchiveBytes ?? MAX_ZIP_ARCHIVE_BYTES;
  const maxEntries = limits.maxEntries ?? MAX_ZIP_ENTRIES;
  const maxImages = limits.maxImages ?? MAX_IMAGE_FILES_PER_BATCH;
  const maxSingleFileBytes = limits.maxSingleFileBytes ?? MAX_SINGLE_IMAGE_BYTES;
  const maxTotalDecompressedBytes = limits.maxTotalDecompressedBytes ?? MAX_TOTAL_DECOMPRESSED_BYTES;
  const maxCompressionRatio = limits.maxCompressionRatio ?? MAX_COMPRESSION_RATIO;

  if (!Buffer.isBuffer(zipBuffer) || zipBuffer.length < 22) {
    throw new BulkImportSecurityError("Uploaded file is not a valid ZIP archive.");
  }
  if (zipBuffer.length > maxArchiveBytes) {
    throw new BulkImportSecurityError(
      `ZIP archive exceeds maximum allowed size (${Math.round(maxArchiveBytes / (1024 * 1024))} MB).`
    );
  }
  if (zipBuffer[0] !== 0x50 || zipBuffer[1] !== 0x4b) {
    throw new BulkImportSecurityError("Uploaded archive does not have a valid ZIP header signature.");
  }

  const externalAttrMap = extractZipExternalAttrMap(zipBuffer);
  const images: ExtractedZipImage[] = [];
  const warnings: ZipExtractionWarning[] = [];
  let totalEntriesInspected = 0;
  let totalDecompressedBytes = 0;

  const unzipper = new Unzip((file) => {
    totalEntriesInspected += 1;
    if (totalEntriesInspected > maxEntries) {
      throw new BulkImportSecurityError(
        `ZIP archive contains too many entries (limit: ${maxEntries}).`
      );
    }

    const externalAttr = externalAttrMap.get(file.name) ?? 0;
    const check = sanitizeArchiveEntryFilename(file.name, externalAttr);

    if (check.kind === "skip_meta") {
      return;
    }

    if (check.kind === "reject") {
      if (
        check.reason.includes("path traversal") ||
        check.reason.includes("Symbolic links") ||
        check.reason.includes("Disallowed or executable")
      ) {
        throw new BulkImportSecurityError(check.reason);
      }
      warnings.push({ entryName: file.name, reason: check.reason });
      return;
    }

    if (images.length >= maxImages) {
      throw new BulkImportSecurityError(
        `ZIP archive exceeds maximum image count (${maxImages}).`
      );
    }

    if (typeof file.originalSize === "number" && file.originalSize > maxSingleFileBytes) {
      throw new BulkImportSecurityError(
        `Archive image '${check.cleanName}' exceeds the 5 MB maximum file size.`
      );
    }

    const chunks: Buffer[] = [];
    let fileDecompressedBytes = 0;

    file.ondata = (err, data, final) => {
      if (err) {
        throw new BulkImportSecurityError(
          `Failed to decompress '${check.cleanName}': ${err.message}`
        );
      }
      fileDecompressedBytes += data.byteLength;
      totalDecompressedBytes += data.byteLength;

      if (fileDecompressedBytes > maxSingleFileBytes) {
        throw new BulkImportSecurityError(
          `Archive image '${check.cleanName}' exceeds the ${Math.round(
            maxSingleFileBytes / (1024 * 1024)
          )} MB decompressed limit (ZIP bomb check).`
        );
      }

      if (totalDecompressedBytes > maxTotalDecompressedBytes) {
        throw new BulkImportSecurityError(
          "ZIP archive exceeds total decompressed size limit (ZIP bomb protection)."
        );
      }

      if (
        totalDecompressedBytes > 2 * 1024 * 1024 &&
        totalDecompressedBytes / Math.max(zipBuffer.length, 1024) > maxCompressionRatio
      ) {
        throw new BulkImportSecurityError(
          "ZIP archive compression ratio exceeds safe threshold (ZIP bomb protection)."
        );
      }

      if (data.byteLength > 0) {
        chunks.push(Buffer.from(data));
      }

      if (final) {
        const fileBuf = Buffer.concat(chunks, fileDecompressedBytes);
        try {
          const info = inspectImageBuffer(fileBuf, check.cleanName);
          images.push({
            originalFilename: check.cleanName,
            safeFilename: buildSafeInternalImageFilename(info.ext),
            mimeType: info.mimeType,
            byteSize: fileBuf.length,
            width: info.width,
            height: info.height,
            sha256: info.sha256,
            buffer: fileBuf,
          });
        } catch (imgErr) {
          warnings.push({
            entryName: check.cleanName,
            reason: imgErr instanceof Error ? imgErr.message : "Invalid image file",
          });
        }
      }
    };

    file.start();
  });

  unzipper.register(UnzipInflate);
  unzipper.push(new Uint8Array(zipBuffer), true);

  return {
    images,
    warnings,
    totalEntriesInspected,
    totalDecompressedBytes,
  };
}
