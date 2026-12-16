import { existsSync } from "node:fs";
import path from "node:path";
import {
  isAllowedRemoteImageUrl,
  MEDIA_PATH,
  normalizeImageUrl,
  PLACEHOLDER_IMAGES,
  type PlaceholderKind,
} from "@/lib/image-url";

export { PLACEHOLDER_IMAGES } from "@/lib/image-url";
export type { PlaceholderKind } from "@/lib/image-url";

/**
 * Server-only image guard.
 *
 * The source archive did not include all referenced photography. Neutral local
 * placeholders keep layouts valid until real product images are uploaded. Real
 * local files, approved remote hosts and admin-uploaded /api/media URLs pass
 * through unchanged.
 */
export function isPlaceholderImageUrl(url: string | null | undefined): boolean {
  const value = String(url ?? "").trim();
  return !value || value.startsWith("/images/placeholder-");
}

export function safeImageUrl(
  url: string | null | undefined,
  kind: PlaceholderKind = "product",
): string {
  const value = normalizeImageUrl(url, kind);
  if (value === PLACEHOLDER_IMAGES[kind]) return value;
  if (isAllowedRemoteImageUrl(value)) return value;
  if (MEDIA_PATH.test(value)) return value;

  const [pathname] = value.split(/[?#]/);
  const publicRoot = path.resolve(process.cwd(), "public");
  const localFile = path.resolve(publicRoot, `.${pathname}`);

  if (localFile !== publicRoot && !localFile.startsWith(`${publicRoot}${path.sep}`)) {
    return PLACEHOLDER_IMAGES[kind];
  }

  try {
    return existsSync(localFile) ? value : PLACEHOLDER_IMAGES[kind];
  } catch {
    return PLACEHOLDER_IMAGES[kind];
  }
}

/**
 * Same validation as `safeImageUrl`, but returns `null` when no real image is available.
 * Storefront components use this to render a text-only/neutral layout instead of a
 * placeholder graphic.
 */
export function optionalImageUrl(
  url: string | null | undefined,
  kind: PlaceholderKind = "product",
): string | null {
  const value = safeImageUrl(url, kind);
  return isPlaceholderImageUrl(value) ? null : value;
}
