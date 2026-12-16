import { connectDb } from "@/db";
import { Collection, Media, Navigation, Page, Product, SEO, WebsiteSettings } from "@/models";
import { isAllowedRemoteImageUrl } from "@/lib/image-url";

export type MediaUsage = {
  type: "product" | "collection" | "page" | "setting" | "navigation" | "seo";
  label: string;
};

type MediaLike = {
  _id?: unknown;
  publicId: string;
  externalUrl?: string | null;
};

const MEDIA_PATH = /^\/api\/media\/([a-zA-Z0-9-]{8,64})$/;

function siteOrigins(): string[] {
  const origins = new Set<string>();
  for (const value of [process.env.NEXT_PUBLIC_SITE_URL, "http://localhost:3000"]) {
    if (!value) continue;
    try {
      const url = new URL(value);
      origins.add(`${url.protocol}//${url.host}`);
    } catch {
      // Ignore malformed configuration.
    }
  }
  return Array.from(origins);
}

/** Every URL shape that can point at one media record. */
export function mediaUrlAliases(record: MediaLike): string[] {
  const local = `/api/media/${record.publicId}`;
  const aliases = new Set<string>([local]);
  for (const origin of siteOrigins()) aliases.add(`${origin}${local}`);
  if (record.externalUrl && isAllowedRemoteImageUrl(record.externalUrl)) {
    aliases.add(record.externalUrl);
  }
  return Array.from(aliases);
}

export function mediaPublicIdFromUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const match = MEDIA_PATH.exec(trimmed);
  if (match) return match[1];
  for (const origin of siteOrigins()) {
    if (!trimmed.startsWith(origin)) continue;
    const pathname = trimmed.slice(origin.length).split(/[?#]/)[0];
    const pathMatch = MEDIA_PATH.exec(pathname);
    if (pathMatch) return pathMatch[1];
  }
  return null;
}

function settingLabel(key: string): string {
  if (key.startsWith("site_image:")) {
    const slot = key.slice("site_image:".length);
    return `Website Settings → image slot “${slot.replaceAll("_", " ")}”`;
  }
  if (key === "logo_url") return "Website Settings → logo";
  if (key === "favicon_url") return "Website Settings → favicon";
  return `Website Settings → ${key.replaceAll("_", " ")}`;
}

function pageSectionLabel(section: any, state: "draft" | "published"): string {
  const title = typeof section?.title === "string" && section.title.trim() ? section.title.trim() : section?.kind ?? "section";
  return `Homepage → ${String(section?.kind ?? "section")} “${title}” (${state})`;
}

function addUsage(map: Map<string, MediaUsage[]>, publicId: string, usage: MediaUsage) {
  const rows = map.get(publicId) ?? [];
  if (!rows.some((row) => row.type === usage.type && row.label === usage.label)) rows.push(usage);
  map.set(publicId, rows);
}

/**
 * Resolves every storefront/admin reference to the supplied media records in one pass.
 *
 * References are matched by URL aliases *and* by `images.mediaId`, so an image cannot be
 * deleted while a product still points at it even if someone edited the stored URL by hand.
 */
export async function getMediaUsages(records: MediaLike[]): Promise<Map<string, MediaUsage[]>> {
  const map = new Map<string, MediaUsage[]>();
  if (!records.length) return map;
  await connectDb();

  const idsByUrl = new Map<string, string[]>();
  const idsByObjectId = new Map<string, string[]>();
  const urls: string[] = [];

  for (const record of records) {
    for (const alias of mediaUrlAliases(record)) {
      urls.push(alias);
      idsByUrl.set(alias, [...(idsByUrl.get(alias) ?? []), record.publicId]);
    }
    if (record._id) idsByObjectId.set(String(record._id), [record.publicId]);
  }

  const uniqueUrls = Array.from(new Set(urls));
  const objectIds = records.map((record) => record._id).filter(Boolean);

  const [products, collections, pages, settingRows, navigationRows, seoRows] = await Promise.all([
    Product.find({
      $or: [
        { "images.url": { $in: uniqueUrls } },
        ...(objectIds.length ? [{ "images.mediaId": { $in: objectIds } }] : []),
      ],
    })
      .select("name slug images")
      .lean(),
    Collection.find({ heroImageUrl: { $in: uniqueUrls } })
      .select("name slug")
      .lean(),
    Page.find({
      $or: [
        { "sections.draftConfig.imageUrl": { $in: uniqueUrls } },
        { "sections.publishedConfig.imageUrl": { $in: uniqueUrls } },
        { "seo.ogImageUrl": { $in: uniqueUrls } },
      ],
    })
      .select("title slug sections seo")
      .lean(),
    WebsiteSettings.find({
      $or: [{ "value.url": { $in: uniqueUrls } }, { value: { $in: uniqueUrls } }],
    })
      .select("key value")
      .lean(),
    Navigation.find({
      $or: [{ logoUrl: { $in: uniqueUrls } }, { faviconUrl: { $in: uniqueUrls } }],
    })
      .select("name slug logoUrl faviconUrl")
      .lean(),
    SEO.find({ ogImageUrl: { $in: uniqueUrls } }).select("path title").lean(),
  ]);

  for (const product of products as any[]) {
    const matched = new Set<string>();
    for (const image of product.images ?? []) {
      for (const publicId of idsByUrl.get(String(image?.url ?? "")) ?? []) matched.add(publicId);
      if (image?.mediaId) {
        for (const publicId of idsByObjectId.get(String(image.mediaId)) ?? []) matched.add(publicId);
      }
    }
    for (const publicId of matched) {
      addUsage(map, publicId, {
        type: "product",
        label: `Product “${product.name}” (${product.slug})`,
      });
    }
  }

  for (const collection of collections as any[]) {
    for (const publicId of idsByUrl.get(String(collection.heroImageUrl ?? "")) ?? []) {
      addUsage(map, publicId, {
        type: "collection",
        label: `Collection “${collection.name}” (${collection.slug})`,
      });
    }
  }

  for (const page of pages as any[]) {
    const pageName = page.title || page.slug || "page";
    for (const section of page.sections ?? []) {
      for (const state of ["draft", "published"] as const) {
        const config = state === "draft" ? section?.draftConfig : section?.publishedConfig;
        for (const publicId of idsByUrl.get(String(config?.imageUrl ?? "")) ?? []) {
          addUsage(map, publicId, { type: "page", label: pageSectionLabel(section, state) });
        }
      }
    }
    for (const publicId of idsByUrl.get(String(page.seo?.ogImageUrl ?? "")) ?? []) {
      addUsage(map, publicId, { type: "page", label: `Page “${pageName}” → social image` });
    }
  }

  for (const setting of settingRows as any[]) {
    const value = setting.value;
    const urlsInSetting = new Set<string>();
    if (typeof value === "string") urlsInSetting.add(value);
    else if (value && typeof value === "object" && typeof value.url === "string") {
      urlsInSetting.add(value.url);
    }
    for (const url of urlsInSetting) {
      for (const publicId of idsByUrl.get(url) ?? []) {
        addUsage(map, publicId, { type: "setting", label: settingLabel(String(setting.key)) });
      }
    }
  }

  for (const navigation of navigationRows as any[]) {
    for (const url of [navigation.logoUrl, navigation.faviconUrl]) {
      for (const publicId of idsByUrl.get(String(url ?? "")) ?? []) {
        addUsage(map, publicId, {
          type: "navigation",
          label: `Navigation “${navigation.name || navigation.slug || "main"}”`,
        });
      }
    }
  }

  for (const seo of seoRows as any[]) {
    for (const publicId of idsByUrl.get(String(seo.ogImageUrl ?? "")) ?? []) {
      addUsage(map, publicId, {
        type: "seo",
        label: `SEO “${seo.title || seo.path || "page"}” → social image`,
      });
    }
  }

  return map;
}

export async function findMediaUsages(record: MediaLike): Promise<MediaUsage[]> {
  return (await getMediaUsages([record])).get(record.publicId) ?? [];
}

export function describeUsages(usages: MediaUsage[]): string {
  if (!usages.length) return "";
  const labels = usages.slice(0, 3).map((usage) => usage.label);
  const extra = usages.length > labels.length ? ` and ${usages.length - labels.length} more` : "";
  return `${labels.join("; ")}${extra}`;
}

/** Rewrites embedded product image references from one media ObjectId to another. */
export async function moveMediaObjectIdReferences(
  oldId: unknown,
  newId: unknown,
): Promise<void> {
  if (!oldId || !newId || String(oldId) === String(newId)) return;
  await connectDb();
  await Product.updateMany(
    { "images.mediaId": oldId },
    { $set: { "images.$[image].mediaId": newId } },
    { arrayFilters: [{ "image.mediaId": oldId }] },
  );
}

/** True when another media record still points at the same Cloudinary asset. */
export async function isCloudinaryAssetInUse(
  cloudinaryPublicId: string,
  exceptPublicId?: string,
): Promise<boolean> {
  const value = String(cloudinaryPublicId ?? "").trim();
  if (!value) return false;
  await connectDb();
  const query: Record<string, unknown> = { cloudinaryPublicId: value };
  if (exceptPublicId) query.publicId = { $ne: exceptPublicId };
  return Boolean(await Media.exists(query));
}

/** Tag the library record that backs a URL, so the admin can see where an image is used. */
export async function tagMediaUsage(url: string | null | undefined, usageSlot: string): Promise<void> {
  const value = String(url ?? "").trim();
  if (!value) return;
  await connectDb();
  const publicId = mediaPublicIdFromUrl(value);
  const query = publicId
    ? { $or: [{ publicId }, { externalUrl: value }] }
    : { externalUrl: value };
  await Media.findOneAndUpdate(query, { $set: { usageSlot } });
}

export async function untagMediaUsage(url: string | null | undefined): Promise<void> {
  const value = String(url ?? "").trim();
  if (!value) return;
  await connectDb();
  const publicId = mediaPublicIdFromUrl(value);
  const query = publicId
    ? { $or: [{ publicId }, { externalUrl: value }] }
    : { externalUrl: value };
  const record = await Media.findOne(query).select("_id publicId externalUrl").lean();
  if (!record) return;
  const usages = await getMediaUsages([record]);
  if (usages.get(record.publicId)?.length) return;
  await Media.updateOne({ _id: record._id }, { $set: { usageSlot: "" } });
}

/**
 * Moves every known reference from one image URL to another.
 * Used by Media Library replacements so the replacement never leaves a dangling URL.
 */
export async function moveMediaReferences(oldUrls: string[], newUrl: string): Promise<void> {
  const urls = Array.from(new Set(oldUrls.map((url) => url.trim()).filter(Boolean)));
  if (!urls.length || !newUrl || urls.includes(newUrl)) return;
  await connectDb();

  for (const oldUrl of urls) {
    await Product.updateMany(
      { "images.url": oldUrl },
      { $set: { "images.$[image].url": newUrl } },
      { arrayFilters: [{ "image.url": oldUrl }] },
    );
    await Collection.updateMany({ heroImageUrl: oldUrl }, { $set: { heroImageUrl: newUrl } });
    await Navigation.updateMany({ logoUrl: oldUrl }, { $set: { logoUrl: newUrl } });
    await Navigation.updateMany({ faviconUrl: oldUrl }, { $set: { faviconUrl: newUrl } });
    await Page.updateMany({ "seo.ogImageUrl": oldUrl }, { $set: { "seo.ogImageUrl": newUrl } });
    await SEO.updateMany({ ogImageUrl: oldUrl }, { $set: { ogImageUrl: newUrl } });

    for (const configKey of ["draftConfig", "publishedConfig"] as const) {
      await Page.updateMany(
        { [`sections.${configKey}.imageUrl`]: oldUrl },
        { $set: { [`sections.$[section].${configKey}.imageUrl`]: newUrl } },
        { arrayFilters: [{ [`section.${configKey}.imageUrl`]: oldUrl }] },
      );
    }

    await WebsiteSettings.updateMany({ "value.url": oldUrl }, { $set: { "value.url": newUrl } });
    await WebsiteSettings.updateMany({ value: oldUrl }, { $set: { value: newUrl } });
  }
}

/**
 * Keep homepage slot-driven sections in sync when the Website Settings slot changes.
 * A section with its own custom image is preserved.
 */
export async function syncCmsSectionImage(
  kind: string,
  url: string,
  alt: string,
  previousUrl: string | null | undefined,
): Promise<void> {
  const page = await Page.findOne({ slug: "home" });
  if (!page) return;

  const sections = page.sections as any[];
  let section = sections.find((item) => item?.kind === kind);
  if (!section) {
    const titles: Record<string, string> = {
      hero: "Premium iPhone accessories",
      promotional: "Promotional banner",
      brand_story: "Our brand story",
    };
    const title = titles[kind];
    if (!title) return;

    const insertionIndex =
      kind === "hero" ? 0
        : kind === "promotional"
          ? Math.max(0, sections.findIndex((item) => item?.kind === "hero") + 1)
          : (() => {
              const newsletterIndex = sections.findIndex((item) => item?.kind === "newsletter");
              return newsletterIndex < 0 ? sections.length : newsletterIndex;
            })();
    const config = { imageUrl: url, imageAlt: alt || title };
    page.sections.splice(insertionIndex, 0, {
      kind,
      title,
      sortOrder: insertionIndex,
      enabled: true,
      status: "published",
      draftConfig: config,
      publishedConfig: config,
    } as any);
    sections.forEach((item, index) => {
      item.sortOrder = index;
    });
    await page.save();
    return;
  }

  let changed = false;
  for (const configKey of ["draftConfig", "publishedConfig"] as const) {
    const config = section[configKey] ?? {};
    const current = String(config?.imageUrl ?? "").trim();
    if (!current || current.startsWith("/images/placeholder-") || (previousUrl && current === previousUrl)) {
      section[configKey] = { ...config, imageUrl: url, imageAlt: alt || section.title };
      changed = true;
    }
  }
  if (changed) await page.save();
}

/** Clears only the homepage section overrides that point at a removed slot image. */
export async function clearCmsSectionImage(url: string): Promise<void> {
  const value = String(url ?? "").trim();
  if (!value) return;
  await connectDb();
  for (const configKey of ["draftConfig", "publishedConfig"] as const) {
    await Page.updateMany(
      { [`sections.${configKey}.imageUrl`]: value },
      { $set: { [`sections.$[section].${configKey}.imageUrl`]: "", [`sections.$[section].${configKey}.imageAlt`]: "" } },
      { arrayFilters: [{ [`section.${configKey}.imageUrl`]: value }] },
    );
  }
}
