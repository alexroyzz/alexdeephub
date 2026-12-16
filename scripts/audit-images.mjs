/**
 * Read-only audit of public image references and their backing media records.
 * Checks local paths, MongoDB media records and live approved remote delivery URLs.
 *
 *   npm run audit:images
 */
import { existsSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required (run via `npm run audit:images`).");

const PLACEHOLDER = /^\/images\/placeholder-/;
const MEDIA_PATH = /^\/api\/media\/([a-zA-Z0-9-]{8,64})$/;
const REMOTE_HOSTS = new Set(["res.cloudinary.com", "images.unsplash.com"]);
const origins = new Set(["http://localhost:3000"]);
for (const value of [process.env.NEXT_PUBLIC_SITE_URL]) {
  if (!value) continue;
  try {
    origins.add(new URL(value).origin);
  } catch {
    // An invalid site URL is reported through the affected image reference.
  }
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
const db = mongoose.connection.db;
const mediaRows = await db.collection("media")
  .find({}, { projection: { publicId: 1, storage: 1, externalUrl: 1, cloudinaryPublicId: 1, data: 1, mimeType: 1 } })
  .toArray();
const mediaById = new Map(mediaRows.map((row) => [row.publicId, row]));
const mediaByUrl = new Map(mediaRows.filter((row) => row.externalUrl).map((row) => [row.externalUrl, row]));
const findings = [];
const remoteUrls = new Set();
const add = (area, where, url, problem) => findings.push({ area, where, url: url || "(empty)", problem });

function localize(value) {
  for (const origin of origins) {
    if (value.startsWith(`${origin}/`)) {
      try {
        const url = new URL(value);
        if (/^\/(api\/media\/|images\/)/.test(url.pathname)) return `${url.pathname}${url.search}`;
      } catch {
        return value;
      }
    }
  }
  return value;
}

function check(area, where, rawUrl, { required = true } = {}) {
  const value = typeof rawUrl === "string" ? localize(rawUrl.trim()) : "";
  if (!value) {
    if (required) add(area, where, "", "No image assigned");
    return;
  }
  if (PLACEHOLDER.test(value)) {
    add(area, where, value, "Only the built-in placeholder is assigned");
    return;
  }

  const pathname = value.split(/[?#]/)[0];
  const mediaMatch = MEDIA_PATH.exec(pathname);
  if (mediaMatch) {
    const row = mediaById.get(mediaMatch[1]);
    if (!row) {
      add(area, where, value, "Points to a media record that does not exist");
    } else if (row.storage === "database" && !row.data) {
      add(area, where, value, "Media record has no image data");
    } else if (row.storage === "cloudinary" && !row.externalUrl) {
      add(area, where, value, "Cloudinary media record has no delivery URL");
    } else if (row.externalUrl) {
      check(area, where, row.externalUrl, { required: false });
    }
    return;
  }

  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || !REMOTE_HOSTS.has(url.hostname.toLowerCase())) {
        add(area, where, value, `Host "${url.hostname}" is not allowed by the image configuration`);
        return;
      }
      remoteUrls.add(value);
      if (url.hostname.toLowerCase() === "res.cloudinary.com" && !mediaByUrl.has(value)) {
        add(area, where, value, "Cloudinary image is not registered in the Media Library");
      }
    } catch {
      add(area, where, value, "Not a valid URL");
    }
    return;
  }

  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    add(area, where, value, "Not an absolute path or approved HTTPS URL");
    return;
  }
  if (pathname.includes("\0") || pathname.split("/").includes("..")) {
    add(area, where, value, "Unsafe local image path");
    return;
  }
  if (pathname.startsWith("/api/media/")) {
    add(area, where, value, "Media URL has an invalid public ID");
    return;
  }

  const file = path.resolve(process.cwd(), "public", `.${pathname}`);
  if (!existsSync(file)) add(area, where, value, "Local file does not exist under public/");
}

for (const collection of await db.collection("collections").find({}).toArray()) {
  check(
    "Collection hero",
    `${collection.name} (${collection.slug})${collection.isActive === false ? " [inactive]" : ""}`,
    collection.heroImageUrl,
    { required: collection.isActive !== false },
  );
}

for (const product of await db.collection("products").find({}).toArray()) {
  const label = `${product.name} (${product.slug})${product.isPublished === false ? " [draft]" : ""}`;
  const images = Array.isArray(product.images) ? product.images : [];
  if (!images.length && product.isPublished !== false) {
    add("Product images", label, "", "Published product has no image; its card/gallery is text-only");
  }
  images.forEach((image, index) => check("Product images", `${label} — image ${index + 1}`, image?.url));
}

for (const page of await db.collection("pages").find({}).toArray()) {
  for (const section of page.sections ?? []) {
    for (const state of ["draft", "published"]) {
      const config = state === "draft" ? section.draftConfig : section.publishedConfig;
      if (!config || typeof config !== "object") continue;
      check(
        "CMS section",
        `${page.slug}/${section.kind} "${section.title}" [${section.enabled ? "enabled" : "hidden"}/${section.status}/${state}]`,
        config.imageUrl,
        { required: false },
      );
    }
  }
  check("Page social image", `${page.title || page.slug} (${page.slug})`, page.seo?.ogImageUrl, { required: false });
}

for (const row of await db.collection("websitesettings").find({}).toArray()) {
  if (String(row.key).startsWith("site_image:")) {
    const value = row.value;
    check("Site image slot", row.key, typeof value === "string" ? value : value?.url, { required: false });
  } else if (["logo_url", "favicon_url"].includes(row.key)) {
    check("Site setting", row.key, row.value, { required: false });
  }
}

for (const row of await db.collection("navigations").find({}).toArray()) {
  check("Navigation image", `${row.name || row.slug} logo`, row.logoUrl, { required: false });
  check("Navigation image", `${row.name || row.slug} favicon`, row.faviconUrl, { required: false });
}

for (const row of mediaRows) {
  if (row.storage === "database" && !row.data) {
    add("Media Library", row.publicId, "", "Database-stored media record has no image data");
  }
  if (row.storage === "cloudinary") {
    if (!row.externalUrl) add("Media Library", row.publicId, "", "Cloudinary media record has no URL");
    if (!row.cloudinaryPublicId) add("Media Library", row.publicId, row.externalUrl, "Cloudinary public ID is missing");
    if (row.externalUrl) check("Media Library delivery", row.publicId, row.externalUrl, { required: false });
  }
}

for (const value of remoteUrls) {
  try {
    const response = await fetch(value, { method: "HEAD", signal: AbortSignal.timeout(10000) });
    if (!response.ok) add("Remote image delivery", value, value, `Remote server returned HTTP ${response.status}`);
    else if (!response.headers.get("content-type")?.startsWith("image/")) {
      add("Remote image delivery", value, value, "Remote response is not an image");
    }
  } catch (error) {
    add("Remote image delivery", value, value, error instanceof Error ? error.message : "Remote request failed");
  }
}

console.log(`\nChecked ${mediaRows.length} media records and ${remoteUrls.size} remote image URLs.`);
if (!findings.length) console.log("No image problems found.");
else {
  console.log(`\n${findings.length} finding(s):\n`);
  for (const finding of findings) {
    console.log(`[${finding.area}] ${finding.where}\n    ${finding.problem}\n    ${finding.url}\n`);
  }
}
await mongoose.disconnect();
