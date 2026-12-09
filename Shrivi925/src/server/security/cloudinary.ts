/**
 * SHRIVI Server-Only Cloudinary Direct Signed Upload Helper
 *
 * Strictly enforces allowlisted folders, permissions, MIME/size constraints,
 * short-lived upload grants, and HMAC/SHA-1 Cloudinary asset signature verification.
 * Never exposes CLOUDINARY_API_SECRET or logs signatures/credentials.
 */

import crypto from "crypto";
import type { AdminPermission } from "../auth/permissions";

export const MAX_UPLOAD_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const UPLOAD_SIGNATURE_TTL_SECONDS = 300; // 5 minutes
export const CLOUDINARY_ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp"] as const;

export const ALLOWED_UPLOAD_MIME_TYPES: Record<string, (typeof CLOUDINARY_ALLOWED_FORMATS)[number]> = {
  "image/jpeg": "jpeg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const ALLOWED_UPLOAD_FOLDERS = {
  "shrivi/products": {
    folder: "shrivi/products",
    permission: "products:write" as AdminPermission,
  },
  "shrivi/categories": {
    folder: "shrivi/categories",
    permission: "categories:write" as AdminPermission,
  },
} as const;

export type AllowedUploadFolder = keyof typeof ALLOWED_UPLOAD_FOLDERS;

export class CloudinaryConfigError extends Error {
  public readonly status = 503 as const;

  constructor(
    message = "Image uploads are temporarily unavailable: Cloudinary is not configured."
  ) {
    super(message);
    this.name = "CloudinaryConfigError";
  }
}

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const PLACEHOLDER_RE = /^(your_|changeme|placeholder|example|test_placeholder)/i;

function isConfiguredValue(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed || PLACEHOLDER_RE.test(trimmed)) return false;
  return true;
}

export function getConfiguredCloudinaryCloudName(): string | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!isConfiguredValue(cloudName)) return null;
  if (!/^[a-z0-9_-]{1,100}$/i.test(cloudName)) return null;
  return cloudName;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (
    !isConfiguredValue(cloudName) ||
    !isConfiguredValue(apiKey) ||
    !isConfiguredValue(apiSecret) ||
    !/^[a-z0-9_-]{1,100}$/i.test(cloudName)
  ) {
    throw new CloudinaryConfigError();
  }

  return { cloudName, apiKey, apiSecret };
}

export function isCloudinaryConfigured(): boolean {
  try {
    getCloudinaryConfig();
    return true;
  } catch {
    return false;
  }
}

export function resolveUploadFolder(rawFolderOrTarget: unknown): AllowedUploadFolder | null {
  if (typeof rawFolderOrTarget !== "string") return null;
  const trimmed = rawFolderOrTarget.trim();
  if (trimmed === "products" || trimmed === "shrivi/products") {
    return "shrivi/products";
  }
  if (trimmed === "categories" || trimmed === "shrivi/categories") {
    return "shrivi/categories";
  }
  return null;
}

function signGrantPayload(
  payload: { folder: AllowedUploadFolder; cloudName: string; iat: number; exp: number; sub: string },
  secret: string
): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyUploadGrantToken(
  token: string,
  expectedUserId: string,
  expectedFolder: AllowedUploadFolder,
  config: CloudinaryConfig,
  nowSeconds = Math.floor(Date.now() / 1000)
): { valid: true; iat: number; exp: number } | { valid: false; error: string } {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: "Malformed upload grant token." };
  }

  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", config.apiSecret)
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, error: "Invalid upload grant signature." };
  }

  let parsed: {
    folder?: unknown;
    cloudName?: unknown;
    iat?: unknown;
    exp?: unknown;
    sub?: unknown;
  };
  try {
    parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, error: "Corrupted upload grant payload." };
  }

  if (
    parsed.folder !== expectedFolder ||
    parsed.cloudName !== config.cloudName ||
    parsed.sub !== expectedUserId ||
    typeof parsed.iat !== "number" ||
    typeof parsed.exp !== "number"
  ) {
    return { valid: false, error: "Upload grant token mismatch." };
  }

  if (parsed.exp < nowSeconds) {
    return { valid: false, error: "Upload signature has expired. Please retry the upload." };
  }

  return { valid: true, iat: parsed.iat, exp: parsed.exp };
}

export function signCloudinaryUpload(params: {
  folder: AllowedUploadFolder;
  userId: string;
  nowSeconds?: number;
}) {
  const config = getCloudinaryConfig();
  const timestamp = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const expiresAt = timestamp + UPLOAD_SIGNATURE_TTL_SECONDS;
  const allowedFormats = CLOUDINARY_ALLOWED_FORMATS.join(",");

  // Alphabetical query-string parameter ordering required by Cloudinary Upload API SHA-1 signing
  const serializedParams = `allowed_formats=${allowedFormats}&folder=${params.folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(`${serializedParams}${config.apiSecret}`)
    .digest("hex");

  const uploadGrantToken = signGrantPayload(
    {
      folder: params.folder,
      cloudName: config.cloudName,
      iat: timestamp,
      exp: expiresAt,
      sub: params.userId,
    },
    config.apiSecret
  );

  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`,
    folder: params.folder,
    allowedFormats,
    maxFileSizeBytes: MAX_UPLOAD_FILE_SIZE_BYTES,
    timestamp,
    expiresAt,
    signature,
    uploadGrantToken,
  };
}

export function verifyCloudinaryAssetResponse(input: {
  publicId: string;
  version: number;
  signature: string;
  resourceType: string;
  secureUrl: string;
  folder: AllowedUploadFolder;
  format: string;
  bytes: number;
  uploadGrantToken: string;
  userId: string;
  nowSeconds?: number;
}): { valid: true; url: string } | { valid: false; error: string } {
  const config = getCloudinaryConfig();

  const grantCheck = verifyUploadGrantToken(
    input.uploadGrantToken,
    input.userId,
    input.folder,
    config,
    input.nowSeconds
  );
  if (!grantCheck.valid) {
    return grantCheck;
  }

  if (input.resourceType !== "image") {
    return { valid: false, error: "Uploaded asset must have resource_type 'image'." };
  }

  const normalizedFormat = input.format.trim().toLowerCase();
  if (!(CLOUDINARY_ALLOWED_FORMATS as readonly string[]).includes(normalizedFormat)) {
    return { valid: false, error: "Uploaded asset format must be JPEG, PNG, or WebP." };
  }

  if (!Number.isInteger(input.bytes) || input.bytes <= 0 || input.bytes > MAX_UPLOAD_FILE_SIZE_BYTES) {
    return { valid: false, error: "Uploaded asset size exceeds 5 MB limit or is invalid." };
  }

  if (
    !input.publicId ||
    input.publicId.includes("..") ||
    input.publicId.includes("\\") ||
    !input.publicId.startsWith(`${input.folder}/`)
  ) {
    return { valid: false, error: "Uploaded asset public_id does not match the allowlisted folder." };
  }

  if (!Number.isInteger(input.version) || input.version <= 0) {
    return { valid: false, error: "Invalid Cloudinary asset version." };
  }

  // Verify Cloudinary response SHA-1 signature: sha1("public_id=<id>&version=<v>" + api_secret)
  const expectedAssetSig = crypto
    .createHash("sha1")
    .update(`public_id=${input.publicId}&version=${input.version}${config.apiSecret}`)
    .digest("hex");

  const providedSig = input.signature.trim().toLowerCase();
  if (!/^[a-f0-9]{40}$/.test(providedSig)) {
    return { valid: false, error: "Invalid Cloudinary asset signature format." };
  }

  const sigBufA = Buffer.from(providedSig, "hex");
  const sigBufB = Buffer.from(expectedAssetSig, "hex");
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return { valid: false, error: "Cloudinary asset signature verification failed." };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input.secureUrl.trim());
  } catch {
    return { valid: false, error: "Invalid Cloudinary secure_url." };
  }

  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "res.cloudinary.com") {
    return { valid: false, error: "Asset URL must use https://res.cloudinary.com." };
  }

  const expectedPrefix = `/${config.cloudName}/image/upload/`;
  if (!parsedUrl.pathname.startsWith(expectedPrefix)) {
    return { valid: false, error: "Asset URL cloud or resource path mismatch." };
  }

  const tail = parsedUrl.pathname.slice(expectedPrefix.length);
  const expectedSegment = `${input.publicId}`;
  const allowedEndings = [
    expectedSegment,
    `${expectedSegment}.${normalizedFormat}`,
    `v${input.version}/${expectedSegment}`,
    `v${input.version}/${expectedSegment}.${normalizedFormat}`,
  ];
  if (!allowedEndings.includes(tail)) {
    return { valid: false, error: "Asset URL path does not match the signed public_id." };
  }

  return { valid: true, url: input.secureUrl.trim() };
}
