import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/category-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { deleteCategory } from "@/app/admin/actions";
import { getCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function EditCategoryPage({ params }: { params: Params }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const [categories] = await Promise.all([getCategories({ activeOnly: false })]);
  const category = categories.find((item) => item.id === numericId);
  if (!category) notFound();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/studio-x7k9/collections"
            className="text-[11px] tracking-[0.1em] uppercase text-smoke hover:text-ink"
          >
            ← Collections
          </Link>
          <h1 className="display-3 mt-3">Edit collection</h1>
          <p className="mt-2 text-sm text-smoke">{category.name}</p>
        </div>
        <form action={deleteCategory}>
          <input type="hidden" name="id" value={category.id} />
          <ConfirmButton
            message={`Delete ${category.name}? Products must be moved first.`}
            className="btn btn-secondary btn-sm text-clay"
          >
            Delete collection
          </ConfirmButton>
        </form>
      </header>

      <CategoryForm category={category} />
    </div>
  );
}
