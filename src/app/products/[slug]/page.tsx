import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/buy-button";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ChevronDown, Ruler, Shield, Truck } from "@/components/icons";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { availabilityLabels } from "@/lib/config";
import { discountPercent, formatPrice } from "@/lib/format";
import { optionalImageUrl } from "@/lib/image";
import { breadcrumbJsonLd, buildMetadata, productJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return buildMetadata({
      title: "Product not found",
      description: "This Alexdeephub cover could not be found.",
      path: `/products/${slug}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: product.seoTitle ?? `${product.name} — ${product.category.deviceModel} Cover`,
    description:
      product.seoDescription ??
      product.shortDescription ??
      product.description?.slice(0, 155) ??
      `Shop the ${product.name} for ${product.category.deviceModel} at Alexdeephub.`,
    path: `/products/${product.slug}`,
    image: optionalImageUrl(product.images[0]?.url, "product") ?? undefined,
    type: "article",
    keywords: [
      `${product.category.deviceModel} back cover`,
      product.name,
      product.material ?? "premium iPhone cover",
    ],
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const related = await getRelatedProducts(product.category.id, product.id, 4);
  const discount = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.availability === "out_of_stock";
  // Drop images that resolve to a neutral placeholder so the gallery never shows
  // placeholder graphics; if nothing real remains the gallery renders a text-only panel.
  const galleryImages = product.images.flatMap((image) => {
    const url = optionalImageUrl(image.url, "product");
    return url ? [{ url, alt: image.alt || product.name }] : [];
  });

  const breadcrumbs = [
    { name: "Home", href: "/" },
    { name: "All covers", href: "/products" },
    { name: product.category.name, href: `/collections/${product.category.slug}` },
    { name: product.name, href: `/products/${product.slug}` },
  ];

  const details = [
    { label: "Compatibility", value: product.compatibility ?? product.category.deviceModel },
    { label: "Material", value: product.material ?? "See listing" },
    { label: "Finish", value: product.finish ?? "See listing" },
    { label: "Colourway", value: product.colorway ?? "As shown" },
    { label: "SKU", value: product.sku },
  ];

  return (
    <>
      <div className="container-page pt-6 pb-16 lg:pt-8 lg:pb-24">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.1em] uppercase text-mist">
            <li>
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href={`/collections/${product.category.slug}`} className="hover:text-ink">
                {product.category.deviceModel}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="max-w-[220px] truncate text-ink">{product.name}</li>
          </ol>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductGallery
              images={galleryImages}
              productName={product.name}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/collections/${product.category.slug}`}
                className="text-[10px] font-medium tracking-[0.18em] uppercase text-smoke hover:text-ink"
              >
                {product.category.name}
              </Link>
              {product.badge ? (
                <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase text-paper">
                  {product.badge}
                </span>
              ) : null}
              <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] uppercase text-pine">
                <span className="h-1.5 w-1.5 rounded-full bg-pine" aria-hidden />
                {availabilityLabels[product.availability] ?? "Available"}
              </span>
            </div>

            <h1 className="display-2 mt-4">{product.name}</h1>
            {product.shortDescription ? (
              <p className="mt-4 text-base leading-relaxed text-smoke">{product.shortDescription}</p>
            ) : null}

            <div className="mt-7 flex flex-wrap items-end gap-3 border-y border-line py-5">
              <span className="text-2xl font-semibold tracking-[-0.02em]">
                {formatPrice(product.price)}
              </span>
              {product.compareAtPrice ? (
                <span className="text-sm text-mist line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              ) : null}
              {discount ? (
                <span className="rounded-full bg-pine-soft px-2.5 py-1 text-[11px] font-semibold text-pine">
                  Save {discount}%
                </span>
              ) : null}
              <span className="ml-auto text-xs text-mist">Confirm final price on Meesho</span>
            </div>

            {product.variants.length ? (
              <div className="mt-6">
                <p className="field-label">Colourways in this listing</p>
                <ul className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant: any) => (
                    <li
                      key={variant.name}
                      className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-graphite"
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/10"
                        style={{ backgroundColor: variant.hex }}
                        aria-hidden
                      />
                      {variant.name}
                      {!variant.inStock ? <span className="text-mist">· sold out</span> : null}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-mist">
                  Choose your exact colourway on the Meesho listing before checkout.
                </p>
              </div>
            ) : null}

            <div className="mt-7 space-y-3">
              <BuyButton
                href={product.meeshoUrl}
                productName={product.name}
                sku={product.sku}
                price={product.price}
                unavailable={soldOut}
                label={soldOut ? "Currently unavailable" : "Buy Now on Meesho"}
                className="btn btn-primary w-full text-[15px]"
              />
              <div className="flex flex-col gap-2 rounded-2xl border border-line bg-bone p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs text-smoke">
                  <Shield className="h-4 w-4 text-pine" />
                  Secure checkout, order tracking and returns handled by Meesho.
                </p>
                <a
                  href={product.meeshoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-xs font-medium text-ink underline underline-offset-4"
                >
                  View listing
                </a>
              </div>
            </div>

            <dl className="mt-8 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {details.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 border-b border-line py-2.5">
                  <dt className="text-xs tracking-[0.06em] uppercase text-mist">{detail.label}</dt>
                  <dd className="text-right text-xs font-medium text-ink">{detail.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 divide-y divide-line border-y border-line">
              {product.description ? (
                <details className="group" open>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">
                    Product description
                    <ChevronDown className="h-4 w-4 text-mist transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pb-5 text-sm leading-relaxed whitespace-pre-line text-smoke">
                    {product.description}
                  </div>
                </details>
              ) : null}

              {product.features.length ? (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">
                    Materials & protection
                    <ChevronDown className="h-4 w-4 text-mist transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="grid gap-2 pb-5">
                    {product.features.map((feature: any) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm text-smoke">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine" aria-hidden />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}

              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">
                  Fit & compatibility
                  <ChevronDown className="h-4 w-4 text-mist transition-transform group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-smoke">
                  Designed for {product.compatibility ?? product.category.deviceModel}. The cover is
                  precision-moulded around the camera module, buttons and charging port — please
                  confirm your exact model and size in iPhone Settings → General → About before
                  ordering. Check the Meesho listing for charging and accessory compatibility.
                </p>
              </details>

              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">
                  Delivery & returns
                  <ChevronDown className="h-4 w-4 text-mist transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-2 pb-5 text-sm leading-relaxed text-smoke">
                  <p className="flex items-start gap-2">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                    Delivery availability, estimates and charges are shown on the Meesho listing at
                    checkout.
                  </p>
                  <p className="flex items-start gap-2">
                    <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                    Returns and exchanges follow the policy shown on the Meesho listing at checkout.
                  </p>
                  <Link href="/shipping-returns" className="inline-block underline underline-offset-4">
                    Read our shipping & returns guide
                  </Link>
                </div>
              </details>
            </div>

            <p className="mt-6 text-xs leading-relaxed text-mist">
              Questions about this cover? Use our{" "}
              <Link href="/contact" className="text-ink underline underline-offset-2">
                contact form
              </Link>{" "}
              to ask about fit, material or the listing.
            </p>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="border-t border-line bg-bone">
          <div className="container-page py-14 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Complete the collection</p>
                <h2 className="display-2 mt-3">More for your {product.category.deviceModel}.</h2>
              </div>
              <Link
                href={`/collections/${product.category.slug}`}
                className="text-sm font-medium underline underline-offset-4"
              >
                View all {product.category.deviceModel} covers
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <JsonLd data={[productJsonLd(product), breadcrumbJsonLd(breadcrumbs)]} />
    </>
  );
}
