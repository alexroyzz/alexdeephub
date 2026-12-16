import { cache } from "react";
import { connectDb } from "@/db";
import { WebsiteSettings } from "@/models";
import { siteConfig } from "@/lib/config";
import { optionalImageUrl, type PlaceholderKind } from "@/lib/image";

/**
 * Public pages must still render when the database is slow or unreachable.
 * Admin mutations keep their normal (longer) runtime behaviour.
 */
const DB_READ_TIMEOUT_MS = 2_000;

function withDbTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Database read timed out")), DB_READ_TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export const SITE_IMAGE_SLOTS = {
  hero_cases: {
    label: "Homepage hero",
    alt: "Alexdeephub iPhone cover collection",
    kind: "hero" as PlaceholderKind,
  },
  home_banner: {
    label: "Homepage promotional banner",
    alt: "Detail of an iPhone cover from Alexdeephub",
    kind: "hero" as PlaceholderKind,
  },
  products_hero: {
    label: "All Covers hero image",
    alt: "Black MagSafe iPhone cover in a premium lifestyle setting",
    kind: "hero" as PlaceholderKind,
  },
  about_hero: {
    label: "Our Story banner image",
    alt: "Black MagSafe iPhone cover held in a hand against a soft cream background",
    kind: "story" as PlaceholderKind,
  },
  story_main: {
    label: "Our Story image",
    alt: "Quality inspection of an Alexdeephub iPhone cover on the production line",
    kind: "story" as PlaceholderKind,
  },
  material_aramid: {
    label: "Materials section image",
    alt: "Detail of an iPhone cover finish",
    kind: "story" as PlaceholderKind,
  },
  og_default: {
    label: "Default social sharing image",
    alt: "Premium iPhone covers by Alexdeephub",
    kind: "hero" as PlaceholderKind,
  },
} as const;

export type SiteImageSlot = keyof typeof SITE_IMAGE_SLOTS;

/** Media-library usage tags and homepage section kinds driven by each slot. */
export const SITE_IMAGE_LIBRARY_SLOT: Record<SiteImageSlot, string> = {
  hero_cases: "hero",
  home_banner: "promotional",
  products_hero: "products_hero",
  about_hero: "about_hero",
  story_main: "story_main",
  material_aramid: "material_aramid",
  og_default: "og_default",
};

export const SITE_IMAGE_CMS_KIND: Partial<Record<SiteImageSlot, string>> = {
  hero_cases: "hero",
  home_banner: "promotional",
  story_main: "brand_story",
};

export const SITE_SETTING_DEFAULTS = {
  contact_email: siteConfig.email,
  instagram_url: siteConfig.socials.instagram,
  pinterest_url: siteConfig.socials.pinterest,
  announcement_text: siteConfig.announcement.text,
  seo_site_title: "Alexdeephub — iPhone 13, 14 & 15 Covers Made in Delhi",
  seo_site_description: siteConfig.description,
  google_site_verification: "",
  bing_site_verification: "",
  brand_name: "Alexdeephub",
  brand_tagline: "iPhone covers, curated",
  announcement_link_text: siteConfig.announcement.linkText,
  announcement_href: siteConfig.announcement.href,
  meesho_store_url: siteConfig.meeshoStoreUrl,
  footer_description: "An online catalogue of iPhone accessories selected for fit, material and considered design.",
  copyright_text: "Alexdeephub. All rights reserved.",
  logo_url: "",
  favicon_url: "",
} as const;

export type SiteSettingKey = keyof typeof SITE_SETTING_DEFAULTS;

export function isSiteImageSlot(value: string): value is SiteImageSlot {
  return Object.prototype.hasOwnProperty.call(SITE_IMAGE_SLOTS, value);
}

export function isSiteSettingKey(value: string): value is SiteSettingKey {
  return Object.prototype.hasOwnProperty.call(SITE_SETTING_DEFAULTS, value);
}

async function readSiteImageRow(slot: SiteImageSlot) {
  try {
    await connectDb();
    const row = await withDbTimeout(
      WebsiteSettings.findOne({ key: `site_image:${slot}` }).lean(),
    );
    const value = row?.value as { url?: string; alt?: string } | undefined;
    return { url: value?.url ?? null, alt: value?.alt ?? null };
  } catch (error) {
    // A transient database issue must never break a public page.
    console.warn(`[site-content] image slot "${slot}" unavailable`, error);
    return { url: null, alt: null };
  }
}

/**
 * Returns `null` when the slot has no real image (unset, invalid or the built-in
 * placeholder). Storefront pages use this so they never show a placeholder graphic.
 */
export const getSavedSiteImage = cache(async function getSavedSiteImage(slot: SiteImageSlot) {
  const fallback = SITE_IMAGE_SLOTS[slot];
  const stored = await readSiteImageRow(slot);
  if (!stored.url) return null;
  const url = optionalImageUrl(stored.url, fallback.kind);
  if (!url) return null;
  return { url, alt: stored.alt || fallback.alt };
});

export const getSiteSetting = cache(async function getSiteSetting(
  key: SiteSettingKey,
): Promise<string> {
  try {
    await connectDb();
    const row = await withDbTimeout(
      WebsiteSettings.findOne({ key }).lean(),
    );
    const value = typeof row?.value === "string" ? row.value : null;
    return value || SITE_SETTING_DEFAULTS[key];
  } catch (error) {
    console.warn(`[site-content] setting "${key}" unavailable`, error);
    return SITE_SETTING_DEFAULTS[key];
  }
});

export const getSiteSettings = cache(async function getSiteSettings(): Promise<
  Record<SiteSettingKey, string>
> {
  const keys = Object.keys(SITE_SETTING_DEFAULTS) as SiteSettingKey[];
  const values = await Promise.all(keys.map((key) => getSiteSetting(key)));
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Record<
    SiteSettingKey,
    string
  >;
});

/** Admin view: `null` means the slot is intentionally empty. */
export const getSavedSiteImages = cache(async function getSavedSiteImages(): Promise<
  Record<SiteImageSlot, { url: string; alt: string } | null>
> {
  const slots = Object.keys(SITE_IMAGE_SLOTS) as SiteImageSlot[];
  const values = await Promise.all(slots.map((slot) => getSavedSiteImage(slot)));
  return Object.fromEntries(slots.map((slot, index) => [slot, values[index]])) as Record<
    SiteImageSlot,
    { url: string; alt: string } | null
  >;
});
