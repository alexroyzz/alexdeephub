import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { JsonLd } from "@/components/json-ld";
import { Truck, Ruler, Shield } from "@/components/icons";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Shipping & Returns — How Meesho Orders Work",
  description:
    "How delivery and returns work for Alexdeephub iPhone covers purchased through Meesho, and where to check the exact terms for your order.",
  path: "/shipping-returns",
});

const faqs = [
  {
    question: "How long does delivery take?",
    answer:
      "Meesho shows the delivery estimate for your pin code on the product listing before you pay. Check your order in Meesho → My Orders for the latest update.",
  },
  {
    question: "Is cash on delivery available?",
    answer:
      "Any payment options, including cash on delivery, are shown and confirmed by Meesho at checkout. The catalogue does not control or guarantee them.",
  },
  {
    question: "How do I return a cover?",
    answer:
      "Open the order in the Meesho app and choose Return or Exchange within the window shown on the listing. Eligibility, pickup and refunds are handled by Meesho.",
  },
];

export default function ShippingReturnsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Customer care"
        title="Shipping & Returns"
        description="Orders, delivery and returns are managed by Meesho. Here is where to find the exact terms for your purchase."
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Shipping & Returns", href: "/shipping-returns" },
        ]}
      />

      <section className="container-page py-14 lg:py-20">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Truck,
              title: "Delivery",
              body: "Meesho shows delivery availability and estimates for your pin code on the listing and in your order details.",
            },
            {
              icon: Shield,
              title: "Returns",
              body: "Eligible covers can be returned or exchanged through Meesho within the window shown on the listing.",
            },
            {
              icon: Ruler,
              title: "Model fit",
              body: "Check the exact model and size on the product page before ordering, and contact us if you need help comparing listings.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-bone p-6">
              <item.icon className="h-5 w-5 text-pine" />
              <h2 className="mt-4 text-base font-medium">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-smoke">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="prose-editorial mt-14 max-w-3xl">
          <h2>How ordering works</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Choose your cover and confirm the iPhone model on the product page.</li>
            <li>
              Select <strong>Buy Now on Meesho</strong>. The matching Meesho listing opens in a new
              tab.
            </li>
            <li>Choose your colourway and complete checkout on Meesho.</li>
            <li>Track dispatch and delivery from Meesho → My Orders.</li>
          </ol>

          <h2>Delivery estimates</h2>
          <p>
            Delivery availability, timelines and charges are calculated by Meesho and shown on the
            listing or at checkout. Alexdeephub does not promise a delivery date and does not collect
            shipping charges directly.
          </p>

          <h2>Return eligibility</h2>
          <ul>
            <li>The request is raised inside the return window displayed on the Meesho listing.</li>
            <li>The cover is unused and in its original packaging.</li>
            <li>Damaged-on-arrival covers should be reported with clear photographs.</li>
          </ul>
          <p>
            Because the sale is completed on Meesho, the return decision, pickup and refund timeline
            are managed by Meesho and the seller under the policy shown on that listing.
          </p>

          <h2>Wrong model ordered?</h2>
          <p>
            Please do not force a cover onto a different iPhone size. Contact Meesho support to raise
            a return or exchange where eligible, then choose the correct model from the{" "}
            <Link href="/products">catalogue</Link>.
          </p>

          <h2>Need help?</h2>
          <p>
            For catalogue or fit questions, email us through the{" "}
            <Link href="/contact">contact form</Link>. For order status, refunds and pickup
            scheduling, Meesho support is the fastest route because they hold the order record.
          </p>
        </div>
      </section>

      <section className="border-t border-line bg-bone">
        <div className="container-page py-14 lg:py-20">
          <h2 className="display-2">Questions we hear most.</h2>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {faqs.map((faq) => (
              <div key={faq.question} className="rounded-2xl border border-line bg-paper p-6">
                <dt className="text-sm font-medium">{faq.question}</dt>
                <dd className="mt-2 text-xs leading-relaxed text-smoke">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", href: "/" },
            { name: "Shipping & Returns", href: "/shipping-returns" },
          ]),
          faqJsonLd(faqs),
        ]}
      />
    </>
  );
}
