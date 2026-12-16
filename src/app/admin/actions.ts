"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connectDb } from "@/db";
import { Collection, ContactInquiry, Media, Navigation, Footer, Page, Product, WebsiteSettings } from "@/models";
import { destroySession, getSessionUser } from "@/lib/auth";
import { idQuery } from "@/lib/catalog";
import { slugify } from "@/lib/format";
import { isSafeImageUrlInput } from "@/lib/image-url";
import {
  isSiteImageSlot,
  isSiteSettingKey,
  SITE_IMAGE_CMS_KIND,
  SITE_IMAGE_LIBRARY_SLOT,
  type SiteImageSlot,
} from "@/lib/site-content";
import {
  cloudinaryPublicIdFromUrl,
  destroyCloudinaryAsset,
  mediaRecordUrl,
} from "@/lib/media";
import {
  clearCmsSectionImage,
  describeUsages,
  findMediaUsages,
  isCloudinaryAssetInUse,
  mediaUrlAliases,
  moveMediaObjectIdReferences,
  moveMediaReferences,
  syncCmsSectionImage,
  tagMediaUsage,
  untagMediaUsage,
} from "@/lib/media-usage";
import { safeExternalUrl, safeHref, safeInternalHref, safeMeeshoUrl } from "@/lib/url";
import type { ActionState } from "@/lib/action-state";
import {
  categoryInputSchema,
  firstError,
  parseImages,
  parseLines,
  parseVariants,
  productInputSchema,
} from "@/lib/validation";

async function requireUser() {
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return null;
    } catch {
      return null;
    }
  }
  return getSessionUser();
}

function revalidateCatalogue() {
  revalidatePath("/", "layout");
  revalidatePath("/products");
  revalidatePath("/collections");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
}

function revalidateChrome() {
  revalidatePath("/", "layout");
  revalidatePath("/contact");
  revalidatePath("/studio-x7k9/settings");
}

function mongoIdQuery(id: string) {
  return idQuery(id);
}

function isSelf(row: any, rawId: string): boolean {
  const query = mongoIdQuery(rawId);
  if (!query) return false;
  const [field, value] = Object.entries(query)[0];
  return String(row[field]) === String(value);
}

async function nextNumericId(model: typeof Product | typeof Collection, field = "numericId") {
  const row = await model.findOne().sort({ [field]: -1 }).select(field).lean();
  return Math.max(0, Number((row as any)?.[field] ?? 0)) + 1;
}

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!user) return { status: "error", message: "Your session expired. Please sign in again.", errors: {} };
  await connectDb();
  const parsed = productInputSchema.safeParse({
    name: formData.get("name"), slug: formData.get("slug") ?? "",
    categoryId: formData.get("categoryId"), sku: formData.get("sku"),
    shortDescription: formData.get("shortDescription") ?? "", description: formData.get("description"),
    price: formData.get("price"), compareAtPrice: formData.get("compareAtPrice") || undefined,
    meeshoUrl: formData.get("meeshoUrl"), compatibility: formData.get("compatibility") ?? "",
    material: formData.get("material") ?? "", finish: formData.get("finish") ?? "",
    colorway: formData.get("colorway") ?? "", badge: formData.get("badge") ?? "",
    features: formData.get("features") ?? "", variants: formData.get("variants") ?? "",
    images: formData.get("images") ?? "", availability: formData.get("availability") ?? "in_stock",
    isPublished: formData.get("isPublished") === "published" || formData.get("isPublished") === "on", isFeatured: formData.get("isFeatured") === "on",
    sortOrder: formData.get("sortOrder") || 0, seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "",
  });
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", errors: firstError(parsed.error) };

  const data = parsed.data;
  const rawId = String(formData.get("id") ?? "");
  const idQuery = rawId ? mongoIdQuery(rawId) : null;
  const slug = slugify(data.slug || data.name);
  if (!slug) return { status: "error", message: "Add a product name.", errors: {} };
  const meeshoUrl = safeMeeshoUrl(data.meeshoUrl);
  if (!meeshoUrl) {
    return { status: "error", message: "The Buy Now URL must use a trusted Meesho domain.", errors: { meeshoUrl: "Valid Meesho URL required" } };
  }
  const duplicateSlugRows = await Product.find({ slug }).lean();
  const duplicateSlug = duplicateSlugRows.find((row: any) => !rawId || !isSelf(row, rawId));
  if (duplicateSlug) {
    return { status: "error", message: "That URL slug is already used.", errors: { slug: "Slug already in use" } };
  }
  let sku = String(data.sku ?? "").trim();
  if (!sku) {
    const existing = idQuery ? await Product.findOne(idQuery).select("sku").lean() : null;
    sku = existing?.sku ?? `ADH-${Date.now().toString(36).slice(-8).toUpperCase()}`;
  }
  const duplicateSkuRows = await Product.find({ sku }).lean();
  const duplicateSku = duplicateSkuRows.find((row: any) => !rawId || !isSelf(row, rawId));
  if (duplicateSku) {
    return { status: "error", message: "That SKU already exists.", errors: { sku: "SKU already in use" } };
  }

  let category = null;
  if (data.categoryId) {
    const categoryQuery = mongoIdQuery(String(data.categoryId));
    if (!categoryQuery) return { status: "error", message: "Invalid collection.", errors: { categoryId: "Invalid collection" } };
    category = await Collection.findOne(categoryQuery);
  }
  if (!category && idQuery) {
    const existing = await Product.findOne(idQuery).select("categoryId").lean();
    if (existing?.categoryId) category = await Collection.findById(existing.categoryId);
  }
  if (!category) {
    const selectedModel = String(data.compatibility ?? "").match(/iPhone\s*(13|14|15)/i)?.[1];
    category = selectedModel
      ? await Collection.findOne({ slug: `iphone-${selectedModel}-covers` })
      : await Collection.findOne({ isActive: true }).sort({ sortOrder: 1 });
  }
  if (!category) return { status: "error", message: "Create a collection before adding a product.", errors: { categoryId: "Collection required" } };

  const images = parseImages(data.images);
  // Products may be attached to a media-library record. Resolve the public ids so deleting
  // that image later can detect the product usage even if its URL was edited by hand.
  const requestedMediaIds = Array.from(
    new Set(images.map((image) => image.mediaId).filter((id): id is string => Boolean(id))),
  );
  const mediaRows = requestedMediaIds.length
    ? await Media.find({ publicId: { $in: requestedMediaIds } }).select("_id publicId").lean()
    : [];
  const mediaIdByPublicId = new Map(mediaRows.map((row: any) => [row.publicId, row._id]));
  // No photo means no image row: the storefront shows a text/neutral layout at render time, and
  // the product stays identifiable as "needs a real photo" instead of carrying a fake one.
  const imageRows = images.map((image, index) => ({
    url: image.url,
    alt: image.alt || `${data.name} iPhone cover`,
    sortOrder: index,
    ...(image.mediaId && mediaIdByPublicId.has(image.mediaId)
      ? { mediaId: mediaIdByPublicId.get(image.mediaId) }
      : {}),
  }));
  const description = data.description || parseLines(data.features).join(". ") || `${data.name} — premium iPhone cover`;
  const values: Record<string, unknown> = {
    name: data.name, slug, categoryId: category._id, sku,
    shortDescription: data.shortDescription || null, description,
    price: data.price, compareAtPrice: data.compareAtPrice && data.compareAtPrice > data.price ? data.compareAtPrice : null,
    meeshoUrl, compatibility: data.compatibility || null, material: data.material || null,
    finish: data.finish || null, colorway: data.colorway || null, badge: data.badge || null,
    features: parseLines(data.features), variants: parseVariants(data.variants), images: imageRows,
    availability: data.availability, isPublished: data.isPublished, isFeatured: data.isFeatured,
    sortOrder: data.sortOrder, seoTitle: data.seoTitle || null, seoDescription: data.seoDescription || null,
  };
  try {
    if (idQuery) await Product.findOneAndUpdate(idQuery, { $set: values }, { runValidators: true });
    else await Product.create({ ...values, numericId: await nextNumericId(Product) });
  } catch (error) {
    console.error("[admin] product save failed", error);
    return { status: "error", message: "Could not save this cover.", errors: {} };
  }
  revalidateCatalogue();
  revalidatePath(`/products/${slug}`);
  redirect(`/studio-x7k9/products?saved=${encodeURIComponent(data.name)}`);
}

export async function deleteProduct(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const query = mongoIdQuery(String(formData.get("id") ?? ""));
  if (query) await Product.findOneAndDelete(query);
  revalidateCatalogue();
  redirect("/studio-x7k9/products?deleted=1");
}

export async function toggleProductPublished(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const query = mongoIdQuery(String(formData.get("id") ?? ""));
  if (!query) redirect("/studio-x7k9/products");
  const product = await Product.findOne(query);
  if (product) { product.isPublished = !product.isPublished; await product.save(); revalidateCatalogue(); }
  redirect("/studio-x7k9/products?updated=1");
}

export async function saveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!await requireUser()) return { status: "error", message: "Your session expired.", errors: {} };
  await connectDb();
  const parsed = categoryInputSchema.safeParse({
    name: formData.get("name"), slug: formData.get("slug") ?? "", deviceModel: formData.get("deviceModel"),
    tagline: formData.get("tagline") ?? "", description: formData.get("description") ?? "",
    heroImageUrl: formData.get("heroImageUrl") ?? "", seoTitle: formData.get("seoTitle") ?? "",
    seoDescription: formData.get("seoDescription") ?? "", sortOrder: formData.get("sortOrder") || 0,
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", errors: firstError(parsed.error) };
  const data = parsed.data;
  const slug = slugify(data.slug || data.name);
  const rawId = String(formData.get("id") ?? "");
  const idQuery = rawId ? mongoIdQuery(rawId) : null;
  const duplicate = await Collection.findOne({
    slug,
    ...(idQuery ? { $nor: [idQuery] } : {}),
  }).lean();
  if (duplicate) return { status: "error", message: "That collection URL is already in use.", errors: { slug: "Slug already in use" } };
  const values = {
    name: data.name, slug, deviceModel: data.deviceModel, tagline: data.tagline || null,
    description: data.description || null, heroImageUrl: data.heroImageUrl || null,
    seoTitle: data.seoTitle || null, seoDescription: data.seoDescription || null,
    sortOrder: data.sortOrder, isActive: data.isActive,
  };
  const previous = idQuery
    ? await Collection.findOne(idQuery).select("heroImageUrl").lean()
    : null;
  try {
    if (idQuery) await Collection.findOneAndUpdate(idQuery, { $set: values }, { runValidators: true });
    else await Collection.create({ ...values, numericId: await nextNumericId(Collection) });
  } catch (error) {
    console.error("[admin] collection save failed", error);
    return { status: "error", message: "Could not save this collection.", errors: {} };
  }
  if ((previous?.heroImageUrl ?? "") !== (values.heroImageUrl ?? "")) {
    await untagMediaUsage(previous?.heroImageUrl);
    await tagMediaUsage(values.heroImageUrl, "collection");
  }
  revalidateCatalogue();
  redirect("/studio-x7k9/collections?saved=1");
}

export async function deleteCategory(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const query = mongoIdQuery(String(formData.get("id") ?? ""));
  if (!query) redirect("/studio-x7k9/collections");
  const category = await Collection.findOne(query);
  if (category && await Product.exists({ categoryId: category._id })) redirect("/studio-x7k9/collections?error=Move+or+delete+the+covers+first");
  if (category) await category.deleteOne();
  revalidateCatalogue();
  redirect("/studio-x7k9/collections?deleted=1");
}

export async function saveSiteImage(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const slot = String(formData.get("slot") ?? "");
  const url = String(formData.get("url") ?? "").trim();
  const alt = String(formData.get("alt") ?? "").trim();
  if (!isSiteImageSlot(slot) || !isSafeImageUrlInput(url) || !alt || alt.length > 240) {
    redirect("/studio-x7k9/settings?error=Invalid+image");
  }
  if (url.startsWith("/images/placeholder-")) {
    redirect("/studio-x7k9/settings?error=That+is+the+built-in+placeholder.+Upload+a+real+image+in+the+Media+library+first");
  }
  await connectDb();
  const existing = await WebsiteSettings.findOne({ key: `site_image:${slot}` }).lean();
  const previousUrl =
    existing && typeof existing.value === "object" && existing.value && "url" in existing.value
      ? String((existing.value as { url?: unknown }).url ?? "")
      : "";

  await WebsiteSettings.findOneAndUpdate(
    { key: `site_image:${slot}` },
    { $set: { value: { url, alt } } },
    { upsert: true },
  );
  await tagMediaUsage(url, SITE_IMAGE_LIBRARY_SLOT[slot]);
  if (previousUrl && previousUrl !== url) await untagMediaUsage(previousUrl);

  const cmsKind = SITE_IMAGE_CMS_KIND[slot];
  if (cmsKind) await syncCmsSectionImage(cmsKind, url, alt, previousUrl);

  revalidatePath("/", "layout");
  revalidatePath("/products");
  revalidatePath("/about");
  redirect("/studio-x7k9/settings?saved=image");
}

export async function removeSiteImage(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const slot = String(formData.get("slot") ?? "");
  if (!isSiteImageSlot(slot)) redirect("/studio-x7k9/settings");
  await connectDb();
  const existing = await WebsiteSettings.findOne({ key: `site_image:${slot}` }).lean();
  const previousUrl =
    existing && typeof existing.value === "object" && existing.value && "url" in existing.value
      ? String((existing.value as { url?: unknown }).url ?? "")
      : "";

  await WebsiteSettings.deleteOne({ key: `site_image:${slot}` });
  if (previousUrl) {
    await untagMediaUsage(previousUrl);
    const cmsKind = SITE_IMAGE_CMS_KIND[slot];
    if (cmsKind) await clearCmsSectionImage(previousUrl);
  }
  revalidatePath("/", "layout");
  revalidatePath("/products");
  revalidatePath("/about");
  redirect("/studio-x7k9/settings?saved=image-reset");
}

export async function saveSiteSetting(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const key = String(formData.get("key") ?? "");
  const value = String(formData.get("value") ?? "").trim();
  if (!isSiteSettingKey(key)) redirect("/studio-x7k9/settings?error=Unknown+setting");

  const urlKeys = ["instagram_url", "pinterest_url", "meesho_store_url", "announcement_href", "logo_url", "favicon_url"];
  const emailKeys = ["contact_email"];
  const maxLength = ["seo_site_description", "footer_description"].includes(key) ? 500 : 300;
  if (value.length > maxLength) redirect("/studio-x7k9/settings?error=Value+too+long");
  if (emailKeys.includes(key) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    redirect("/studio-x7k9/settings?error=Invalid+email");
  }
  if (urlKeys.includes(key)) {
    if (key === "announcement_href") {
      if (!safeHref(value, "")) redirect("/studio-x7k9/settings?error=Invalid+URL");
    } else if (["logo_url", "favicon_url"].includes(key)) {
      if (value && !isSafeImageUrlInput(value)) redirect("/studio-x7k9/settings?error=Invalid+image+URL");
    } else if (!safeExternalUrl(value, "")) {
      redirect("/studio-x7k9/settings?error=Invalid+URL");
    }
  }

  await connectDb();
  const previousRow = ["logo_url", "favicon_url"].includes(key)
    ? await WebsiteSettings.findOne({ key }).lean()
    : null;
  await WebsiteSettings.findOneAndUpdate({ key }, { $set: { value } }, { upsert: true, runValidators: true });
  if (["logo_url", "favicon_url"].includes(key)) {
    const previousValue = typeof previousRow?.value === "string" ? previousRow.value : "";
    await tagMediaUsage(value, key);
    if (previousValue && previousValue !== value) await untagMediaUsage(previousValue);
  }
  revalidateChrome();
  redirect(key.startsWith("seo_") || key.endsWith("_verification") ? "/studio-x7k9/seo?saved=setting" : "/studio-x7k9/settings?saved=setting");
}

export async function assignMediaSlot(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const publicId = String(formData.get("publicId") ?? "").slice(0, 64);
  const slot = String(formData.get("slot") ?? "").trim();
  // Slots that drive a storefront section directly, plus library-only tags for images that are
  // picked by URL inside the product and collection forms.
  const allowedSlots = new Set([
    "hero", "promotional", "products_hero", "about_hero", "story_main", "logo_url", "favicon_url", "material_aramid", "og_default",
    "product_main", "product_gallery", "collection",
  ]);
  if (!allowedSlots.has(slot)) redirect("/studio-x7k9/media?error=Invalid+slot");
  const record = await Media.findOne({ publicId });
  if (!record) redirect("/studio-x7k9/media?error=Image+not+found");

  record.usageSlot = slot;
  await record.save();
  const url = mediaRecordUrl(record);
  const settingKeys: Record<string, string> = {
    hero: "site_image:hero_cases",
    promotional: "site_image:home_banner",
    products_hero: "site_image:products_hero",
    about_hero: "site_image:about_hero",
    story_main: "site_image:story_main",
    logo_url: "logo_url",
    favicon_url: "favicon_url",
    material_aramid: "site_image:material_aramid",
    og_default: "site_image:og_default",
  };
  const settingKey = settingKeys[slot];
  let previousUrl = "";
  if (settingKey) {
    const previous = await WebsiteSettings.findOne({ key: settingKey }).lean();
    if (typeof previous?.value === "string") previousUrl = previous.value;
    else if (previous?.value && typeof previous.value === "object" && "url" in previous.value) {
      previousUrl = String((previous.value as { url?: unknown }).url ?? "");
    }
    await WebsiteSettings.findOneAndUpdate(
      { key: settingKey },
      { $set: { value: settingKey.startsWith("site_image:")
        ? { url, alt: record.alt || "" }
        : url } },
      { upsert: true },
    );
  }
  const cmsKindBySlot: Record<string, string> = {
    hero: "hero",
    promotional: "promotional",
    story_main: "brand_story",
  };
  const cmsKind = cmsKindBySlot[slot];
  if (cmsKind) await syncCmsSectionImage(cmsKind, url, record.alt || "", previousUrl);
  if (previousUrl && previousUrl !== url) await untagMediaUsage(previousUrl);
  revalidatePath("/", "layout");
  revalidatePath("/products");
  revalidatePath("/about");
  revalidatePath("/studio-x7k9/media");
  redirect("/studio-x7k9/media?saved=assigned");
}

export async function updateMediaAlt(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const publicId = String(formData.get("publicId") ?? "");
  const alt = String(formData.get("alt") ?? "").trim();
  if (!publicId || alt.length > 240) redirect("/studio-x7k9/media?error=Invalid+alt+text");
  await Media.findOneAndUpdate({ publicId }, { $set: { alt } }, { runValidators: true });
  revalidatePath("/", "layout");
  revalidatePath("/studio-x7k9/media");
  redirect("/studio-x7k9/media?saved=alt");
}

export async function replaceMedia(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const oldPublicId = String(formData.get("oldPublicId") ?? "");
  const newPublicId = String(formData.get("newPublicId") ?? "");
  if (!oldPublicId || !newPublicId || oldPublicId === newPublicId) {
    redirect("/studio-x7k9/media?error=Invalid+replacement");
  }
  const [oldRecord, newRecord] = await Promise.all([
    Media.findOne({ publicId: oldPublicId }),
    Media.findOne({ publicId: newPublicId }),
  ]);
  if (!oldRecord || !newRecord) redirect("/studio-x7k9/media?error=Image+not+found");

  // Capture every URL/object identity that currently points at the two records *before*
  // the old record starts serving the new binary.
  const oldAliases = mediaUrlAliases(oldRecord as any);
  const newAliases = mediaUrlAliases(newRecord as any);
  const oldUrlBefore = mediaRecordUrl(oldRecord as any);
  const oldCloudinaryId =
    String((oldRecord as any).cloudinaryPublicId ?? "").trim() ||
    cloudinaryPublicIdFromUrl(oldRecord.externalUrl);
  const newCloudinaryId =
    String((newRecord as any).cloudinaryPublicId ?? "").trim() ||
    cloudinaryPublicIdFromUrl(newRecord.externalUrl);
  const oldObjectId = oldRecord._id;
  const newObjectId = newRecord._id;

  // Keep the old *record* (and therefore its stable /api/media identity) and copy the
  // replacement binary into it. This is what makes product/collection/CMS references safe.
  oldRecord.filename = newRecord.filename;
  oldRecord.mimeType = newRecord.mimeType;
  oldRecord.sizeBytes = newRecord.sizeBytes;
  oldRecord.width = newRecord.width;
  oldRecord.height = newRecord.height;
  oldRecord.storage = newRecord.storage;
  oldRecord.externalUrl =
    newRecord.storage === "cloudinary" && newRecord.externalUrl && isSafeImageUrlInput(newRecord.externalUrl)
      ? newRecord.externalUrl
      : undefined;
  (oldRecord as any).cloudinaryPublicId =
    newRecord.storage === "cloudinary" ? newCloudinaryId ?? "" : "";
  oldRecord.data = newRecord.storage === "database" ? newRecord.data : undefined;
  await oldRecord.save();

  const oldUrlAfter = mediaRecordUrl(oldRecord as any);

  // References to the replacement record must survive its deletion.
  await moveMediaReferences(newAliases, oldUrlAfter);
  await moveMediaObjectIdReferences(newObjectId, oldObjectId);
  // A Cloudinary-backed old record changes URL; move any references that still use the
  // previous delivery URL. Database records keep their /api/media/<publicId> URL.
  if (oldUrlBefore !== oldUrlAfter) await moveMediaReferences(oldAliases, oldUrlAfter);

  await newRecord.deleteOne();

  // The old remote asset is no longer referenced by the surviving record. Destroy it so
  // Cloudinary and MongoDB stay in sync; the replacement asset is now owned by oldRecord.
  if (oldCloudinaryId && oldCloudinaryId !== newCloudinaryId) {
    if (!(await isCloudinaryAssetInUse(oldCloudinaryId, oldRecord.publicId))) {
      const destroyed = await destroyCloudinaryAsset(oldCloudinaryId);
      if (!destroyed) {
        console.error("[media] replacement succeeded but old Cloudinary asset cleanup failed", oldCloudinaryId);
        redirect("/studio-x7k9/media?error=Replacement+saved%2C+but+old+Cloudinary+asset+cleanup+failed");
      }
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/about");
  revalidatePath("/studio-x7k9/media");
  redirect("/studio-x7k9/media?saved=replaced");
}

export async function deleteMedia(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();
  const publicId = String(formData.get("publicId") ?? "").slice(0, 64);
  const record = await Media.findOne({ publicId });
  if (!record) redirect("/studio-x7k9/media?error=Image+not+found");

  // Covers products (URL + embedded mediaId), collections, homepage draft/published
  // sections, page SEO images, settings (including logo/favicon) and SEO records.
  const usages = await findMediaUsages(record as any);
  if (usages.length) {
    const detail = describeUsages(usages);
    redirect(
      `/studio-x7k9/media?error=${encodeURIComponent(
        `Image is still in use${detail ? ` by ${detail}` : ""}. Replace or remove those references first.`,
      )}`,
    );
  }

  const cloudinaryId =
    String((record as any).cloudinaryPublicId ?? "").trim() ||
    cloudinaryPublicIdFromUrl(record.externalUrl);
  if (record.storage === "cloudinary" && !cloudinaryId) {
    redirect("/studio-x7k9/media?error=Cloudinary+asset+ID+is+missing.+The+media+record+was+kept");
  }
  if (cloudinaryId && !(await isCloudinaryAssetInUse(cloudinaryId, record.publicId))) {
    const destroyed = await destroyCloudinaryAsset(cloudinaryId);
    if (!destroyed) {
      redirect("/studio-x7k9/media?error=Cloudinary+could+not+delete+this+image.+The+media+record+was+kept");
    }
  }

  await record.deleteOne();
  revalidateChrome();
  revalidatePath("/studio-x7k9/media");
  redirect("/studio-x7k9/media?saved=deleted");
}

export async function saveHomepageSettings(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  await connectDb();

  let page = await Page.findOne({ slug: "home" });
  if (!page) {
    page = await Page.create({ slug: "home", title: "Homepage", status: "published", sections: [] });
  }

  let invalidImageField = false;
  const sectionConfig = (prefix: string, fields: Record<string, string | boolean>) => {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === "boolean") {
        result[key] = value;
        continue;
      }
      const input = String(formData.get(`${prefix}_${key}`) ?? value).trim().slice(0, 2000);
      if (key === "buttonHref") result[key] = safeHref(input, value || "/products");
      else if (key === "imageUrl") {
        // A stored placeholder is not a real image; treat it as empty instead of blocking save.
        if (input.startsWith("/images/placeholder-")) result[key] = "";
        else {
          if (input && !isSafeImageUrlInput(input)) invalidImageField = true;
          result[key] = input && isSafeImageUrlInput(input) ? input : "";
        }
      }
      else result[key] = input;
    }
    return result;
  };

  const defaults: Record<string, Record<string, unknown>> = {
    hero: sectionConfig("hero", {
      eyebrow: "The Alexdeephub edit",
      heading: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      buttonLabel: "",
      buttonHref: "/products",
    }),
    promotional: sectionConfig("promo", {
      eyebrow: "",
      heading: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      buttonLabel: "",
      buttonHref: "/products",
    }),
    featured_grid: sectionConfig("featured", {
      eyebrow: "",
      heading: "",
      description: "",
      buttonLabel: "",
      buttonHref: "/products",
    }),
    brand_story: sectionConfig("story", {
      eyebrow: "",
      heading: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      buttonLabel: "",
      buttonHref: "/about",
    }),
  };

  // Refuse the whole save rather than quietly dropping an image the admin just entered.
  if (invalidImageField) redirect("/studio-x7k9/homepage?error=Image+URL+is+not+valid.+Use+a+media-library+URL+or+an+approved+https+image");

  const selectedIds = (key: string) =>
    String(formData.get(key) ?? "")
      .split(",")
      .map((id) => mongoIdQuery(id.trim()))
      .filter((query): query is Record<string, unknown> => {
        if (!query) return false;
        return Object.keys(query)[0] === "_id";
      })
      .map((query) => String(Object.values(query)[0]));

  const featuredIds = selectedIds("featured_product_ids");
  const bestsellerIds = selectedIds("bestseller_product_ids");

  const kinds = ["hero", "promotional", "featured_grid", "brand_story"];
  for (const kind of kinds) {
    const config = defaults[kind];
    const textValues = ["eyebrow", "heading", "description", "buttonLabel", "imageUrl"]
      .map((key) => String(config[key] ?? "").trim())
      .filter(Boolean);
    const hasContent =
      textValues.length > 0 ||
      (kind === "featured_grid" && (featuredIds.length > 0 || bestsellerIds.length > 0));

    let section = page.sections.find((item: any) => item.kind === kind);
    if (!section && !hasContent) continue; // Never create an empty homepage section.
    if (!section) {
      page.sections.push({
        kind,
        title: kind === "brand_story" ? "Brand story" : kind,
        sortOrder: page.sections.length,
        enabled: false,
        status: "published",
        draftConfig: config,
        publishedConfig: config,
      } as any);
      section = page.sections[page.sections.length - 1];
    }
    const visibilityKey = kind === "featured_grid" ? "featured" : kind === "brand_story" ? "story" : kind;
    // An empty section stays hidden on the storefront even if "Visible" was ticked.
    section.enabled = hasContent && formData.get(`show_${visibilityKey}`) === "on";
    section.draftConfig = config;
    section.publishedConfig = config;
    section.status = "published";
  }

  await Product.updateMany({}, { $set: { isFeatured: false, isBestseller: false } });
  if (featuredIds.length) await Product.updateMany({ _id: { $in: featuredIds } }, { $set: { isFeatured: true } });
  if (bestsellerIds.length) await Product.updateMany({ _id: { $in: bestsellerIds } }, { $set: { isBestseller: true, isFeatured: true } });

  await page.save();
  revalidateCatalogue();
  revalidatePath("/studio-x7k9/homepage");
  redirect("/studio-x7k9/homepage?saved=1");
}

export async function setInquiryStatus(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const query = mongoIdQuery(String(formData.get("id") ?? ""));
  const status = String(formData.get("status") ?? "");
  if (!query || !["new", "handled"].includes(status)) redirect("/studio-x7k9/inquiries?error=Invalid+update");
  await connectDb();
  await ContactInquiry.updateOne(query, { $set: { status } });
  revalidatePath("/studio-x7k9/inquiries");
  redirect("/studio-x7k9/inquiries?saved=status");
}

export async function saveNavigation(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const labels = formData.getAll("nav_label").map((value) => String(value).trim());
  const hrefs = formData.getAll("nav_href").map((value) => String(value).trim());
  const items = labels
    .map((label, index) => ({ label: label.slice(0, 60), href: hrefs[index] ?? "", sortOrder: index, enabled: true }))
    .filter((item) => item.label && item.href)
    .map((item) => ({ ...item, href: safeInternalHref(item.href, "") }))
    .filter((item) => item.label && item.href)
    .slice(0, 8);
  if (!items.length) redirect("/studio-x7k9/settings?error=Add+at+least+one+navigation+link");

  const announcementText = String(formData.get("announcement_text") ?? "").trim().slice(0, 200);
  const announcementHref = safeHref(String(formData.get("announcement_href") ?? "/products"), "/products");

  await connectDb();
  await Navigation.findOneAndUpdate(
    { slug: "main" },
    {
      $set: {
        name: "Main navigation",
        status: "published",
        announcement: {
          enabled: true,
          text: announcementText,
          linkText: String(formData.get("announcement_link_text") ?? "Explore the collection").trim().slice(0, 80),
          href: announcementHref,
        },
        items,
      },
    },
    { upsert: true, runValidators: true },
  );
  revalidateChrome();
  redirect("/studio-x7k9/settings?saved=navigation");
}

export async function saveFooter(formData: FormData): Promise<void> {
  if (!await requireUser()) redirect("/studio-x7k9/login");
  const groups: { title: string; sortOrder: number; enabled: boolean; links: { label: string; href: string; sortOrder: number; enabled: boolean }[] }[] = [];

  for (let groupIndex = 0; groupIndex < 3; groupIndex++) {
    const title = String(formData.get(`footer_group_title_${groupIndex}`) ?? "").trim().slice(0, 60);
    const rawLinks = String(formData.get(`footer_links_${groupIndex}`) ?? "");
    if (!title || !rawLinks) continue;
    const links = rawLinks
      .split("\n")
      .map((line, linkIndex) => {
        const [label, ...hrefParts] = line.split("|");
        const href = safeHref(hrefParts.join("|"), "");
        return { label: label?.trim().slice(0, 60) ?? "", href, sortOrder: linkIndex, enabled: true };
      })
      .filter((link) => link.label && link.href)
      .slice(0, 12);
    if (links.length) groups.push({ title, sortOrder: groupIndex, enabled: true, links });
  }

  if (!groups.length) redirect("/studio-x7k9/settings?error=Add+at+least+one+footer+group");

  await connectDb();
  await Footer.findOneAndUpdate(
    { slug: "main" },
    {
      $set: {
        groups,
        description: String(formData.get("footer_description") ?? "").trim().slice(0, 500),
        copyrightText: String(formData.get("copyright_text") ?? "").trim().slice(0, 200),
      },
    },
    { upsert: true, runValidators: true },
  );
  revalidateChrome();
  redirect("/studio-x7k9/settings?saved=footer");
}

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/studio-x7k9/login?signedOut=1");
}
