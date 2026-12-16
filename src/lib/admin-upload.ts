"use client";

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type UploadedImage = {
  publicId: string;
  url: string;
  storage: "database" | "cloudinary";
  width: number | null;
  height: number | null;
};

type UploadOptions = {
  usageSlot?: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

/** Client-side guard so obviously wrong files never hit the network. */
export function validateImageFile(file: File): string | null {
  if (!file) return "Choose an image first.";
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return "Use a JPG, PNG, WebP or AVIF image.";
  }
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 5 MB or smaller.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

/**
 * Uploads through the existing authenticated `/api/admin/upload` endpoint using XHR so
 * every picker can show real progress. Returns the media-library record identity.
 */
export function uploadImageFile(file: File, options: UploadOptions = {}): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const body = new FormData();
    body.append("file", file);
    if (options.usageSlot) body.append("usageSlot", options.usageSlot);

    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/upload");
    request.responseType = "json";
    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      options.onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    request.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    request.onabort = () => reject(new Error("Upload cancelled."));
    request.onload = () => {
      const json = (request.response ?? {}) as {
        ok?: boolean;
        error?: string;
        publicId?: string;
        url?: string;
        storage?: "database" | "cloudinary";
        width?: number | null;
        height?: number | null;
      };
      if (request.status < 200 || request.status >= 300 || !json.ok || !json.publicId || !json.url) {
        reject(new Error(json.error || "Upload failed."));
        return;
      }
      options.onProgress?.(100);
      resolve({
        publicId: json.publicId,
        url: json.url,
        storage: json.storage === "cloudinary" ? "cloudinary" : "database",
        width: json.width ?? null,
        height: json.height ?? null,
      });
    };

    if (options.signal) {
      if (options.signal.aborted) {
        reject(new Error("Upload cancelled."));
        return;
      }
      options.signal.addEventListener("abort", () => request.abort(), { once: true });
    }

    request.send(body);
  });
}
