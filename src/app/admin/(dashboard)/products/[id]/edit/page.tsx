import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { deleteProduct } from "@/app/admin/actions";
import { connectDb } from "@/db";
import { Media } from "@/models";
import { getCategories, getProductById } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function EditProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) notFound();

  const [product, categories] = await Promise.all([
    getProductById(numericId),
    getCategories({ activeOnly: false }),
  ]);

  if (!product) notFound();

  // The form submits media *public ids* (UUIDs), while products store the Media ObjectId.
  // Resolve them here so editing a product never rewrites its identity or alt text.
  await connectDb();
  const mediaObjectIds = (product.images ?? [])
    .map((image: any) => image?.mediaId)
    .filter(Boolean);
  const mediaRows = mediaObjectIds.length
    ? await Media.find({ _id: { $in: mediaObjectIds } }).select("_id publicId").lean()
    : [];
  const publicIdByObjectId = new Map(mediaRows.map((row: any) => [String(row._id), row.publicId]));
  const productForForm = {
    ...product,
    images: (product.images ?? []).map((image: any) => ({
      ...image,
      mediaPublicId: image?.mediaId ? publicIdByObjectId.get(String(image.mediaId)) : undefined,
    })),
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/studio-x7k9/products"
            className="text-[11px] tracking-[0.1em] uppercase text-smoke hover:text-ink"
          >
            ← Products
          </Link>
          <h1 className="display-3 mt-3">Edit cover</h1>
          <p className="mt-2 text-sm text-smoke">
            {product.name} · {product.category.deviceModel}
          </p>
        </div>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={product.id} />
          <ConfirmButton
            message={`Delete “${product.name}”? This cannot be undone.`}
            className="btn btn-secondary btn-sm text-clay"
          >
            Delete cover
          </ConfirmButton>
        </form>
      </header>

      <ProductForm categories={categories} product={productForForm} />
    </div>
  );
}
