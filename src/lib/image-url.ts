/**
 * Client-safe image URL rules.
 *
 * Server-side modules also verify that local paths exist under public/ before
 * rendering them; this module only decides whether a URL is structurally safe.
 */

export const PLACEHOLDER_IMAGES = {
  hero: "/images/placeholder-hero.jpg",
  product: "/images/placeholder-product.jpg",
  collection: "/images/placeholder-collection.jpg",
  story: "/images/placeholder-story.jpg",
} as const;

export type PlaceholderKind = keyof typeof PLACEHOLDER_IMAGES;

/** Images uploaded through the admin panel and served from MongoDB. */
export const MEDIA_PATH = /^\/api\/media\/[a-zA-Z0-9-]{8,64}$/;

function siteHostname(): string | null {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!siteUrl) return null;
  try {
    return new URL(siteUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Keep in sync with next.config.ts remotePatterns and the CSP img-src list.
 * The site's own hostname is deliberately NOT listed: next/image throws at render time for
 * any remote host missing from remotePatterns, which would take the whole page down.
 * Absolute URLs on the site's own host are converted to local paths instead (see below).
 */
export const ALLOWED_REMOTE_HOSTS = new Set([
  "res.cloudinary.com",
  "images.unsplash.com",
]);

/** `https://<this site>/api/media/<id>` -> `/api/media/<id>`; anything else is returned unchanged. */
export function localizeOwnHostUrl(value: string): string {
  try {
    const url = new URL(value);
    const hostname = siteHostname();
    if (hostname && url.hostname.toLowerCase() === hostname && /^\/(api\/media\/|images\/)/.test(url.pathname)) {
      return `${url.pathname}${url.search}`;
    }
  } catch {
    // not an absolute URL
  }
  return value;
}

export function isAllowedRemoteImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ALLOWED_REMOTE_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** Structurally valid image URL; local existence is checked server-side. */
export function isSafeImageUrlInput(value: string): boolean {
  const url = localizeOwnHostUrl(value.trim());
  if (!url) return false;
  if (isAllowedRemoteImageUrl(url)) return true;
  if (!url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) return false;
  if (MEDIA_PATH.test(url)) return true;
  const [pathname] = url.split(/[?#]/);
  return !pathname.includes("\0") && !pathname.split("/").includes("..");
}

/** Safe for client use; does not check whether a local file exists. */
export function normalizeImageUrl(
  value: string | null | undefined,
  kind: PlaceholderKind = "product",
): string {
  if (!value || !value.trim()) return PLACEHOLDER_IMAGES[kind];
  const url = localizeOwnHostUrl(value.trim());
  if (isAllowedRemoteImageUrl(url)) return url;
  if (!url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) {
    return PLACEHOLDER_IMAGES[kind];
  }
  if (MEDIA_PATH.test(url)) return url;

  const [pathname] = url.split(/[?#]/);
  if (pathname.includes("\0") || pathname.split("/").includes("..")) {
    return PLACEHOLDER_IMAGES[kind];
  }
  return url;
}
