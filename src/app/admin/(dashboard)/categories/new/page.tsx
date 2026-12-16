import Link from "next/link";
import { CategoryForm } from "@/components/admin/category-form";

export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/studio-x7k9/collections"
          className="text-[11px] tracking-[0.1em] uppercase text-smoke hover:text-ink"
        >
          ← Collections
        </Link>
        <h1 className="display-3 mt-3">New collection</h1>
        <p className="mt-2 max-w-xl text-sm text-smoke">
          Collections power navigation, SEO landing pages and filtering. Add a model now, then
          attach covers to it.
        </p>
      </header>
      <CategoryForm />
    </div>
  );
}
