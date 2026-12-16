import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-card";
import { ProductFilters } from "@/components/product-filters";
import { TrustStrip } from "@/components/trust-strip";
import { getCategories, getFilteredProductCount, getProducts } from "@/lib/catalog";
import { breadcrumbJsonLd, buildMetadata, collectionJsonLd } from "@/lib/seo";
import { getSavedSiteImage } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "iPhone 13, 14 & 15 Covers",
  description:
    "Browse iPhone 13, 14 and 15 back covers made in Delhi by Alexdeephub. Compare styles and fit details, then shop through the matching Meesho listing.",
  path: "/products",
  keywords: [
    "iPhone mobile cover",
    "iPhone back cover",
    "iPhone 13 back cover",
    "iPhone 14 back cover",
    "iPhone 15 back cover",
    "iPhone covers India",
  ],
});

type SearchParams = Promise<{ q?: string; category?: string; sort?: string; focus?: string; page?: string }>;

const validSorts = ["featured", "newest", "price-asc", "price-desc"] as const;
type Sort = (typeof validSorts)[number];

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : undefined;
  const requestedCategory = typeof params.category === "string" ? params.category.slice(0, 140) : undefined;
  const sortInput = typeof params.sort === "string" ? params.sort : "featured";
  const sort: Sort = (validSorts as readonly string[]).includes(sortInput)
    ? (sortInput as Sort)
    : "featured";

  const [categories, categoryCount, heroImage] = await Promise.all([
    getCategories(),
    getFilteredProductCount(),
    getSavedSiteImage("products_hero"),
  ]);
  const activeCategory = categories.find((category) => category.slug === requestedCategory);
  const categorySlug = activeCategory?.slug;

  const requestedPage = Number.parseInt(typeof params.page === "string" ? params.page : "1", 10);
  const perPage = 12;
  const totalCount = await getFilteredProductCount({ search: q, categorySlug });
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
  const page = Math.min(Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1), totalPages);

  const products = await getProducts({ search: q, categorySlug, sort, page, perPage });

  const breadcrumbs = [
    { name: "Home", href: "/" },
    { name: "All covers", href: "/products" },
  ];

  return (
    <>
      <section
        className={`catalogue-hero relative isolate overflow-hidden ${
          heroImage ? "bg-ink" : "border-b border-line bg-bone"
        }`}
      >
        {heroImage ? (
          <>
            <Image
              src={heroImage.url}
              alt={heroImage.alt}
              fill
              sizes="100vw"
              className="catalogue-hero__image object-cover object-center"
              priority
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-r from-ink/80 via-ink/45 to-ink/20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-ink/35 via-transparent to-ink/10"
            />
          </>
        ) : null}
        <div className={`container-page relative z-10 py-12 lg:py-16 ${heroImage ? "text-paper" : ""}`}>
          <nav aria-label="Breadcrumb">
            <ol
              className={`flex flex-wrap items-center gap-2 text-[11px] tracking-[0.1em] uppercase ${
                heroImage ? "text-paper/70" : "text-mist"
              }`}
            >
              <li>
                <Link href="/" className={heroImage ? "transition-colors hover:text-paper" : "hover:text-ink"}>
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className={heroImage ? "text-paper" : "text-ink"}>All covers</li>
            </ol>
          </nav>
          <div className="mt-6 max-w-3xl">
            <p className={`eyebrow ${heroImage ? "text-paper/75" : ""}`}>The complete catalogue</p>
            <h1 className={`display-2 mt-3 ${heroImage ? "text-paper" : ""}`}>
              Every cover in the studio.
            </h1>
            <p className={`lede mt-4 ${heroImage ? "text-paper/85" : ""}`}>
              {activeCategory
                ? `${activeCategory.name} — ${activeCategory.tagline ?? "premium protection in a considered finish."}`
                : "Premium iPhone accessories, curated for material quality, precise fit and a finish that lasts beyond the season."}
            </p>
            <p className={`mt-6 text-xs ${heroImage ? "text-paper/80" : "text-smoke"}`}>
              {totalCount} {totalCount === 1 ? "cover" : "covers"} available
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-8 lg:py-10">
        <ProductFilters
          categories={categories}
          activeCategory={categorySlug}
          query={{ q, category: categorySlug, sort }}
          resultCount={totalCount}
          autoFocus={params.focus === "1"}
        />

        <div className="mt-10">
          {products.length ? (
            <ProductGrid products={products} priorityCount={4} />
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-line bg-bone px-6 py-20 text-center">
              <h2 className="display-3">No covers match that search.</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-smoke">
                Try a different finish, clear your filters, or browse {categoryCount} published covers.
              </p>
              <Link href="/products" className="btn btn-primary mt-6">
                Clear filters
              </Link>
            </div>
          )}
        </div>
      </section>

      {totalPages > 1 ? (
        <nav aria-label="Catalogue pagination" className="container-page pb-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
              <Link
                key={number}
                href={`/products?${new URLSearchParams({ ...(q ? { q } : {}), ...(categorySlug ? { category: categorySlug } : {}), ...(sort !== "featured" ? { sort } : {}), page: String(number) }).toString()}`}
                aria-current={number === page ? "page" : undefined}
                className={`flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-xs font-medium ${number === page ? "border-ink bg-ink text-paper" : "border-line text-smoke hover:border-ink"}`}
              >
                {number}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}

      <div className="container-page pb-16 lg:pb-24">
        <TrustStrip tone="bone" />
      </div>

      <JsonLd
        data={[
          breadcrumbJsonLd(breadcrumbs),
          collectionJsonLd({
            name: activeCategory?.name ?? "All iPhone covers",
            description:
              activeCategory?.description ??
              "Premium iPhone accessories from the Alexdeephub catalogue.",
            path: activeCategory ? `/products?category=${activeCategory.slug}` : "/products",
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
