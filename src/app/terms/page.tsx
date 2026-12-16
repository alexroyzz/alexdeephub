import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/config";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Terms & Conditions",
  description:
    "Terms of use for the Alexdeephub iPhone cover catalogue, including product information, pricing, Meesho redirects and intellectual property.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Terms & Conditions"
        description="The rules that apply when you browse the Alexdeephub catalogue."
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Terms & Conditions", href: "/terms" },
        ]}
      />
      <section className="container-page py-14 lg:py-20">
        <div className="prose-editorial max-w-3xl">
          <p>
            <strong>Last updated:</strong> 1 January 2026
          </p>
          <p>
            By accessing {siteConfig.url.replace("https://", "")} you agree to these terms. If you do
            not agree, please discontinue use of the website.
          </p>

          <h2>1. What this website is</h2>
          <p>
            Alexdeephub is a product catalogue that displays iPhone covers and accessories. We do not
            sell directly, process payments, or fulfil orders. Every Buy Now action links to a
            third-party Meesho listing where the transaction is completed.
          </p>

          <h2>2. Product information and pricing</h2>
          <p>
            We take care to describe materials, finishes and compatibility accurately. Images are
            styled product photography; slight colour variation between displays is normal. Prices
            shown in Indian Rupees are indicative and may differ from the live Meesho listing due to
            platform offers, coupons or updates. The price on Meesho at the time of checkout is the
            price that applies.
          </p>

          <h2>3. Availability</h2>
          <p>
            Availability labels such as &ldquo;in stock&rdquo; or &ldquo;coming soon&rdquo; reflect
            information available to us and can change without notice. If a listing is unavailable on
            Meesho, we are unable to reserve or backorder that product.
          </p>

          <h2>4. Orders, payments and returns</h2>
          <p>
            All orders are placed with Meesho and are subject to Meesho&apos;s terms, payment methods,
            delivery timelines and return policy as displayed at checkout. We are not a party to that
            contract. Disputes about an order, refund or return must be raised with Meesho support.
          </p>

          <h2>5. Acceptable use</h2>
          <ul>
            <li>Do not attempt to access admin areas without authorisation.</li>
            <li>Do not scrape, overload, or attack the website or its infrastructure.</li>
            <li>Do not submit false, abusive or unlawful content through our forms.</li>
            <li>Do not reproduce our photography or copy for commercial use.</li>
          </ul>

          <h2>6. Intellectual property</h2>
          <p>
            The Alexdeephub name, wordmark, photography, product descriptions and site design are our
            property or used under licence. Apple and iPhone are trademarks of Apple Inc. Alexdeephub
            is an independent catalogue and is not affiliated with or endorsed by Apple Inc. or
            Meesho.
          </p>

          <h2>7. Third-party links</h2>
          <p>
            Links to Meesho and social platforms are provided for convenience. We are not responsible
            for their content, availability, security or policies.
          </p>

          <h2>8. Disclaimers and liability</h2>
          <p>
            The catalogue is provided on an &ldquo;as is&rdquo; basis. To the extent permitted by law,
            we exclude liability for indirect or consequential loss arising from use of the website.
            Nothing in these terms limits your statutory consumer rights.
          </p>

          <h2>9. Governing law</h2>
          <p>
            These terms are governed by the laws of India, with courts in Delhi, India having
            jurisdiction.
          </p>

          <h2>10. Contact</h2>
          <p>
            Questions about these terms? Email{" "}
            <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
