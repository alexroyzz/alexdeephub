import { cache } from "react";
import { connectDb } from "@/db";
import { Footer, Navigation, WebsiteSettings } from "@/models";
import { navigation } from "@/lib/config";
import { safeImageUrl } from "@/lib/image";
import { SITE_SETTING_DEFAULTS } from "@/lib/site-content";
import { safeExternalUrl, safeHref, safeInternalHref } from "@/lib/url";

type CmsLink = {
  label: string;
  href: string;
  sortOrder?: number;
  enabled?: boolean;
};

type CmsFooterGroup = {
  title: string;
  sortOrder?: number;
  enabled?: boolean;
  links: CmsLink[];
};

const FALLBACK_GROUPS: CmsFooterGroup[] = [
  {
    title: "Shop",
    sortOrder: 0,
    enabled: true,
    links: [{ label: "All iPhone covers", href: "/products", sortOrder: 0, enabled: true }],
  },
  {
    title: "Company",
    sortOrder: 1,
    enabled: true,
    links: [
      { label: "About", href: "/about", sortOrder: 0, enabled: true },
      { label: "Contact", href: "/contact", sortOrder: 1, enabled: true },
    ],
  },
];

type Chrome = {
  brandName: string;
  brandTagline: string;
  announcementText: string;
  announcementLinkText: string;
  announcementHref: string;
  logoUrl: string;
  contactEmail: string;
  instagramUrl: string;
  pinterestUrl: string;
  meeshoStoreUrl: string;
  footerDescription: string;
  copyrightText: string;
  items: { label: string; href: string }[];
  groups: { title: string; links: { label: string; href: string }[] }[];
};

function fallbackChrome(): Chrome {
  return {
    brandName: SITE_SETTING_DEFAULTS.brand_name,
    brandTagline: SITE_SETTING_DEFAULTS.brand_tagline,
    announcementText: SITE_SETTING_DEFAULTS.announcement_text,
    announcementLinkText: SITE_SETTING_DEFAULTS.announcement_link_text,
    announcementHref: SITE_SETTING_DEFAULTS.announcement_href,
    logoUrl: "",
    contactEmail: SITE_SETTING_DEFAULTS.contact_email,
    instagramUrl: SITE_SETTING_DEFAULTS.instagram_url,
    pinterestUrl: SITE_SETTING_DEFAULTS.pinterest_url,
    meeshoStoreUrl: SITE_SETTING_DEFAULTS.meesho_store_url,
    footerDescription: SITE_SETTING_DEFAULTS.footer_description,
    copyrightText: SITE_SETTING_DEFAULTS.copyright_text,
    items: navigation.map((item) => ({ label: item.label, href: item.href })),
    groups: FALLBACK_GROUPS.map((group) => ({
      title: group.title,
      links: group.links.map((link) => ({ label: link.label, href: link.href })),
    })),
  };
}

/** Reads saved navigation/footer as data. Public reads never mutate the CMS. */
export const getStorefrontChrome = cache(async function getStorefrontChrome(): Promise<Chrome> {
  const fallback = fallbackChrome();
  try {
    await connectDb();
  } catch (error) {
    console.warn("[storefront-chrome] database unavailable; using defaults", error);
    return fallback;
  }

  const [menu, footer, settingRows] = await Promise.all([
    Navigation.findOne({ slug: "main", status: "published" }).lean(),
    Footer.findOne({ slug: "main" }).lean(),
    WebsiteSettings.find({
      key: { $in: Object.keys(SITE_SETTING_DEFAULTS) },
    }).lean(),
  ]);

  const settings = new Map(
    settingRows.map((row: any) => [row.key, typeof row.value === "string" ? row.value : ""]),
  );
  const setting = (key: keyof typeof SITE_SETTING_DEFAULTS, fallbackValue: string) =>
    settings.get(key) || fallbackValue;

  const rawItems: CmsLink[] = Array.isArray(menu?.items) && menu.items.length
    ? menu.items
        .filter((item: CmsLink) => item?.enabled !== false && item?.label && item?.href)
        .sort((a: CmsLink, b: CmsLink) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((item: CmsLink) => ({ label: String(item.label), href: String(item.href) }))
    : fallback.items;

  const rawGroups: CmsFooterGroup[] =
    Array.isArray(footer?.groups) && footer.groups.length ? footer.groups : FALLBACK_GROUPS;

  return {
    brandName: setting("brand_name", fallback.brandName),
    brandTagline: setting("brand_tagline", fallback.brandTagline),
    announcementText: menu?.announcement?.enabled === false
      ? ""
      : menu?.announcement?.text || setting("announcement_text", fallback.announcementText),
    announcementLinkText: menu?.announcement?.linkText || setting("announcement_link_text", fallback.announcementLinkText),
    announcementHref: safeHref(
      menu?.announcement?.href || setting("announcement_href", fallback.announcementHref),
      fallback.announcementHref,
    ),
    logoUrl: (() => {
      const value = setting("logo_url", "");
      if (!value) return "";
      const url = safeImageUrl(value, "hero");
      return url.startsWith("/images/placeholder-") ? "" : url;
    })(),
    contactEmail: setting("contact_email", fallback.contactEmail),
    instagramUrl: safeExternalUrl(setting("instagram_url", fallback.instagramUrl), fallback.instagramUrl),
    pinterestUrl: safeExternalUrl(setting("pinterest_url", fallback.pinterestUrl), fallback.pinterestUrl),
    meeshoStoreUrl: safeExternalUrl(setting("meesho_store_url", fallback.meeshoStoreUrl), fallback.meeshoStoreUrl),
    footerDescription:
      (footer?.description as string) || setting("footer_description", fallback.footerDescription),
    copyrightText:
      (footer?.copyrightText as string) || setting("copyright_text", fallback.copyrightText),
    items: rawItems.map((item) => ({
      label: item.label,
      href: safeInternalHref(item.href, "/products"),
    })),
    groups: rawGroups
      .filter((group: CmsFooterGroup) => group?.enabled !== false && Array.isArray(group.links))
      .sort((a: CmsFooterGroup, b: CmsFooterGroup) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((group: CmsFooterGroup) => ({
        title: String(group.title),
        links: group.links
          .filter((link: CmsLink) => link?.enabled !== false && link?.label && link?.href)
          .sort((a: CmsLink, b: CmsLink) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          .map((link: CmsLink) => ({
            label: String(link.label),
            href: safeHref(link.href, "/products"),
          })),
      }))
      .filter((group: { links: unknown[] }) => group.links.length > 0),
  };
});
