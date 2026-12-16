import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-card";
import { ProductFilters } from "@/components/product-filters";
import { SectionHeading } from "@/components/section-heading";
import { TrustStrip } from "@/components/trust-strip";
import { ArrowRight } from "@/components/icons";
import {
  getCategories,
  getCategoryBySlug,
  getCategoryProductCounts,
  getFilteredProductCount,
  getProducts,
} from "@/lib/catalog";
import { optionalImageUrl } from "@/lib/image";
import { breadcrumbJsonLd, buildMetadata, collectionJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ q?: string; sort?: string; page?: string }>;

const validSorts = ["featured", "newest", "price-asc", "price-desc"] as const;
type Sort = (typeof validSorts)[number];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return buildMetadata({
      title: "Collection not found",
      description: "This Alexdeephub collection could not be found.",
      path: `/collections/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title:
      category.seoTitle ??
      `${category.name} — Premium ${category.deviceModel} Back Covers`,
    description:
      category.seoDescription ??
      category.description ??
      `Browse Alexdeephub covers fitted for the ${category.deviceModel}. Compare materials and finishes before buying on Meesho.`,
    path: `/collections/${category.slug}`,
    image: optionalImageUrl(category.heroImageUrl, "collection") ?? undefined,
    keywords: [
      `${category.deviceModel} back cover`,
      `premium ${category.deviceModel} cover`,
      `stylish ${category.deviceModel} covers`,
    ],
  });
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await getCategoryBySlug(slug);

  if (!category || !category.isActive) notFound();

  const q = typeof query.q === "string" ? query.q.trim().slice(0, 80) : undefined;
  const sortInput = typeof query.sort === "string" ? query.sort : "featured";
  const sort: Sort = (validSorts as readonly string[]).includes(sortInput)
    ? (sortInput as Sort)
    : "featured";
  const requestedPage = Number.parseInt(typeof query.page === "string" ? query.page : "1", 10);
  const perPage = 12;

  const totalCount = await getFilteredProductCount({ categorySlug: category.slug, search: q });
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
  const page = Math.min(Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1), totalPages);

  const [products, categories, counts] = await Promise.all([
    getProducts({ categorySlug: category.slug, search: q, sort, page, perPage }),
    getCategories(),
    getCategoryProductCounts(),
  ]);

  const others = categories.filter((item) => String(item._id) !== String(category._id));
  const collectionCount = counts[String(category.id)] ?? counts[String(category._id)] ?? totalCount;
  const heroImage = optionalImageUrl(category.heroImageUrl, "collection");
  const breadcrumbs = [
    { name: "Home", href: "/" },
    { name: "All covers", href: "/products" },
    { name: category.name, href: `/collections/${category.slug}` },
  ];

  return (
    <>
      <section className="border-b border-line bg-bone">
        <div className="container-page py-8 lg:py-12">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-mist">
              <li>
                <Link href="/" className="hover:text-ink">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/products" className="hover:text-ink">
                  All covers
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="text-ink">{category.name}</li>
            </ol>
          </nav>

          <div
            className={`mt-8 grid items-center gap-10 lg:gap-16 ${
              heroImage ? "lg:grid-cols-[1.1fr_1fr]" : ""
            }`}
          >
            <div className={heroImage ? "" : "max-w-3xl"}>
              <p className="eyebrow">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-pine" aria-hidden />
                {collectionCount} {collectionCount === 1 ? "cover" : "covers"} in this collection
              </p>
              <h1 className="display-1 mt-5">{category.name}</h1>
              {category.tagline ? (
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-graphite">
                  {category.tagline}
                </p>
              ) : null}
              <p className="lede mt-4 max-w-xl">
                {category.description ??
                  `Precision-moulded covers designed for the ${category.deviceModel}. Each listing confirms the exact model before you buy on Meesho.`}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/products" className="btn btn-secondary">
                  Compare all models
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/shipping-returns" className="btn btn-secondary">
                  Delivery & returns
                </Link>
              </div>
            </div>

            {heroImage ? (
              <div className="hero-3d relative">
                <div className="hero-3d__surface relative aspect-16/11 overflow-hidden rounded-[1.75rem] border border-line bg-sand shadow-soft lg:aspect-4/3">
                  <Image
                    src={heroImage}
                    alt={`${category.name} covers by Alexdeephub`}
                    fill
                    priority
                    sizes="(max-width: 1023px) 100vw, 46vw"
                    className="hero-3d__image object-cover"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="container-page py-8 lg:py-10">
        <ProductFilters
          categories={categories}
          activeCategory={category.slug}
          query={{ q, sort }}
          resultCount={totalCount}
          basePath={`/collections/${category.slug}`}
        />

        <div className="mt-10">
          {products.length ? (
            <ProductGrid products={products} priorityCount={3} />
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-line bg-bone px-6 py-16 text-center">
              <h2 className="display-3">This collection is being restocked.</h2>
              <p className="mx-auto mt-3 max-w-md text-sm text-smoke">
                Ask our team about the current {category.deviceModel} range or browse the complete
                catalogue.
              </p>
              <Link href="/contact" className="btn btn-primary mt-6">
                Ask about this model
              </Link>
            </div>
          )}
        </div>

        {totalPages > 1 ? (
          <nav aria-label="Collection pagination" className="mt-10">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                <Link
                  key={number}
                  href={`/collections/${category.slug}?${new URLSearchParams({ ...(q ? { q } : {}), ...(sort !== "featured" ? { sort } : {}), page: String(number) }).toString()}`}
                  aria-current={number === page ? "page" : undefined}
                  className={`flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-xs font-medium ${number === page ? "border-ink bg-ink text-paper" : "border-line text-smoke hover:border-ink"}`}
                >
                  {number}
                </Link>
              ))}
            </div>
          </nav>
        ) : null}
      </section>

      <section className="container-page py-14 lg:py-20">
        <SectionHeading
          eyebrow="Other collections"
          title="Shopping for a different iPhone?"
          description="Switch models without losing the same standard of fit and finish."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {others.map((other) => (
            <Link
              key={String(other._id)}
              href={`/collections/${other.slug}`}
              className="group flex items-center justify-between rounded-2xl border border-line bg-paper p-6 transition-colors hover:border-ink"
            >
              <div>
                <p className="text-[10px] tracking-[0.18em] uppercase text-mist">
                  {counts[String(other.id)] ?? counts[String(other._id)] ?? 0} covers
                </p>
                <p className="mt-1.5 text-lg font-medium">{other.name}</p>
              </div>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      <div className="container-page pb-16 lg:pb-24">
        <TrustStrip tone="bone" />
      </div>

      <JsonLd
        data={[
          breadcrumbJsonLd(breadcrumbs),
          collectionJsonLd({
            name: category.name,
            description: category.description ?? category.tagline ?? category.name,
            path: `/collections/${category.slug}`,
            items: products.map((product) => ({
              name: product.name,
              href: `/products/${product.slug}`,
            })),
          }),
        ]}
      />
    </>
  );
}
