import Link from "next/link";
import { Plus, Pencil } from "@/components/icons";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MediaThumb } from "@/components/admin/media-thumb";
import { deleteCategory } from "@/app/admin/actions";
import { getCategories, getCategoryProductCounts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ saved?: string; deleted?: string; error?: string }>;

export default async function AdminCategoriesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [categories, counts] = await Promise.all([
    getCategories({ activeOnly: false }),
    getCategoryProductCounts(),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Merchandising</p>
          <h1 className="display-3 mt-2">Collections</h1>
          <p className="mt-2 text-sm text-smoke">
                Add accessory collections without touching code.
          </p>
        </div>
        <Link href="/studio-x7k9/collections/new" className="btn btn-primary btn-sm">
          <Plus className="h-4 w-4" />
          New collection
        </Link>
      </header>

      {params.saved ? (
        <p className="rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine">
          Collection saved.
        </p>
      ) : null}
      {params.deleted ? (
        <p className="rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-sm text-pine">
          Collection deleted.
        </p>
      ) : null}
      {params.error ? (
        <p className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay">
          {params.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {categories
          .map((category) => (
          <article key={category.id} className="rounded-2xl border border-line bg-paper p-5">
            <div className="relative mb-4 aspect-video overflow-hidden rounded-xl border border-line bg-bone">
              <MediaThumb src={category.heroImageUrl} alt={`${category.name} hero`} fallbackLabel="No hero image yet" />
            </div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.16em] uppercase text-mist">
                  {category.deviceModel}
                </p>
                <h2 className="mt-1 text-base font-semibold">{category.name}</h2>
                <p className="mt-1 font-mono text-[11px] text-mist">/collections/{category.slug}</p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  category.isActive ? "bg-pine-soft text-pine" : "bg-bone text-smoke"
                }`}
              >
                {category.isActive ? "Active" : "Hidden"}
              </span>
            </div>

            {category.tagline ? (
              <p className="mt-3 line-clamp-2 text-xs text-smoke">{category.tagline}</p>
            ) : null}

            <p className="mt-3 text-xs text-smoke">
              {counts[category.id] ?? 0} published covers · order {category.sortOrder}
            </p>
            <p className={`mt-1 text-[11px] ${category.heroImageUrl ? "text-mist" : "text-clay"}`}>
              {category.heroImageUrl ? "Hero image assigned" : "No hero image — the storefront shows a text-only card. Edit to upload one."}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link
                href={`/studio-x7k9/collections/${category.id}/edit`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs hover:border-ink"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
              <Link
                href={`/collections/${category.slug}`}
                target="_blank"
                className="h-8 rounded-full border border-line px-3 text-xs leading-8 hover:border-ink"
              >
                View live
              </Link>
              <form action={deleteCategory}>
                <input type="hidden" name="id" value={category.id} />
                <ConfirmButton
                  message={`Delete the ${category.name} collection? Products must be moved first.`}
                  className="h-8 rounded-full border border-line px-3 text-xs text-clay hover:border-clay"
                >
                  Delete
                </ConfirmButton>
              </form>
            </div>
          </article>
        ))}
      </div>

      {categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-paper px-5 py-14 text-center">
          <p className="text-sm font-medium">No collections yet.</p>
          <p className="mt-1 text-xs text-smoke">Create one to start adding covers.</p>
        </div>
      ) : null}
    </div>
  );
}
