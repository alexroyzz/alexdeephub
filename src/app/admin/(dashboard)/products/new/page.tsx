import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { getCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await getCategories({ activeOnly: false });

  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/studio-x7k9/products"
          className="text-[11px] tracking-[0.1em] uppercase text-smoke hover:text-ink"
        >
          ← Products
        </Link>
        <h1 className="display-3 mt-3">Add a cover</h1>
        <p className="mt-2 max-w-xl text-sm text-smoke">
          Publish a new product to the storefront. The Meesho URL is required so every Buy Now
          button has a verified destination.
        </p>
      </header>

      {categories.length === 0 ? (
        <div className="rounded-2xl border border-line bg-paper p-6">
          <p className="text-sm font-medium">Create a collection first.</p>
          <p className="mt-1 text-xs text-smoke">
            Products can optionally belong to an accessory collection.
          </p>
          <Link href="/studio-x7k9/collections/new" className="btn btn-primary btn-sm mt-4">
            New collection
          </Link>
        </div>
      ) : (
        <ProductForm categories={categories} />
      )}
    </div>
  );
}
