import type { Metadata } from "next";
import Link from "next/link";
import { SiteImageField } from "@/components/admin/site-image-field";
import { getSavedSiteImage, SITE_IMAGE_SLOTS, type SiteImageSlot } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Story — Admin",
  robots: { index: false, follow: false, nocache: true },
};

type SearchParams = Promise<{ saved?: string; error?: string }>;

const slots: { slot: SiteImageSlot; label: string }[] = [
  { slot: "about_hero", label: SITE_IMAGE_SLOTS.about_hero.label },
  { slot: "story_main", label: SITE_IMAGE_SLOTS.story_main.label },
  { slot: "material_aramid", label: SITE_IMAGE_SLOTS.material_aramid.label },
];

export default async function AdminStoryPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const images = await Promise.all(slots.map(({ slot }) => getSavedSiteImage(slot)));

  return (
    <div>
      <p className="eyebrow">Admin / Our Story</p>
      <h1 className="display-3 mt-2">Our Story imagery</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
        Replace the images used on the public Our Story page. Upload replacements in the media library,
        then select or paste them here.
      </p>

      {params.saved ? (
        <p className="mt-6 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">
          {params.saved === "image-reset" ? "Image removed. That section now displays without a photo." : "Image published."}
        </p>
      ) : null}
      {params.error ? (
        <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs text-clay">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <div className="mt-10 space-y-5">
        {slots.map(({ slot, label }, index) => (
          <SiteImageField
            key={slot}
            slot={slot}
            label={label}
            current={images[index]}
          />
        ))}
      </div>

      <p className="mt-8 text-xs text-smoke">
        Need a new file?{" "}
        <Link href="/studio-x7k9/media" className="font-medium text-ink underline underline-offset-4">
          Open the media library
        </Link>
        .
      </p>
    </div>
  );
}
