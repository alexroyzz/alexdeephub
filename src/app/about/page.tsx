import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { TrustStrip } from "@/components/trust-strip";
import { ArrowRight, ArrowUpRight, Leaf, MeeshoMark, Ruler, Shield } from "@/components/icons";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { getSavedSiteImage } from "@/lib/site-content";
import { getStorefrontChrome } from "@/lib/storefront-cms";
import { safeMeeshoUrl } from "@/lib/url";

export const metadata: Metadata = buildMetadata({
  title: "Our Story — Alexdeephub iPhone Covers Made in Delhi",
  description:
    "Alexdeephub is an online iPhone accessories brand with our own manufacturing unit in Delhi, India.",
  path: "/about",
});

const principles = [
  {
    icon: Leaf,
    title: "Materials that matter",
    body: "We focus on the feel and finish of every cover — from soft-touch silicone to textured leather and crystal clear shells.",
  },
  {
    icon: Ruler,
    title: "Fit checked, not assumed",
    body: "Every listing states the exact iPhone model it was made for. Cutouts, buttons and camera clearance are described before a cover is published.",
  },
  {
    icon: Shield,
    title: "Clear, protected commerce",
    body: "We do not process payments. Buy Now opens the matching Meesho listing, so your order, tracking and returns stay inside a familiar platform.",
  },
];

export default async function AboutPage() {
  const [storyImage, heroImage, chrome] = await Promise.all([
    getSavedSiteImage("story_main"),
    getSavedSiteImage("about_hero"),
    getStorefrontChrome(),
  ]);
  const meeshoStoreUrl = safeMeeshoUrl(chrome.meeshoStoreUrl);

  return (
    <>
      <PageHeader
        eyebrow="Our story"
        title="iPhone covers, made with love."
        description="Alexdeephub is an online iPhone mobile cover brand. We make our covers in our own manufacturing unit in Delhi, India, and list them here for customers shopping on Meesho."
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Our story", href: "/about" },
        ]}
        image={heroImage}
      />

      <section className="container-page py-14 lg:py-20">
        <div className={storyImage ? "grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-20" : "max-w-3xl"}>
          <div>
            <p className="eyebrow">Why we exist</p>
            <h2 className="display-2 mt-3">A shorter catalogue, made with care.</h2>
            <div className="prose-editorial mt-5">
              <p>
                iPhone covers are easy to find and hard to choose. Too many listings look the same,
                and the details that matter — exact model, material, finish and camera clearance —
                are often buried. Alexdeephub was built to make that choice simpler.
              </p>
              <p>
                We manufacture iPhone mobile covers in our own unit in Delhi, India. Our focus is
                straightforward: useful design, consistent quality and a finish that feels right in
                everyday use, with clear product information for every listing.
              </p>
              <p>
                We sell online only. Customers explore the collection here and complete each
                purchase through the matching Meesho listing. Payments, delivery and returns are
                handled by Meesho.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary">
                Browse the catalogue
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn btn-secondary">
                Talk to us
              </Link>
            </div>
          </div>
          {storyImage ? (
            <div className="hero-3d relative">
              <div className="hero-3d__surface relative aspect-[6/5] overflow-hidden rounded-[1.5rem] border border-line bg-sand shadow-soft">
                <Image
                  src={storyImage.url}
                  alt={storyImage.alt}
                  fill
                  sizes="(max-width: 1023px) 100vw, 52vw"
                  className="hero-3d__image object-cover"
                />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="border-y border-line bg-bone">
        <div className="container-page py-14 lg:py-20">
          <SectionHeading
            eyebrow="How we work"
            title="Three things we keep in view."
            description="They are simple, and they shape how the catalogue grows."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {principles.map((principle) => (
              <div key={principle.title} className="rounded-2xl border border-line bg-paper p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bone text-pine ring-1 ring-line">
                  <principle.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-medium">{principle.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-smoke">{principle.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow">The model</p>
            <h2 className="display-2 mt-3">Catalogue here. Purchase on Meesho.</h2>
            {meeshoStoreUrl ? (
              <a
                href={meeshoStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-3 rounded-full border border-line bg-paper px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-pine"
              >
                <MeeshoMark className="h-8 w-8 text-[#d32f3f]" />
                <span>Visit Alexdeephub on Meesho</span>
                <ArrowUpRight className="h-4 w-4 text-mist" />
              </a>
            ) : null}
          </div>
          <div className="prose-editorial">
            <p>
              Alexdeephub is an online catalogue, not a checkout. That lets us spend our time on
              product information, photography and fit guidance while Meesho handles payments,
              delivery and returns.
            </p>
            <h3>What that means for you</h3>
            <ul>
              <li>No payment details are entered on this website.</li>
              <li>Every Buy Now button opens the matching Meesho listing.</li>
              <li>Order updates, invoices and return requests live in your Meesho account.</li>
              <li>
                Our team can help with fit, materials and listing questions through the{" "}
                <Link href="/contact">contact form</Link>.
              </li>
            </ul>
            <p>
              For help choosing, start with a model collection or read one of our{" "}
              <Link href="/guides/iphone-cover-materials-guide">materials and protection guide</Link>.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page pb-16 lg:pb-24">
        <TrustStrip />
      </div>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", href: "/" },
          { name: "Our story", href: "/about" },
        ])}
      />
    </>
  );
}
