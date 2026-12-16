import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { MaterialsEditorial } from "@/components/materials-editorial";
import { ProductGrid } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { getCategories, getProducts } from "@/lib/catalog";
import type { CmsSection } from "@/lib/cms";
import { optionalImageUrl } from "@/lib/image";
import { NewsletterForm } from "@/components/newsletter-form";
import { getSavedSiteImage } from "@/lib/site-content";
import { safeCssColor, safeHref } from "@/lib/url";

function text(config: Record<string, unknown>, key: string, fallback = "") {
  const value = config[key];
  return typeof value === "string" ? value : fallback;
}

export async function CmsHomepage({ sections }: { sections: CmsSection[] }) {
  const [categories, featured, latest, materialImage] = await Promise.all([
    getCategories(),
    getProducts({ featured: true, limit: 8 }),
    getProducts({ limit: 8, sort: "newest" }),
    getSavedSiteImage("material_aramid"),
  ]);
  const hasBrandStory = sections.some((section) => section.kind === "brand_story");
  const hasNewsletter = sections.some((section) => section.kind === "newsletter");

  return (
    <>
      {sections.map((section) => {
        const config = section.config;
        const background = text(config, "background");
        const safeBackground = safeCssColor(background);
        const style = safeBackground ? { background: safeBackground } : undefined;
        const heading = text(config, "heading", section.title);
        const description = text(config, "description");
        const rawImageUrl = text(config, "imageUrl").trim();
        const imageAlt = text(config, "imageAlt", heading);

        if (section.kind === "hero") {
          const imageUrl = optionalImageUrl(rawImageUrl, "hero");
          const hasImage = Boolean(imageUrl);
          return (
            <section key={section.id} style={style} className="hero-3d relative overflow-hidden bg-[#f4f1eb]">
              <div className={`container-page grid items-center gap-10 py-12 lg:min-h-[650px] lg:gap-16 lg:py-16 ${hasImage ? "lg:grid-cols-[0.82fr_1.18fr]" : ""}`}>
                <div>
                  <p className="eyebrow">{text(config, "eyebrow", "New in")}</p>
                  <h1 className="display-1 mt-6 max-w-xl leading-[0.88] font-medium tracking-[-0.06em]">{heading}</h1>
                  {description ? <p className="lede mt-6 max-w-lg">{description}</p> : null}
                  <div className="mt-9 flex flex-wrap gap-3">
                    {text(config, "buttonLabel") ? <Link href={safeHref(text(config, "buttonHref", "/products"), "/products")} className="btn btn-primary">{text(config, "buttonLabel")}<ArrowRight className="h-4 w-4" /></Link> : null}
                    {text(config, "secondaryLabel") ? <Link href={safeHref(text(config, "secondaryHref", "/products"), "/products")} className="btn btn-secondary">{text(config, "secondaryLabel")}</Link> : null}
                  </div>
                </div>
                {hasImage ? (
                  <div className="hero-3d__surface relative min-h-[420px] overflow-hidden rounded-[1.75rem] bg-sand shadow-soft lg:min-h-[590px]">
                    <Image src={imageUrl ?? ""} alt={imageAlt} fill sizes="(max-width: 1023px) 100vw, 48vw" className="hero-3d__image object-cover object-top" priority />
                  </div>
                ) : null}
              </div>
            </section>
          );
        }

        if (section.kind === "promotional" || section.kind === "editorial_image") {
          const imageUrl = optionalImageUrl(rawImageUrl, "hero");
          const hasImage = Boolean(imageUrl);
          const hasContent = Boolean(heading || description || text(config, "buttonLabel") || text(config, "eyebrow"));
          if (!hasImage && !hasContent) return null;
          if (!hasImage) {
            return (
              <section key={section.id} style={style} className="container-page py-10 lg:py-16">
                <div className="rounded-[1.75rem] border border-line bg-bone px-7 py-10 sm:px-12">
                  {text(config, "eyebrow") ? <p className="eyebrow">{text(config, "eyebrow")}</p> : null}
                  <h2 className="display-2 mt-3">{heading}</h2>
                  {description ? <p className="mt-4 max-w-2xl text-sm leading-relaxed text-smoke">{description}</p> : null}
                  {text(config, "buttonLabel") ? <Link href={safeHref(text(config, "buttonHref", "/products"), "/products")} className="btn btn-primary mt-6">{text(config, "buttonLabel")}</Link> : null}
                </div>
              </section>
            );
          }
          return (
            <section key={section.id} style={style} className="container-page py-10 lg:py-16">
              <div className="relative min-h-80 overflow-hidden rounded-[1.75rem] border border-line bg-sand">
                <Image src={imageUrl ?? ""} alt={imageAlt} fill sizes="100vw" className="object-cover" />
                <div className="absolute inset-0 bg-ink/35" />
                <div className="relative z-10 flex min-h-80 max-w-xl flex-col justify-end p-7 text-paper sm:p-12">
                  {text(config, "eyebrow") ? <p className="eyebrow text-paper/70">{text(config, "eyebrow")}</p> : null}
                  <h2 className="display-2 mt-3">{heading}</h2>
                  {description ? <p className="mt-4 text-sm leading-relaxed text-paper/80">{description}</p> : null}
                  {text(config, "buttonLabel") ? <Link href={safeHref(text(config, "buttonHref", "/products"), "/products")} className="btn btn-light mt-6 self-start">{text(config, "buttonLabel")}</Link> : null}
                </div>
              </div>
            </section>
          );
        }

        if (section.kind === "featured_grid" || section.kind === "product_carousel") {
          const products = section.kind === "featured_grid" ? (featured.length ? featured : latest).slice(0, 8) : latest;
          return (
            <section key={section.id} style={style} className="container-page py-16 lg:py-24">
              <SectionHeading eyebrow={text(config, "eyebrow")} title={heading} description={description} action={text(config, "buttonLabel") ? { label: text(config, "buttonLabel"), href: safeHref(text(config, "buttonHref", "/products"), "/products") } : undefined} />
              <div className="mt-10">{products.length ? <ProductGrid products={products} /> : <p className="rounded-2xl border border-dashed border-line py-12 text-center text-sm text-smoke">The catalogue is being restocked.</p>}</div>
            </section>
          );
        }

        if (section.kind === "collection_cards") {
          if (!categories.length) return null;
          return (
            <section key={section.id} style={style} className="container-page py-16 lg:py-24">
              <SectionHeading eyebrow={text(config, "eyebrow")} title={heading} description={description} />
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => {
                  const image = optionalImageUrl(category.heroImageUrl, "collection");
                  return (
                    <Link key={category.id} href={`/collections/${category.slug}`} className="collection-3d group relative aspect-[4/5] overflow-hidden rounded-[1.5rem] border border-line bg-bone">
                      {image ? (
                        <>
                          <Image src={image} alt={`${category.name} by Alexdeephub`} fill sizes="(max-width: 639px) 100vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                          <div className="absolute inset-0 bg-linear-to-t from-ink/60 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-6 text-paper"><h3 className="text-xl font-medium">{category.name}</h3></div>
                        </>
                      ) : (
                        <div className="flex h-full flex-col justify-between p-6">
                          <p className="text-[10px] tracking-[0.18em] uppercase text-mist">{category.deviceModel}</p>
                          <div>
                            <h3 className="text-xl font-medium text-ink">{category.name}</h3>
                            <p className="mt-1 text-xs text-smoke">Browse this collection</p>
                          </div>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        }

        if (section.kind === "image_text" || section.kind === "brand_story") {
          const imageUrl = optionalImageUrl(rawImageUrl, "story");
          const hasImage = Boolean(imageUrl);
          if (!hasImage && !heading && !description && !text(config, "buttonLabel")) {
            return section.kind === "brand_story" ? <MaterialsEditorial key={section.id} image={materialImage} /> : null;
          }
          return (
            <Fragment key={section.id}>
              {section.kind === "brand_story" ? <MaterialsEditorial image={materialImage} /> : null}
              <section style={style} className="border-y border-line bg-bone">
                <div className={`container-page grid items-center gap-12 py-16 lg:gap-20 lg:py-24 ${hasImage ? "lg:grid-cols-2" : ""}`}>
                  {imageUrl ? <div className="relative aspect-4/5 overflow-hidden rounded-[1.75rem] border border-line bg-sand"><Image src={imageUrl} alt={imageAlt} fill sizes="(max-width: 1023px) 100vw, 46vw" className="object-cover" /></div> : null}
                  <div><p className="eyebrow">{text(config, "eyebrow")}</p><h2 className="display-2 mt-4">{heading}</h2>{description ? <p className="lede mt-5">{description}</p> : null}{text(config, "buttonLabel") ? <Link href={safeHref(text(config, "buttonHref", "/about"), "/about")} className="btn btn-secondary mt-8">{text(config, "buttonLabel")}</Link> : null}</div>
                </div>
              </section>
            </Fragment>
          );
        }

        if (section.kind === "benefits") {
          const items = Array.isArray(config.items) ? config.items.filter((item): item is Record<string, unknown> => !!item && typeof item === "object") : [];
          if (!items.length && !heading && !description) return null;
          return <section key={section.id} style={style} className="container-page py-16"><SectionHeading eyebrow={text(config, "eyebrow")} title={heading} description={description} />{items.length ? <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((item, index) => <div key={index} className="rounded-2xl border border-line bg-paper p-5"><h3 className="font-medium">{text(item, "title")}</h3><p className="mt-2 text-sm leading-relaxed text-smoke">{text(item, "description")}</p></div>)}</div> : null}</section>;
        }

        if (section.kind === "faq") {
          const items = Array.isArray(config.items) ? config.items.filter((item): item is Record<string, unknown> => !!item && typeof item === "object") : [];
          if (!items.length && !heading && !description) return null;
          return (
            <section key={section.id} style={style} className="container-page py-16 lg:py-24">
              {heading ? <h2 className="display-2">{heading}</h2> : null}
              {description ? <p className="lede mt-4">{description}</p> : null}
              {items.length ? <dl className="mt-8 divide-y divide-line border-y border-line">{items.map((item, index) => <div key={index} className="py-6"><dt className="font-medium">{text(item, "question")}</dt><dd className="mt-2 text-sm leading-relaxed text-smoke">{text(item, "answer")}</dd></div>)}</dl> : null}
            </section>
          );
        }

        if (section.kind === "newsletter") {
          return (
            <Fragment key={section.id}>
              {!hasBrandStory ? <MaterialsEditorial image={materialImage} /> : null}
              <section style={style} className="container-page py-16"><div className="rounded-[1.75rem] bg-ink px-7 py-12 text-paper sm:px-12"><h2 className="display-2">{heading}</h2>{description ? <p className="mt-4 max-w-xl text-sm text-paper/70">{description}</p> : null}<NewsletterForm id={section.id} /></div></section>
            </Fragment>
          );
        }

        if (!heading && !description) return null;
        return <section key={section.id} style={style} className="container-page py-16">{heading ? <h2 className="display-2">{heading}</h2> : null}{description ? <div className="lede mt-5 max-w-3xl whitespace-pre-wrap">{description}</div> : null}</section>;
      })}
      {!hasBrandStory && !hasNewsletter ? <MaterialsEditorial image={materialImage} /> : null}
    </>
  );
}
