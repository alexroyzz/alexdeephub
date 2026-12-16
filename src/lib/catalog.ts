import { connectDb } from "@/db";
import { Collection, Media, Product } from "@/models";
import { localizeOwnHostUrl, MEDIA_PATH } from "@/lib/image-url";

export type ProductWithImages = Record<string, any> & { category: Record<string, any>; images: any[] };

export type ProductFilters = {
  categorySlug?: string;
  categoryId?: number | string;
  featured?: boolean;
  search?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
  limit?: number;
  includeUnpublished?: boolean;
  page?: number;
  perPage?: number;
};

const OBJECT_ID = /^[a-f\d]{24}$/i;
const NO_RESULTS = { _id: { $in: [] } };

function plain<T>(doc: T): any {
  if (!doc) return doc;
  const value = (doc as any).toObject ? (doc as any).toObject() : doc;
  if (value._id && value.id === undefined) value.id = value.numericId ?? String(value._id);
  return value;
}

/** Numeric IDs and ObjectId strings are both accepted from CMS records and forms. */
export function idQuery(id: number | string | null | undefined): Record<string, unknown> | null {
  if (typeof id === "number") {
    return Number.isSafeInteger(id) && id > 0 ? { numericId: id } : null;
  }
  const value = String(id ?? "").trim();
  if (!value) return null;
  if (OBJECT_ID.test(value)) return { _id: value };
  const numeric = Number(value);
  if (Number.isSafeInteger(numeric) && numeric > 0) return { numericId: numeric };
  return null;
}

async function categoryObjectId(
  value: number | string | null | undefined,
  { activeOnly = true } = {},
): Promise<string | null> {
  const query = idQuery(value);
  if (!query) return null;
  const category = await Collection.findOne({
    ...query,
    ...(activeOnly ? { isActive: true } : {}),
  }).select("_id").lean();
  return category ? String(category._id) : null;
}

async function buildProductQuery(
  filters: ProductFilters,
  { activeOnlyCategories = true } = {},
): Promise<Record<string, any>> {
  const query: Record<string, any> = {};
  if (!filters.includeUnpublished) query.isPublished = true;
  if (filters.featured) query.isFeatured = true;

  if (filters.categorySlug !== undefined) {
    const slug = String(filters.categorySlug).trim();
    const category = slug
      ? await Collection.findOne({
          slug,
          ...(activeOnlyCategories ? { isActive: true } : {}),
        }).select("_id").lean()
      : null;
    query.categoryId = category ? category._id : NO_RESULTS;
  }

  if (filters.categoryId !== undefined) {
    const categoryObject = await categoryObjectId(filters.categoryId, { activeOnly: activeOnlyCategories });
    query.categoryId = categoryObject ?? NO_RESULTS;
  }

  if (filters.search?.trim()) {
    query.$text = { $search: filters.search.trim().slice(0, 80) };
  }
  return query;
}

export async function getProducts(filters: ProductFilters = {}): Promise<ProductWithImages[]> {
  await connectDb();
  const query = await buildProductQuery(filters);
  const sort =
    filters.sort === "price-asc" ? { price: 1 } :
    filters.sort === "price-desc" ? { price: -1 } :
    filters.sort === "newest" ? { createdAt: -1 } :
    { isFeatured: -1, sortOrder: 1, createdAt: -1 };

  let mongoQuery = Product.find(query).populate("categoryId").sort(sort as any);
  const limit = filters.limit ?? filters.perPage;
  if (limit && limit > 0) {
    const page = Math.max(1, Math.floor(filters.page ?? 1));
    mongoQuery = mongoQuery.skip((page - 1) * limit).limit(limit);
  }

  const rows = await mongoQuery.lean();
  return rows.map((row: any) => {
    const category = plain(row.categoryId);
    const product = plain(row);
    product.category = category;
    product.images = (product.images ?? []).sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return product;
  });
}

export async function getProductBySlug(slug: string, { includeUnpublished = false } = {}) {
  await connectDb();
  const row = await Product.findOne({
    slug,
    ...(includeUnpublished ? {} : { isPublished: true }),
  }).populate("categoryId").lean();
  if (!row) return null;
  const product = plain(row) as any;
  product.category = plain(row.categoryId);
  product.images = (product.images ?? []).sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return product as ProductWithImages;
}

export async function getProductById(id: number | string) {
  await connectDb();
  const query = idQuery(id);
  if (!query) return null;
  const row = await Product.findOne(query).populate("categoryId").lean();
  if (!row) return null;
  const product = plain(row) as any;
  product.category = plain(row.categoryId);
  product.images = product.images ?? [];
  return product as ProductWithImages;
}

/**
 * A collection can keep pointing at /api/media/<id> after that Media Library record was
 * deleted or never finished uploading; next/image would then render a broken image. This
 * resolves each hero URL against the library so the storefront falls back to its clean
 * text-only layout (heroImageUrl = null) instead. Absolute URLs on this site's own host are
 * also rewritten to the local /api/media path.
 */
async function withLiveHeroImages<T extends { heroImageUrl?: string | null }>(rows: T[]): Promise<T[]> {
  const ids = new Set<string>();
  const localized = rows.map((row) => {
    const raw = typeof row.heroImageUrl === "string" ? row.heroImageUrl.trim() : "";
    const url = raw ? localizeOwnHostUrl(raw) : "";
    const id = MEDIA_PATH.test(url) ? url.split("/").pop() ?? "" : "";
    if (id) ids.add(id);
    return { row, url, id };
  });

  let live = new Set<string>();
  if (ids.size) {
    try {
      const found = await Media.find({
        publicId: { $in: Array.from(ids) },
        $or: [
          { externalUrl: { $exists: true, $nin: [null, ""] } },
          { data: { $exists: true, $nin: [null, ""] } },
        ],
      })
        .select("publicId")
        .lean();
      live = new Set(found.map((item: any) => String(item.publicId)));
    } catch (error) {
      console.warn("[catalog] could not verify collection images", error);
      live = ids; // never hide images because of a transient lookup failure
    }
  }

  return localized.map(({ row, url, id }) => ({
    ...row,
    heroImageUrl: id && !live.has(id) ? null : url || null,
  }));
}

export async function getCategories({ activeOnly = true } = {}) {
  await connectDb();
  const rows = await Collection.find(activeOnly ? { isActive: true } : {})
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  return withLiveHeroImages(rows.map(plain));
}

export async function getCategoryBySlug(slug: string, { activeOnly = true } = {}) {
  await connectDb();
  const row = await Collection.findOne({
    slug,
    ...(activeOnly ? { isActive: true } : {}),
  }).lean();
  if (!row) return plain(row);
  const [category] = await withLiveHeroImages([plain(row)]);
  return category;
}

export async function getRelatedProducts(categoryId: number | string, excludeId: number | string, limit = 4) {
  await connectDb();
  const categoryQuery = idQuery(categoryId);
  const excludeQuery = idQuery(excludeId);
  if (!categoryQuery) return [];

  const category = await Collection.findOne({ ...categoryQuery, isActive: true }).select("_id").lean();
  const query: Record<string, any> = { isPublished: true };
  if (category) query.categoryId = category._id;
  if (excludeQuery) {
    const [field] = Object.keys(excludeQuery);
    query[field] = { $ne: Object.values(excludeQuery)[0] };
  }

  const rows = await Product.find(query).populate("categoryId").sort({ sortOrder: 1 }).limit(limit).lean();
  return rows.map((row: any) => {
    const product = plain(row);
    product.category = plain(row.categoryId);
    product.images = product.images ?? [];
    return product;
  });
}

export async function getCategoryProductCounts() {
  await connectDb();
  const rows = await Product.aggregate([
    { $match: { isPublished: true } },
    { $group: { _id: "$categoryId", count: { $sum: 1 } } },
  ]);
  const categoryIds = rows.map((row) => row._id).filter(Boolean);
  const categories = await Collection.find({ _id: { $in: categoryIds } })
    .select("_id numericId")
    .lean();
  const byId = new Map(categories.map((category: any) => [String(category._id), category]));
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const count = Number(row.count) || 0;
    const id = String(row._id);
    const category = byId.get(id);
    if (category) {
      if (category.numericId !== undefined) counts[String(category.numericId)] = count;
      counts[id] = count;
    } else {
      counts[id] = count;
    }
  }
  return counts;
}

export async function getPublishedProductCount() {
  await connectDb();
  return Product.countDocuments({ isPublished: true });
}

export async function getFilteredProductCount(
  filters: Omit<ProductFilters, "limit" | "perPage" | "page" | "sort"> = {},
) {
  await connectDb();
  const query = await buildProductQuery(filters);
  return Product.countDocuments(query);
}

export async function getAdminStats() {
  await connectDb();
  const [products, published, featured, categories] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isPublished: true }),
    Product.countDocuments({ isFeatured: true }),
    Collection.countDocuments(),
  ]);
  return { products, published, drafts: products - published, featured, categories };
}

export function primaryImage(product: ProductWithImages) {
  return product.images[0] ?? null;
}
