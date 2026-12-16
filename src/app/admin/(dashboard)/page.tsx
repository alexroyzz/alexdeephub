import Link from "next/link";
import { Plus, ArrowRight } from "@/components/icons";
import { getAdminStats, getProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { optionalImageUrl } from "@/lib/image";
import { MediaThumb } from "@/components/admin/media-thumb";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, recent] = await Promise.all([
    getAdminStats(),
    getProducts({ includeUnpublished: true, limit: 5, sort: "newest" }),
  ]);

  const cards = [
    { label: "Total covers", value: stats.products, hint: `${stats.published} published` },
    { label: "Live on storefront", value: stats.published, hint: `${stats.products - stats.published} drafts` },
    { label: "Draft covers", value: stats.drafts, hint: "Not live on storefront" },
    { label: "Collections", value: stats.categories, hint: "Accessory collections" },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="display-3 mt-2">Catalogue studio</h1>
          <p className="mt-2 max-w-xl text-sm text-smoke">
            Manage covers, collections and Meesho destinations. Changes publish instantly; no
            deployment needed.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/studio-x7k9/products/new" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" />
            Add cover
          </Link>
          <Link href="/studio-x7k9/collections/new" className="btn btn-secondary btn-sm">
            New collection
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-paper p-5">
            <p className="text-[10px] tracking-[0.18em] uppercase text-mist">{card.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-[-0.03em]">{card.value}</p>
            <p className="mt-1 text-xs text-smoke">{card.hint}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-paper">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold">Recently added</h2>
            <Link
              href="/studio-x7k9/products"
              className="inline-flex items-center gap-1 text-xs text-smoke hover:text-ink"
            >
              All products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {recent.map((product) => (
              <li key={product.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-bone">
                  <MediaThumb
                    src={optionalImageUrl(product.images[0]?.url, "product")}
                    alt={product.images[0]?.alt || product.name}
                    fallbackLabel="No photo"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="text-[11px] text-mist">
                    {product.category.deviceModel} · {formatPrice(product.price)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    product.isPublished ? "bg-pine-soft text-pine" : "bg-bone text-smoke"
                  }`}
                >
                  {product.isPublished ? "Live" : "Draft"}
                </span>
                <Link
                  href={`/studio-x7k9/products/${product.id}/edit`}
                  className="text-xs font-medium text-smoke hover:text-ink"
                >
                  Edit
                </Link>
              </li>
            ))}
            {recent.length === 0 ? (
              <li className="px-5 py-8 text-sm text-smoke">
                No covers yet. Add your first product to populate the catalogue.
              </li>
            ) : null}
          </ul>
      </section>
    </div>
  );
}
