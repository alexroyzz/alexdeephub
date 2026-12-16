/**
 * Client-safe URL helpers for CMS-authored content.
 *
 * CMS values are data, not trusted code. These helpers keep `next/link`, plain
 * anchors and inline styles from receiving javascript:, data: or other unsafe
 * values while preserving ordinary internal and https destinations.
 */

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

function clean(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Internal paths only, e.g. navigation links and CTA buttons. */
export function safeInternalHref(value: string | null | undefined, fallback = "/products"): string {
  const href = clean(value);
  if (!href || CONTROL_CHARACTERS.test(href)) return fallback;
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/\\")) return fallback;
  return href;
}

/** Internal paths plus ordinary http(s), mailto: and tel: destinations. */
export function safeHref(value: string | null | undefined, fallback = "/products"): string {
  const href = clean(value);
  if (!href || CONTROL_CHARACTERS.test(href)) return fallback;
  if (href.startsWith("/")) return safeInternalHref(href, fallback);

  try {
    const url = new URL(href);
    if (url.protocol === "mailto:" || url.protocol === "tel:") {
      return url.toString();
    }
    if (url.protocol === "https:" || url.protocol === "http:") {
      if (url.username || url.password) return fallback;
      return url.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/** Only the two Meesho hostnames the storefront is allowed to link to. */
export function safeMeeshoUrl(value: string | null | undefined): string | null {
  const href = clean(value);
  if (!href || CONTROL_CHARACTERS.test(href)) return null;
  try {
    const url = new URL(href);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    if (!["meesho.com", "www.meesho.com"].includes(url.hostname.toLowerCase())) return null;
    if (url.username || url.password || url.port) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Conservative CSS colour guard for CMS-managed section backgrounds. */
export function safeCssColor(value: string | null | undefined): string | undefined {
  const color = clean(value);
  if (!color || color.length > 100 || CONTROL_CHARACTERS.test(color)) return undefined;
  if (/^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(color)) return color;
  if (/^(rgb|rgba|hsl|hsla)\([^()]{1,80}\)$/i.test(color)) return color;
  return undefined;
}

export function safeExternalUrl(value: string | null | undefined, fallback = ""): string {
  const href = clean(value);
  if (!href) return fallback;
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return fallback;
    if (url.username || url.password) return fallback;
    return url.toString();
  } catch {
    return fallback;
  }
}
