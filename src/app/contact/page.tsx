import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "./contact-form";
import { PageHeader } from "@/components/page-header";
import { JsonLd } from "@/components/json-ld";
import { Mail, Shield, Truck } from "@/components/icons";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";
import { getSiteSetting } from "@/lib/site-content";

export const metadata: Metadata = buildMetadata({
  title: "Contact Alexdeephub — iPhone Cover Help & Meesho Orders",
  description:
    "Contact the Alexdeephub team for fit advice, material questions or help finding the right Meesho listing for your iPhone cover.",
  path: "/contact",
});

const faqs = [
  {
    question: "How do I track a Meesho order for an Alexdeephub cover?",
    answer:
      "Open the Meesho app or website and go to My Orders. Meesho provides order tracking, delivery updates and return options for purchases completed on its platform.",
  },
  {
    question: "Can I exchange a cover for a different colour?",
    answer:
      "Exchanges follow the returns policy displayed on the Meesho listing. If the listing permits returns, raise the request from Meesho within the stated return window.",
  },
  {
    question: "Do you sell accessories other than iPhone covers?",
    answer:
      "Browse the complete Alexdeephub catalogue to see published iPhone accessories.",
  },
];

export default async function ContactPage() {
  const email = await getSiteSetting("contact_email");

  return (
    <>
      <PageHeader
        eyebrow="We are here to help"
        title="Let’s talk about your iPhone."
        description="Fit questions, finish advice and listing support — send us a message and we will help you compare the covers."
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Contact", href: "/contact" },
        ]}
      />

      <section className="container-page py-14 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_0.85fr] lg:gap-20">
          <div>
            <h2 className="display-3">Send us a message</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-smoke">
              Tell us your iPhone model and what you are looking for. For order-specific queries,
              include your Meesho order ID so we can help faster.
            </p>
            <div className="mt-8">
              <ContactForm />
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-bone p-6">
              <p className="eyebrow">Email</p>
              <a
                href={`mailto:${email}`}
                className="mt-2 flex items-center gap-2 text-base font-medium text-ink"
              >
                <Mail className="h-4 w-4 text-pine" />
                {email}
              </a>
              <p className="mt-2 text-xs text-smoke">For catalogue, fit and listing questions.</p>
            </div>

            <div className="rounded-2xl border border-line bg-paper p-6">
              <p className="eyebrow">Order support</p>
              <p className="mt-3 text-sm leading-relaxed text-smoke">
                Payments, delivery and returns are handled inside Meesho. Keep your Meesho order ID
                handy and we can help you navigate the listing policy.
              </p>
              <Link
                href="/shipping-returns"
                className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
              >
                Shipping & returns guide
              </Link>
            </div>

            <div className="rounded-2xl border border-line bg-bone p-6">
              <p className="eyebrow">Stay safe</p>
              <ul className="mt-3 space-y-3 text-sm text-smoke">
                <li className="flex items-start gap-2">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                  For order status and refunds, use Meesho support — they hold the order record.
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                  We never ask for card details, OTPs or passwords by email.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-line bg-paper p-6">
              <p className="eyebrow">Studio</p>
              <p className="mt-3 text-sm text-smoke">Delhi, India</p>
              <p className="mt-1 text-xs text-mist">
                Browse the catalogue here · complete orders on Meesho.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-t border-line bg-bone">
        <div className="container-page py-14 lg:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">Common questions</p>
            <h2 className="display-2 mt-3">Before you write to us.</h2>
          </div>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {faqs.map((faq) => (
              <div key={faq.question} className="rounded-2xl border border-line bg-paper p-6">
                <dt className="text-sm font-medium text-ink">{faq.question}</dt>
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
            { name: "Contact", href: "/contact" },
          ]),
          faqJsonLd(faqs),
        ]}
      />
    </>
  );
}
