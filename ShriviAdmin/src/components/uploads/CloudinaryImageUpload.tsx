"use client";

import React, { useRef, useState } from "react";
import {
  adminApi,
  type AdminUploadFolder,
  type AdminUploadSignResult,
} from "@/lib/api-client";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

interface CloudinaryImageUploadProps {
  folder: AdminUploadFolder;
  onUploaded: (verifiedUrl: string) => void;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
}

interface CloudinaryDirectResponse {
  public_id?: unknown;
  version?: unknown;
  signature?: unknown;
  resource_type?: unknown;
  secure_url?: unknown;
  folder?: unknown;
  format?: unknown;
  bytes?: unknown;
  error?: { message?: string };
}

function uploadFileViaXhr(
  file: File,
  sign: AdminUploadSignResult,
  onProgress: (percent: number) => void
): Promise<CloudinaryDirectResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sign.apiKey);
    formData.append("timestamp", String(sign.timestamp));
    formData.append("signature", sign.signature);
    formData.append("folder", sign.folder);
    formData.append("allowed_formats", sign.allowedFormats);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as CloudinaryDirectResponse;
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed?.error?.message || `Cloudinary upload failed (${xhr.status}).`
            )
          );
        }
      } catch {
        reject(new Error(`Unexpected response from Cloudinary (${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading directly to Cloudinary."));
    };

    xhr.open("POST", sign.uploadUrl, true);
    xhr.send(formData);
  });
}

export default function CloudinaryImageUpload({
  folder,
  onUploaded,
  multiple = false,
  disabled = false,
  label = "Upload Image (JPEG, PNG, WebP • Max 5 MB)",
}: CloudinaryImageUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setErrorMessage(null);
    setStatusMessage(null);

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
        setErrorMessage(
          `"${file.name}" rejected: only JPEG, PNG, and WebP images are supported.`
        );
        e.target.value = "";
        return;
      }
      if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
        setErrorMessage(
          `"${file.name}" exceeds the 5 MB maximum upload size limit.`
        );
        e.target.value = "";
        return;
      }
    }

    setIsUploading(true);
    let uploadedCount = 0;

    try {
      for (const file of files) {
        setProgress(5);
        setStatusMessage(`Requesting upload authorization for "${file.name}"...`);
        const signRes = await adminApi.uploads.sign({
          folder,
          mimeType: file.type.toLowerCase(),
          fileSize: file.size,
        });

        if (!signRes.success || !signRes.data) {
          throw new Error(
            signRes.error ||
              (signRes.status === 503
                ? "Cloudinary image upload service is not configured on the server."
                : "Unable to authorize image upload.")
          );
        }

        const signData = signRes.data;
        setStatusMessage(`Uploading "${file.name}" to Cloudinary...`);

        const cloudRes = await uploadFileViaXhr(file, signData, (pct) => {
          setProgress(Math.max(10, Math.min(92, pct)));
        });

        setProgress(96);
        setStatusMessage(`Verifying uploaded asset signature for "${file.name}"...`);

        const verifyRes = await adminApi.uploads.verify({
          folder: signData.folder,
          public_id: String(cloudRes.public_id || ""),
          version: Number(cloudRes.version),
          signature: String(cloudRes.signature || ""),
          resource_type: String(cloudRes.resource_type || ""),
          secure_url: String(cloudRes.secure_url || ""),
          format: String(cloudRes.format || ""),
          bytes: Number(cloudRes.bytes),
          uploadGrantToken: signData.uploadGrantToken,
        });

        if (!verifyRes.success || !verifyRes.data?.verified || !verifyRes.data.url) {
          throw new Error(
            verifyRes.error || "Server rejected uploaded image signature verification."
          );
        }

        onUploaded(verifyRes.data.url);
        uploadedCount++;
        setProgress(100);
      }

      setStatusMessage(
        `${uploadedCount} verified ${uploadedCount === 1 ? "image" : "images"} added to form. Save form to persist changes.`
      );
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error ? err.message : "Image upload failed."
      );
    } finally {
      setIsUploading(false);
      setProgress(0);
      e.target.value = "";
    }
  };

  return (
    <div className="p-3 rounded-lg bg-surface-container/70 border border-dashed border-surface-container-highest flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-on-surface-variant font-medium">
          {label}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          disabled={disabled || isUploading}
          onChange={(e) => void handleFilesSelected(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={disabled || isUploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold border border-primary/20 transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
          <span>{isUploading ? "Uploading..." : multiple ? "Upload Images" : "Upload Image"}</span>
        </button>
      </div>

      {isUploading && (
        <div className="flex flex-col gap-1">
          <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          {statusMessage && (
            <span className="text-[11px] text-primary font-tabular-data">
              {statusMessage} ({progress}%)
            </span>
          )}
        </div>
      )}

      {!isUploading && statusMessage && (
        <div className="text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded px-2.5 py-1.5">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="text-[11px] text-error bg-error-container/30 border border-error/40 rounded px-2.5 py-1.5"
        >
          {errorMessage}
        </div>
      )}
    </div>
  );
}
