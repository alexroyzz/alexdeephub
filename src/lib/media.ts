import { createHash, randomUUID } from "node:crypto";
import { connectDb } from "@/db";
import { Admin, Media } from "@/models";
import { isAllowedRemoteImageUrl } from "@/lib/image-url";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Magic-byte sniffing stops a renamed executable from posing as an image. */
export function sniffImageType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP")
    return "image/webp";
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  return null;
}

export function getImageDimensions(buffer: Buffer, mimeType: string): { width: number | null; height: number | null } {
  if (mimeType === "image/png" && buffer.length >= 24) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (mimeType === "image/jpeg") {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset++; continue; }
      const marker = buffer[offset + 1];
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
      }
      const length = buffer.readUInt16BE(offset + 2);
      if (!length) break;
      offset += length + 2;
    }
  }
  if (mimeType === "image/webp" && buffer.length >= 30) {
    const chunk = buffer.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X") {
      return {
        width: 1 + buffer.readUIntLE(24, 3),
        height: 1 + buffer.readUIntLE(27, 3),
      };
    }
    if (chunk === "VP8 ") {
      return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
    }
  }
  return { width: null, height: null };
}

export type UploadResult =
  | {
      ok: true;
      url: string;
      publicId: string;
      storage: "cloudinary" | "database";
      cloudinaryPublicId: string | null;
      width: number | null;
      height: number | null;
    }
  | { ok: false; error: string };

export function mediaRecordUrl(record: { publicId: string; externalUrl?: string | null }): string {
  return record.externalUrl && isAllowedRemoteImageUrl(record.externalUrl)
    ? record.externalUrl
    : `/api/media/${record.publicId}`;
}

export async function validateUploadFile(file: File): Promise<string | null> {
  if (!file || typeof file.arrayBuffer !== "function") {
    return "No file received.";
  }
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Images must be 5 MB or smaller.";
  }
  if (!ALLOWED_TYPES[file.type]) {
    return "Only JPG, PNG, WebP or AVIF images are allowed.";
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImageType(buffer);
  if (!sniffed || !ALLOWED_TYPES[sniffed]) {
    return "That file is not a valid image.";
  }
  return null;
}

async function uploadedAdminId(uploadedBy: number | string) {
  const user = typeof uploadedBy === "number"
    ? await Admin.findOne({ numericId: uploadedBy }).select("_id").lean()
    : await Admin.findById(uploadedBy).select("_id").lean();
  return user?._id;
}

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

async function uploadToCloudinary(
  buffer: Buffer,
  mimeType: string,
  config: { cloudName: string; apiKey: string; apiSecret: string },
): Promise<{ url: string; publicId: string } | null> {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "alexdeephub/products";
  const toSign = `folder=${folder}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = createHash("sha1").update(toSign).digest("hex");

  const body = new FormData();
  body.append("file", new Blob([new Uint8Array(buffer)], { type: mimeType }), "upload");
  body.append("api_key", config.apiKey);
  body.append("timestamp", String(timestamp));
  body.append("folder", folder);
  body.append("signature", signature);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
      { method: "POST", body },
    );
    if (!response.ok) {
      console.error("[upload] Cloudinary rejected the upload:", response.status, await response.text().catch(() => ""));
      return null;
    }
    const json = (await response.json()) as { secure_url?: string; public_id?: string };
    if (!json.secure_url || !isAllowedRemoteImageUrl(json.secure_url)) return null;
    return {
      url: json.secure_url,
      publicId: typeof json.public_id === "string" ? json.public_id : cloudinaryPublicIdFromUrl(json.secure_url) ?? "",
    };
  } catch (error) {
    console.error("[upload] Cloudinary request failed:", error);
    return null;
  }
}

/**
 * Extracts the Cloudinary asset id from a delivery URL, e.g.
 * `https://res.cloudinary.com/<cloud>/image/upload/v123/alexdeephub/products/abc.jpg` -> `alexdeephub/products/abc`.
 */
export function cloudinaryPublicIdFromUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.hostname.toLowerCase() !== "res.cloudinary.com") return null;
    const match = /\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/.exec(url.pathname);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/** Permanently removes the remote asset. Fails silently: a stale asset must never block the CMS. */
export async function destroyCloudinaryAsset(publicId: string | null | undefined): Promise<boolean> {
  const value = String(publicId ?? "").trim();
  const config = cloudinaryConfig();
  if (!value || !config) return false;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1")
    .update(`public_id=${value}&timestamp=${timestamp}${config.apiSecret}`)
    .digest("hex");
  const body = new FormData();
  body.append("public_id", value);
  body.append("api_key", config.apiKey);
  body.append("timestamp", String(timestamp));
  body.append("signature", signature);
  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
      { method: "POST", body },
    );
    if (!response.ok) {
      console.error("[media] Cloudinary destroy rejected:", response.status, await response.text().catch(() => ""));
      return false;
    }
    const json = (await response.json().catch(() => ({}))) as { result?: string };
    return json.result === "ok" || json.result === "not found";
  } catch (error) {
    console.error("[media] Cloudinary destroy failed:", error);
    return false;
  }
}

export async function storeUpload(
  file: File,
  uploadedBy: number | string,
  usageSlot = "",
): Promise<UploadResult> {
  const validationError = await validateUploadFile(file);
  if (validationError) return { ok: false, error: validationError };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImageType(buffer);
  if (!sniffed || !ALLOWED_TYPES[sniffed]) {
    return { ok: false, error: "That file is not a valid image." };
  }
  const dimensions = getImageDimensions(buffer, sniffed);

  const config = cloudinaryConfig();
  if (config) {
    const uploaded = await uploadToCloudinary(buffer, sniffed, config);
    if (uploaded) {
      const publicId = randomUUID();
      try {
        await connectDb();
        await Media.create({
          publicId,
          filename: file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200),
          mimeType: sniffed,
          sizeBytes: buffer.length,
          storage: "cloudinary",
          externalUrl: uploaded.url,
          cloudinaryPublicId: uploaded.publicId,
          width: dimensions.width,
          height: dimensions.height,
          usageSlot,
          uploadedBy: await uploadedAdminId(uploadedBy),
        });
      } catch (error) {
        // The binary reached Cloudinary but the record failed: do not leave an orphan asset.
        await destroyCloudinaryAsset(uploaded.publicId);
        throw error;
      }
      return {
        ok: true,
        url: uploaded.url,
        publicId,
        storage: "cloudinary",
        cloudinaryPublicId: uploaded.publicId,
        ...dimensions,
      };
    }
    // Fall through to database storage when Cloudinary is unreachable.
  }

  const publicId = randomUUID();
  await connectDb();
  await Media.create({
    publicId,
    filename: `${publicId}.${ALLOWED_TYPES[sniffed]}`,
    mimeType: sniffed,
    sizeBytes: buffer.length,
    storage: "database",
    data: buffer.toString("base64"),
    width: dimensions.width,
    height: dimensions.height,
    usageSlot,
    uploadedBy: await uploadedAdminId(uploadedBy),
  });

  return {
    ok: true,
    url: `/api/media/${publicId}`,
    publicId,
    storage: "database",
    cloudinaryPublicId: null,
    ...dimensions,
  };
}

export function isCloudinaryConfigured(): boolean {
  return cloudinaryConfig() !== null;
}
