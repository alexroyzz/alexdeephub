import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Check } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { MaterialsEditorial } from "@/components/materials-editorial";
import { ProductGrid } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { TrustStrip } from "@/components/trust-strip";
import {
  getCategories,
  getCategoryProductCounts,
  getProducts,
  getPublishedProductCount,
} from "@/lib/catalog";
import { optionalImageUrl } from "@/lib/image";
import { buildMetadata, faqJsonLd } from "@/lib/seo";
import { getSavedSiteImage } from "@/lib/site-content";
import { formatPrice } from "@/lib/format";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsHomepage } from "@/components/cms-homepage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "iPhone 13, 14 & 15 Covers Made in Delhi | Alexdeephub",
  description:
    "Explore model-specific iPhone 13, 14 and 15 covers made in Delhi. Compare styles and product details, then shop through Alexdeephub on Meesho.",
  path: "/",
  keywords: [
    "iPhone cover India",
    "iPhone back cover",
    "iPhone 13 cover",
    "iPhone 14 cover",
    "iPhone 15 cover",
    "iPhone covers made in Delhi",
  ],
});

const howItWorks = [
  {
    step: "01",
    title: "Browse the edit",
    body: "Compare materials, colours and compatibility across the complete accessories catalogue.",
  },
  {
    step: "02",
    title: "Choose your cover",
    body: "Open the product page for full details, finish photography and in-hand fit notes.",
  },
  {
    step: "03",
    title: "Buy securely on Meesho",
    body: "Buy Now opens the exact Meesho listing so you can pay, track and return with Meesho support.",
  },
];

const faqs = [
  {
    question: "Where do I complete my purchase?",
    answer:
      "Every Buy Now button opens the exact Meesho product listing. Alexdeephub is a catalogue — payments, order tracking and returns are handled by Meesho.",
  },
  {
    question: "Which iPhone models do you support?",
    answer:
      "Support varies by product. Check the compatibility line on each product page before choosing a listing.",
  },
  {
    question: "How do I know the cover will fit?",
    answer:
      "Each product page lists exact compatibility, material and finish. Check the model and size in iPhone Settings → General → About before choosing a listing.",
  },
];

export default async function HomePage() {
  const cmsPage = await getPublishedCmsPage("home");
  if (cmsPage?.sections.length) {
    return (
      <>
        <CmsHomepage sections={cmsPage.sections} />
        <JsonLd data={faqJsonLd(faqs)} />
      </>
    );
  }

  const [
    categories,
    featured,
    allProducts,
    counts,
    totalCount,
    heroImage,
    materialImage,
  ] = await Promise.all([
    getCategories(),
    getProducts({ featured: true, limit: 4 }),
    getProducts({ limit: 8, sort: "newest" }),
    getCategoryProductCounts(),
    getPublishedProductCount(),
    getSavedSiteImage("hero_cases"),
    getSavedSiteImage("material_aramid"),
  ]);

  const editProducts = featured.length ? featured : allProducts.slice(0, 4);
  const latest = allProducts.slice(0, 8);
  const pickImage = editProducts[0]
    ? optionalImageUrl(editProducts[0].images[0]?.url, "product")
    : null;
  return (
    <>
      {/* Hero */}
      <section className="hero-3d relative overflow-hidden bg-bone">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-32 h-[420px] w-[420px] rounded-full bg-sand/70 blur-3xl"
        />
        <div className={`container-page relative grid items-center gap-12 py-14 lg:gap-16 lg:py-20 ${heroImage ? "lg:grid-cols-[1.02fr_1fr]" : ""}`}>
          <div className="animate-rise">
            <p className="eyebrow">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-pine" aria-hidden />
              New season · Curated accessories
            </p>
            <h1 className="display-1 mt-6 text-ink">
              iPhone covers, made with love. Chosen online.
            </h1>
            <p className="lede mt-6 max-w-lg">
              A tightly edited catalogue of premium iPhone back covers — full-grain leather, aramid
              fibre and soft-touch silicone. Chosen for fit, finish and the way they age.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/products" className="btn btn-primary">
                Shop all covers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
              <div>
                <dt className="text-[10px] tracking-[0.16em] uppercase text-mist">Covers in catalogue</dt>
                <dd className="mt-1.5 text-lg font-semibold">{totalCount}</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.16em] uppercase text-mist">Model fit</dt>
                <dd className="mt-1.5 text-lg font-semibold">Exact model</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.16em] uppercase text-mist">Checkout</dt>
                <dd className="mt-1.5 flex items-center gap-1.5 text-lg font-semibold">
                  Meesho <ArrowUpRight className="h-4 w-4 text-mist" />
                </dd>
              </div>
            </dl>
          </div>

          {heroImage ? (
            <div className="animate-fade relative">
              <div className="hero-3d__surface relative aspect-4/5 overflow-hidden rounded-[1.75rem] border border-line bg-sand shadow-soft sm:aspect-16/12 lg:aspect-4/5">
                <Image
                  src={heroImage.url}
                  alt={heroImage.alt}
                  fill
                  priority
                  sizes="(max-width: 1023px) 100vw, 48vw"
                  className="hero-3d__image object-cover object-top"
                />
              </div>
              {editProducts[0] ? (
                <Link
                  href={`/products/${editProducts[0].slug}`}
                  className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-line bg-paper/95 p-3 pr-4 shadow-soft backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 sm:bottom-6 sm:left-6"
                >
                  <div className="relative h-14 w-14 overflow-hidden rounded-xl bg-bone">
                    {pickImage ? (
                      <Image
                        src={pickImage}
                        alt={editProducts[0].images[0]?.alt || editProducts[0].name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-mist">
                        {editProducts[0].name.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] tracking-[0.16em] uppercase text-mist">Editor&apos;s pick</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">{editProducts[0].name}</p>
                    <p className="text-xs text-smoke">
                      {formatPrice(editProducts[0].price)}
                      {editProducts[0].compareAtPrice ? (
                        <span className="ml-1.5 line-through">
                          {formatPrice(editProducts[0].compareAtPrice)}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </Link>
              ) : null}
              <div className="absolute top-4 right-4 rounded-full border border-line bg-paper/95 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-ink shadow-soft backdrop-blur">
                Purchase on Meesho
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Collections */}
      {categories.length ? (
        <section className="container-page py-16 lg:py-24" aria-label="iPhone cover collections">
          <SectionHeading
            eyebrow="Shop by model"
            title="Find your iPhone."
            description="Three launch collections, one consistent standard of finish. Every cover is fitted to the exact model and size."
            action={{ label: "View all covers", href: "/products" }}
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const collectionImage = optionalImageUrl(category.heroImageUrl, "collection");
              return (
                <Link
                  key={category.id}
                  href={`/collections/${category.slug}`}
                  className="collection-3d group relative overflow-hidden rounded-[1.5rem] border border-line bg-bone"
                >
                  {collectionImage ? (
                    <div className="relative aspect-4/3">
                      <Image
                        src={collectionImage}
                        alt={`${category.name} by Alexdeephub`}
                        fill
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden
                        className="absolute inset-0 bg-linear-to-t from-ink/55 via-ink/5 to-transparent"
                      />
                    </div>
                  ) : null}
                  <div
                    className={`flex items-end justify-between gap-4 p-5 sm:p-6 ${
                      collectionImage ? "absolute inset-x-0 bottom-0 text-paper" : "aspect-4/3 text-ink"
                    }`}
                  >
                    <div>
                      <p
                        className={`text-[10px] tracking-[0.18em] uppercase ${
                          collectionImage ? "text-paper/70" : "text-mist"
                        }`}
                      >
                        {counts[category.id] ?? 0} covers
                      </p>
                      <h3 className="mt-1.5 text-xl font-medium tracking-[-0.02em]">{category.name}</h3>
                    </div>
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border backdrop-blur transition-colors group-hover:bg-paper group-hover:text-ink ${
                        collectionImage ? "border-paper/40 bg-paper/10" : "border-line bg-paper text-ink"
                      }`}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Featured edit */}
      <section className="container-page pb-16 lg:pb-24" aria-label="Featured iPhone covers">
        <SectionHeading
          eyebrow="The signature edit"
          title="Four covers worth a second look."
          description="Selected finishes from the current catalogue, chosen for material, fit and a quietly premium look."
          action={{ label: "Shop the edit", href: "/products?sort=featured" }}
        />
        <div className="mt-10">
          {editProducts.length ? (
            <ProductGrid products={editProducts} priorityCount={2} />
          ) : (
            <EmptyCatalogue />
          )}
        </div>
      </section>

      <MaterialsEditorial image={materialImage} />

      {/* Latest catalogue */}
      <section className="container-page py-16 lg:py-24">
        <SectionHeading
          eyebrow="New in"
          title="Fresh from the studio."
          description="The newest additions to the catalogue. Check each listing on Meesho for current availability."
          action={{ label: "All products", href: "/products" }}
        />
        <div className="mt-10">
          {latest.length ? <ProductGrid products={latest} /> : <EmptyCatalogue />}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page pb-16 lg:pb-24" aria-labelledby="how-it-works-heading">
        <div className="rounded-[1.75rem] bg-ink px-7 py-12 text-paper sm:px-12 lg:px-16 lg:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow text-paper/60">Shopping with Alexdeephub</p>
            <h2 id="how-it-works-heading" className="display-2 mt-4 text-paper">
              Browse here. Check out on Meesho.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-paper/70 sm:text-base">
              We keep the catalogue experience calm and the commerce part familiar. No new account,
              no card details on our site — your order, payment and delivery are all handled inside
              Meesho.
            </p>
          </div>

          <ol className="mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {howItWorks.map((item) => (
              <li key={item.step} className="border-t border-paper/15 pt-5">
                <span className="text-[11px] tracking-[0.2em] text-paper/50">{item.step}</span>
                <h3 className="mt-3 text-base font-medium text-paper">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-paper/65">{item.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-wrap items-center gap-4">
            <Link href="/products" className="btn btn-light">
              Find your cover
            </Link>
            <p className="flex items-center gap-2 text-xs text-paper/60">
              <Check className="h-4 w-4" /> No account needed on Alexdeephub
            </p>
          </div>
        </div>
      </section>

      <div className="container-page">
        <TrustStrip />
      </div>

      {/* FAQ */}
      <section className="container-page py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="eyebrow">Good to know</p>
            <h2 className="display-2 mt-4">Questions, answered.</h2>
            <p className="lede mt-4">
              Still unsure about fit or finish? Send us a message and we will help you compare the
              listings.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="btn btn-secondary">
                Contact us
              </Link>
            </div>
          </div>
          <dl className="divide-y divide-line border-y border-line">
            {faqs.map((faq) => (
              <div key={faq.question} className="py-6">
                <dt className="text-base font-medium text-ink">{faq.question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-smoke">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <JsonLd data={faqJsonLd(faqs)} />
    </>
  );
}

function EmptyCatalogue() {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-line bg-bone px-6 py-16 text-center">
      <p className="text-sm font-medium text-ink">The catalogue is being restocked.</p>
      <p className="mt-2 text-sm text-smoke">
        New covers are added weekly. Please check back shortly or contact our team.
      </p>
    </div>
  );
}
