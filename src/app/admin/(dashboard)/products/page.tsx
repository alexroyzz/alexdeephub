import Link from "next/link";
import { Pencil, Plus, Search } from "@/components/icons";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MediaThumb } from "@/components/admin/media-thumb";
import { deleteProduct, toggleProductPublished } from "@/app/admin/actions";
import { getCategories, getProducts } from "@/lib/catalog";
import { availabilityLabels } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { optionalImageUrl } from "@/lib/image";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string;
  category?: string;
  status?: string;
  saved?: string;
  error?: string;
  deleted?: string;
  updated?: string;
}>;

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : undefined;
  const categoryId =
    typeof params.category === "string" && params.category ? Number(params.category) : undefined;
  const status = params.status === "published" || params.status === "draft" ? params.status : "all";

  const [categories, allProducts] = await Promise.all([
    getCategories({ activeOnly: false }),
    getProducts({
      includeUnpublished: true,
      search: q,
      categoryId: Number.isFinite(categoryId) ? categoryId : undefined,
      sort: "newest",
    }),
  ]);

  const products = allProducts.filter((product) => {
    if (status === "published") return product.isPublished;
    if (status === "draft") return !product.isPublished;
    return true;
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="display-3 mt-2">Products</h1>
          <p className="mt-2 text-sm text-smoke">
            {products.length} {products.length === 1 ? "cover" : "covers"} shown · edit price,
            availability, Meesho links and publishing.
          </p>
        </div>
        <Link href="/studio-x7k9/products/new" className="btn btn-primary btn-sm">
          <Plus className="h-4 w-4" />
          Add cover
        </Link>
      </header>

      {params.saved ? (
        <p className="rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine">
          Saved “{params.saved}”.
        </p>
      ) : null}
      {params.deleted ? (
        <p className="rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine">
          Cover deleted.
        </p>
      ) : null}
      {params.updated ? (
        <p className="rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine">
          Publishing status updated.
        </p>
      ) : null}
      {params.error ? (
        <p className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay">
          {params.error}
        </p>
      ) : null}

      <form
        action="/studio-x7k9/products"
        method="get"
        className="flex flex-col gap-2 rounded-2xl border border-line bg-paper p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mist" />
          <label htmlFor="admin-product-search" className="sr-only">
            Search products
          </label>
          <input
            id="admin-product-search"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="Search by name, SKU or description"
            className="field h-10 pl-9 text-sm"
          />
        </div>
        <label htmlFor="admin-category-filter" className="sr-only">
          Filter by collection
        </label>
        <select
          id="admin-category-filter"
          name="category"
          defaultValue={params.category ?? ""}
          className="field h-10 text-sm sm:w-48"
        >
          <option value="">All collections</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <label htmlFor="admin-status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="admin-status-filter"
          name="status"
          defaultValue={status}
          className="field h-10 text-sm sm:w-36"
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <button type="submit" className="btn btn-secondary btn-sm h-10">
          Filter
        </button>
        <Link href="/studio-x7k9/products" className="text-center text-xs text-smoke underline-offset-4 hover:underline">
          Reset
        </Link>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line bg-bone/60 text-[10px] tracking-[0.14em] uppercase text-mist">
              <tr>
                <th className="px-4 py-3 font-medium">Cover</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Availability</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product) => (
                <tr key={product.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bone">
                        <MediaThumb
                          src={optionalImageUrl(product.images[0]?.url, "product")}
                          alt={product.images[0]?.alt || product.name}
                          fallbackLabel="No photo"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/studio-x7k9/products/${product.id}/edit`}
                          className="block max-w-[260px] truncate font-medium hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="text-[11px] text-mist">
                          {product.category.deviceModel} · {product.sku}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{formatPrice(product.price)}</p>
                    {product.compareAtPrice ? (
                      <p className="text-[11px] text-mist line-through">
                        {formatPrice(product.compareAtPrice)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-smoke">
                    {availabilityLabels[product.availability] ?? product.availability}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          product.isPublished ? "bg-pine-soft text-pine" : "bg-bone text-smoke"
                        }`}
                      >
                        {product.isPublished ? "Live" : "Draft"}
                      </span>
                      {product.isFeatured ? (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-paper">
                          Featured
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/studio-x7k9/products/${product.id}/edit`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs hover:border-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <form action={toggleProductPublished}>
                        <input type="hidden" name="id" value={product.id} />
                        <button
                          type="submit"
                          className="h-8 rounded-full border border-line px-2.5 text-xs hover:border-ink"
                        >
                          {product.isPublished ? "Unpublish" : "Publish"}
                        </button>
                      </form>
                      <form action={deleteProduct}>
                        <input type="hidden" name="id" value={product.id} />
                        <ConfirmButton
                          message={`Delete “${product.name}”? This also removes its images.`}
                          className="h-8 rounded-full border border-line px-2.5 text-xs text-clay hover:border-clay"
                        >
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {products.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium">No covers match these filters.</p>
            <p className="mt-1 text-xs text-smoke">Reset the filters or add a new cover.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
