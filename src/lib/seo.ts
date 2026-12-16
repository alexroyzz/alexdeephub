import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { optionalImageUrl } from "@/lib/image";

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}

type MetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  keywords?: string[];
};

export function buildMetadata({
  title,
  description,
  path,
  image,
  noIndex = false,
  type = "website",
  keywords,
}: MetadataInput): Metadata {
  const url = absoluteUrl(path);
  // Never advertise a placeholder graphic as the social preview: omit the image instead.
  const ogImage = optionalImageUrl(image, "hero");

  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    metadataBase: new URL(siteConfig.url),
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type,
      ...(ogImage
        ? { images: [{ url: absoluteUrl(ogImage), alt: `${siteConfig.name} — ${title}` }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage ? { images: [absoluteUrl(ogImage)] } : {}),
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true } },
  };
}

function hasRealProfilePath(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.pathname.replace(/\/$/, "").length > 0;
  } catch {
    return false;
  }
}

export function organizationJsonLd(overrides: {
  email?: string;
  instagramUrl?: string;
  pinterestUrl?: string;
} = {}) {
  const email = overrides.email || siteConfig.email;
  const sameAs = [
    overrides.instagramUrl ?? siteConfig.socials.instagram,
    overrides.pinterestUrl ?? siteConfig.socials.pinterest,
  ].filter(hasRealProfilePath);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl("/icon.svg"),
    description: siteConfig.description,
    email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Delhi",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email,
      availableLanguage: ["en"],
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    url: siteConfig.url,
    name: siteConfig.name,
    description: siteConfig.description,
    publisher: { "@id": `${siteConfig.url}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.url}/products?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

export function articleJsonLd({
  headline,
  description,
  path,
  image,
  datePublished,
  dateModified,
}: {
  headline: string;
  description: string;
  path: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const resolvedImage = optionalImageUrl(image, "story");

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    url: absoluteUrl(path),
    mainEntityOfPage: absoluteUrl(path),
    ...(resolvedImage ? { image: [absoluteUrl(resolvedImage)] } : {}),
    publisher: { "@id": `${siteConfig.url}/#organization` },
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

/**
 * Product structured data is deliberately conservative. The catalogue is not a
 * live store: Meesho holds price, stock and order state, so those fields are not
 * asserted here.
 */
export function productJsonLd(product: any) {
  // Only real photos: a placeholder must not be presented to search engines as the product image.
  const images: string[] = (product.images ?? [])
    .map((image: any) => optionalImageUrl(image.url, "product"))
    .filter((url: string | null): url is string => Boolean(url));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seoDescription ?? product.shortDescription ?? product.description,
    sku: product.sku,
    ...(images.length ? { image: images.map((url: string) => absoluteUrl(url)) } : {}),
    brand: { "@type": "Brand", name: siteConfig.name },
    category: product.category?.name ?? undefined,
    material: product.material ?? undefined,
    color: product.colorway ?? undefined,
    url: absoluteUrl(`/products/${product.slug}`),
  };
}

export function collectionJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: { name: string; href: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(path),
    isPartOf: { "@id": `${siteConfig.url}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.href),
      })),
    },
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
