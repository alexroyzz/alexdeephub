import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { TrustStrip } from "@/components/trust-strip";
import { guideNavigation } from "@/lib/config";
import { getCategories } from "@/lib/catalog";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  buildMetadata,
  faqJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "How to Choose an iPhone Cover: Fit & Materials",
  description:
    "Choose an iPhone cover by checking exact model fit, materials, camera cutouts and finish. Compare listing details before choosing a case for everyday use.",
  path: "/guides/iphone-cover-materials-guide",
  type: "article",
  keywords: [
    "how to choose an iPhone cover",
    "iPhone cover fit guide",
    "iPhone cover materials",
    "silicone vs leather iPhone cover",
  ],
});

const path = "/guides/iphone-cover-materials-guide";

const breadcrumbs = [
  { name: "Home", href: "/" },
  { name: "Cover materials guide", href: path },
];

const otherGuides = guideNavigation.filter((item) => item.href !== path);

const categories = [
  {
    title: "Silicone",
    body: "Often chosen for a soft, slightly flexible feel and a matte surface. Texture and any inner lining differ between listings, so check the product page for the exact material/finish.",
  },
  {
    title: "Leather",
    body: "Usually selected for a firmer hand feel and a surface that changes character with use. Grain, stitching and backing are listing-specific details.",
  },
  {
    title: "Clear polycarbonate",
    body: "A rigid, transparent option when you want the phone’s own colour to stay visible. Clarity and surface treatment vary; check the product page for the exact material/finish.",
  },
  {
    title: "Aramid-style weaves",
    body: "A woven, technical-looking finish often mentioned by people who prefer a slim visual profile. Treat the phrase as a description, not a specification, and read the listing for what that product actually uses.",
  },
];

const faqs = [
  {
    question: "What are the main iPhone cover material categories?",
    answer:
      "Common categories include soft silicone, leather, clear polycarbonate shells and aramid-style woven finishes. Each feels different in the hand and can age differently with everyday use.",
  },
  {
    question: "How do I make sure an iPhone cover fits?",
    answer:
      "Check your exact model in Settings → General → About, then match it to the compatibility details on the product page and Meesho listing. Do not rely on appearance alone.",
  },
  {
    question: "Can I use the same cover for different iPhone models?",
    answer:
      "Do not assume covers are interchangeable. Compare the exact model and camera, button and port cutouts listed for that product before buying.",
  },
  {
    question: "Is silicone better than leather?",
    answer:
      "Neither is universally better. Silicone often feels soft and flexible, while leather tends to change character with use. Check the product page for the exact material/finish before deciding what suits you.",
  },
  {
    question: "What should I look for in a clear cover?",
    answer:
      "Clear shells vary in rigidity and surface feel. Study the listing photos and description, and check the product page for the exact material/finish rather than assuming all clear cases behave alike.",
  },
  {
    question: "What are aramid-style weaves?",
    answer:
      "They are woven, technical-looking finishes often chosen for a slim appearance. The phrase describes a look; confirm what a specific product uses by reading its own listing.",
  },
  {
    question: "Does a cover material tell me how protective it is?",
    answer:
      "Material alone is only part of the picture. Fit, edge coverage and cutouts matter too, so read the compatibility and construction notes on each product page.",
  },
  {
    question: "Who makes Alexdeephub covers?",
    answer:
      "Alexdeephub makes its covers in its own unit in Delhi, India and sells online only. Purchases are completed through the matching Meesho listing.",
  },
];

export default async function IphoneCoverMaterialsGuidePage() {
  const modelCollections = await getCategories();

  return (
    <>
      <PageHeader
        eyebrow="Buying guides"
        title="How to choose an iPhone cover: fit, materials and details."
        description="Start with the exact iPhone model, then compare material, finish and cutouts using the details shown on each product listing."
        breadcrumbs={breadcrumbs}
      />

      <section className="container-page py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="eyebrow">How to read this</p>
            <h2 className="display-2 mt-3">A material is a starting point, not the whole story.</h2>
            <p className="lede mt-4">
              Grip, weight and the way a cover settles on your phone all come from the combination
              of material, finish and fit.
            </p>
          </div>
          <div className="prose-editorial">
            <p>
              Cover descriptions use a small vocabulary: silicone, leather, clear shells and woven
              finishes. Those words tell you something about feel, but not everything about how a
              specific cover is built.
            </p>
            <h3>Read past the headline</h3>
            <ul>
              <li>Confirm that the listing names your exact iPhone model.</li>
              <li>Look for the material and finish as separate pieces of information.</li>
              <li>Check how the camera, buttons and port openings are described.</li>
              <li>
                Check the product page for the exact material/finish before comparing one listing
                with another.
              </li>
            </ul>
            <p>
              Start with the complete catalogue, then use the material notes on each product to make
              the final comparison.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-bone">
        <div className="container-page py-14 lg:py-20">
          <SectionHeading
            eyebrow="Common categories"
            title="Four finishes you will see described."
            description="General background only — the details on the product page always come first."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {categories.map((category) => (
              <div key={category.title} className="rounded-2xl border border-line bg-paper p-6">
                <h3 className="text-base font-medium">{category.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-smoke">{category.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow">From description to decision</p>
            <h2 className="display-2 mt-3">How we keep listing details useful.</h2>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary">
                Browse all covers
              </Link>
              <Link href="/about" className="btn btn-secondary">
                Our story
              </Link>
            </div>
          </div>
          <div className="prose-editorial">
            <p>
              Alexdeephub makes covers in its own unit in Delhi, India and sells online only. We
              describe each product on its own page so you can weigh material, finish and fit
              together. Check the product page for the exact material/finish on anything you are
              considering.
            </p>
            <p>
              Browsing stays on this site; selecting Buy Now opens the matching Meesho listing where
              the purchase is completed. If a description leaves something unclear, ask through the{" "}
              <Link href="/contact">contact form</Link>. Questions about an existing order belong on
              the <Link href="/shipping-returns">shipping and returns page</Link>.
            </p>
            <h3>Model guides</h3>
            <ul>
              {otherGuides.map((guide) => (
                <li key={guide.href}>
                  <Link href={guide.href}>{guide.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-bone">
        <div className="container-page py-14 lg:py-20">
          <SectionHeading
            eyebrow="Shop by model"
            title="Start with your iPhone."
            description="Each collection lists compatibility before finish, so material comparisons stay relevant."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {modelCollections.map((collection) => (
              <Link
                  key={collection.slug}
                  href={`/collections/${collection.slug}`}
                className="rounded-2xl border border-line bg-paper p-6"
                >
                  <p className="text-sm font-medium">{collection.name}</p>
                <span className="mt-3 inline-block text-xs font-medium text-pine underline underline-offset-4">
                    Explore {collection.deviceModel} covers
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 lg:py-20" aria-labelledby="faq-heading">
        <div className="max-w-2xl">
          <p className="eyebrow">Common questions</p>
          <h2 id="faq-heading" className="display-2 mt-3">
            Materials, without the jargon.
          </h2>
        </div>
        <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {faqs.map((faq) => (
            <div key={faq.question} className="rounded-2xl border border-line bg-paper p-6">
              <dt className="text-sm font-medium">{faq.question}</dt>
              <dd className="mt-2 text-xs leading-relaxed text-smoke">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="container-page pb-16 lg:pb-24">
        <TrustStrip />
      </div>

      <JsonLd
        data={[
          articleJsonLd({
            headline: "How to Choose an iPhone Cover: Fit & Materials",
            description:
              "Choose an iPhone cover by checking exact model fit, materials, camera cutouts and finish. Compare listing details before choosing a case for everyday use.",
            path,
          }),
          breadcrumbJsonLd([
            { name: "Home", href: "/" },
            { name: "Cover materials guide", href: path },
          ]),
          faqJsonLd(faqs),
        ]}
      />
    </>
  );
}
