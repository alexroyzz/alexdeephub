import type { Metadata } from "next";
import { connectDb } from "@/db";
import { Page, Product } from "@/models";
import { saveHomepageSettings } from "@/app/admin/actions";
import { ImagePickerField } from "@/components/admin/image-picker-field";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Homepage — Admin", robots: { index: false, follow: false } };

type SearchParams = Promise<{ saved?: string; error?: string }>;

function configOf(section: any, fallback: Record<string, unknown> = {}) {
  return { ...fallback, ...(section?.draftConfig ?? {}), ...(section?.publishedConfig ?? {}) };
}

/** Old rows may still store the built-in placeholder; the picker treats it as empty. */
function savedImage(value: unknown): string {
  const url = String(value ?? "").trim();
  return url.startsWith("/images/placeholder-") ? "" : url;
}

export default async function HomepageSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await connectDb();
  const [page, products] = await Promise.all([
    Page.findOne({ slug: "home" }).lean(),
    Product.find().sort({ sortOrder: 1, name: 1 }).select("_id name isFeatured isBestseller").lean(),
  ]);
  const sections = page?.sections ?? [];
  const hero = configOf(sections.find((section: any) => section.kind === "hero"));
  const promo = configOf(sections.find((section: any) => section.kind === "promotional"));
  const featured = configOf(sections.find((section: any) => section.kind === "featured_grid"));
  const story = configOf(sections.find((section: any) => section.kind === "brand_story"));
  const heroSection = sections.find((section: any) => section.kind === "hero");
  const promoSection = sections.find((section: any) => section.kind === "promotional");
  const featuredSection = sections.find((section: any) => section.kind === "featured_grid");
  const storySection = sections.find((section: any) => section.kind === "brand_story");
  const featuredIds = products.filter((product: any) => product.isFeatured).map((product: any) => String(product._id));
  const bestsellerIds = products.filter((product: any) => product.isBestseller).map((product: any) => String(product._id));

  return (
    <div>
      <p className="eyebrow">Admin / Homepage</p>
      <h1 className="display-3 mt-2">Homepage settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
        Edit the existing homepage content and section visibility. This settings page does not change the public layout.
      </p>
      {params.saved ? <p className="mt-6 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">Homepage settings saved.</p> : null}
      {params.error ? <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs text-clay">{decodeURIComponent(params.error)}</p> : null}

      <form action={saveHomepageSettings} className="mt-8 space-y-6">
        <section className="rounded-2xl border border-line bg-paper p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-medium">Hero banner</h2>
            <label className="flex items-center gap-2 text-xs text-smoke"><input type="checkbox" name="show_hero" defaultChecked={heroSection?.enabled !== false} /> Visible</label>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="field-label">Eyebrow<input name="hero_eyebrow" className="field mt-2" defaultValue={String(hero.eyebrow ?? "")} /></label>
            <label className="field-label">Heading<input name="hero_heading" className="field mt-2" defaultValue={String(hero.heading ?? "")} /></label>
            <label className="field-label md:col-span-2">Description<textarea name="hero_description" className="field mt-2 min-h-24" defaultValue={String(hero.description ?? "")} /></label>
            <div className="md:col-span-2">
              <ImagePickerField
                name="hero_imageUrl"
                label="Hero image"
                hint="Leave empty to use the homepage hero slot from Settings, or to show a text-only hero."
                defaultValue={savedImage(hero.imageUrl)}
                altName="hero_imageAlt"
                defaultAlt={String(hero.imageAlt ?? "")}
                usageSlot="hero"
                aspect="aspect-[4/3]"
              />
            </div>
            <label className="field-label">Button text<input name="hero_buttonLabel" className="field mt-2" defaultValue={String(hero.buttonLabel ?? "")} /></label>
            <label className="field-label">Button link<input name="hero_buttonHref" className="field mt-2" defaultValue={String(hero.buttonHref ?? "/products")} /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-medium">Promotional banner</h2>
            <label className="flex items-center gap-2 text-xs text-smoke"><input type="checkbox" name="show_promotional" defaultChecked={promoSection?.enabled !== false} /> Visible</label>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="field-label">Eyebrow<input name="promo_eyebrow" className="field mt-2" defaultValue={String(promo.eyebrow ?? "")} /></label>
            <label className="field-label">Heading<input name="promo_heading" className="field mt-2" defaultValue={String(promo.heading ?? "")} /></label>
            <label className="field-label md:col-span-2">Description<textarea name="promo_description" className="field mt-2 min-h-24" defaultValue={String(promo.description ?? "")} /></label>
            <div className="md:col-span-2">
              <ImagePickerField
                name="promo_imageUrl"
                label="Banner image"
                hint="The banner is hidden automatically when it has no image and no text."
                defaultValue={savedImage(promo.imageUrl)}
                altName="promo_imageAlt"
                defaultAlt={String(promo.imageAlt ?? "")}
                usageSlot="promotional"
                aspect="aspect-[2/1]"
              />
            </div>
            <label className="field-label">Button text<input name="promo_buttonLabel" className="field mt-2" defaultValue={String(promo.buttonLabel ?? "")} /></label>
            <label className="field-label">Button link<input name="promo_buttonHref" className="field mt-2" defaultValue={String(promo.buttonHref ?? "/products")} /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-medium">Featured and bestselling products</h2>
            <label className="flex items-center gap-2 text-xs text-smoke"><input type="checkbox" name="show_featured" defaultChecked={featuredSection?.enabled !== false} /> Section visible</label>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="field-label">Featured products<select name="featured_product_ids" multiple className="field mt-2 min-h-36" defaultValue={featuredIds}>{products.map((product: any) => <option key={String(product._id)} value={String(product._id)}>{product.name}</option>)}</select></label>
            <label className="field-label">Bestselling products<select name="bestseller_product_ids" multiple className="field mt-2 min-h-36" defaultValue={bestsellerIds}>{products.map((product: any) => <option key={String(product._id)} value={String(product._id)}>{product.name}</option>)}</select></label>
            <label className="field-label">Section heading<input name="featured_heading" className="field mt-2" defaultValue={String(featured.heading ?? "")} /></label>
            <label className="field-label">Section description<textarea name="featured_description" className="field mt-2 min-h-24" defaultValue={String(featured.description ?? "")} /></label>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-medium">Brand story</h2>
            <label className="flex items-center gap-2 text-xs text-smoke"><input type="checkbox" name="show_story" defaultChecked={storySection?.enabled !== false} /> Visible</label>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="field-label">Eyebrow<input name="story_eyebrow" className="field mt-2" defaultValue={String(story.eyebrow ?? "")} /></label>
            <label className="field-label">Heading<input name="story_heading" className="field mt-2" defaultValue={String(story.heading ?? "")} /></label>
            <label className="field-label md:col-span-2">Story text<textarea name="story_description" className="field mt-2 min-h-32" defaultValue={String(story.description ?? "")} /></label>
            <div className="md:col-span-2">
              <ImagePickerField
                name="story_imageUrl"
                label="Story image"
                hint="Leave empty to use the Our Story slot image, or to show a text-only story."
                defaultValue={savedImage(story.imageUrl)}
                altName="story_imageAlt"
                defaultAlt={String(story.imageAlt ?? "")}
                usageSlot="story_main"
                aspect="aspect-[4/5]"
              />
            </div>
            <label className="field-label">Button text<input name="story_buttonLabel" className="field mt-2" defaultValue={String(story.buttonLabel ?? "")} /></label>
            <label className="field-label">Button link<input name="story_buttonHref" className="field mt-2" defaultValue={String(story.buttonHref ?? "/about")} /></label>
          </div>
        </section>

        <div className="flex justify-end"><button type="submit" className="btn btn-primary btn-sm">Save homepage</button></div>
      </form>
    </div>
  );
}
