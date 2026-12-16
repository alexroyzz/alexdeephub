import type { Metadata } from "next";
import Link from "next/link";
import { connectDb } from "@/db";
import { Media } from "@/models";
import { MediaManager } from "@/components/admin/media-manager";
import { mediaRecordUrl } from "@/lib/media";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Media library — Admin",
  robots: { index: false, follow: false, nocache: true },
};

type SearchParams = Promise<{ saved?: string; error?: string }>;

export default async function AdminMediaPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await connectDb();
  const rows = await Media.find().sort({ createdAt: -1 }).limit(60).lean();

  const items = rows.map((row) => ({
    publicId: row.publicId,
    url: mediaRecordUrl(row),
    filename: row.filename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    storage: row.storage,
    alt: row.alt ?? "",
    width: row.width ?? null,
    height: row.height ?? null,
    usageSlot: row.usageSlot ?? "",
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin / Content</p>
          <h1 className="display-3 mt-2">Media library</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
            Upload images once, then reuse their URLs for products, Our Story, collection heroes
            and social sharing. Uploads are validated on the server and stored in Cloudinary when
            configured.
          </p>
        </div>
        <Link href="/studio-x7k9/settings" className="btn btn-secondary btn-sm">
          Manage story image
        </Link>
      </div>

      {params.saved ? (
        <p className="mt-6 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">
          {params.saved === "deleted" ? "Image deleted." : "Changes saved."}
        </p>
      ) : null}
      {params.error ? (
        <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs text-clay">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <div className="mt-10">
        <MediaManager items={items} />
      </div>
    </div>
  );
}
