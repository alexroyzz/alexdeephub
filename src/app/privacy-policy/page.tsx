import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/config";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description:
    "How Alexdeephub collects, uses and protects personal information when you browse the iPhone cover catalogue or contact our team.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        description="Plain-English notes on what we collect, why we collect it, and the control you have."
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Privacy Policy", href: "/privacy-policy" },
        ]}
      />
      <section className="container-page py-14 lg:py-20">
        <div className="prose-editorial max-w-3xl">
          <p>
            <strong>Last updated:</strong> 1 January 2026
          </p>
          <p>
            Alexdeephub is a product catalogue for iPhone covers. We do not operate a checkout, take
            payments, or hold payment credentials. This policy explains the limited information we
            do process.
          </p>

          <h2>Information we collect</h2>
          <ul>
            <li>
              <strong>Enquiry details.</strong> When you use our contact form we receive the name,
              email address, subject and message you provide.
            </li>
            <li>
              <strong>Technical logs.</strong> Our hosting provider processes standard request data
              such as IP address, browser type and pages requested for security and reliability.
            </li>
            <li>
              <strong>Analytics.</strong> If analytics is enabled, we use aggregated, IP-anonymised
              measurements of page performance and navigation. We do not build advertising profiles.
            </li>
          </ul>

          <h2>What we never collect</h2>
          <p>
            We never ask for card numbers, UPI credentials, OTPs or Meesho passwords. Any message
            claiming otherwise is not from us. Purchases are completed on Meesho, and Meesho&apos;s
            own privacy policy governs your order data.
          </p>

          <h2>How we use information</h2>
          <ul>
            <li>To answer your enquiry and provide fit or material guidance.</li>
            <li>To keep the website secure, prevent abuse and rate-limit form submissions.</li>
            <li>To understand which covers and collections are useful to visitors.</li>
            <li>To meet legal, tax and accounting obligations where applicable.</li>
          </ul>

          <h2>Cookies and third parties</h2>
          <p>
            The catalogue itself does not require cookies to browse. If analytics or a tag manager is
            configured for this deployment, those cookies are used only for aggregated traffic
            measurement. You can block cookies in your browser without losing access to any catalogue
            content. The admin area uses a strictly necessary, HTTP-only session cookie that is used
            only to keep authorised staff signed in.
          </p>
          <p>
            Following a Buy Now link takes you to Meesho. From that point, Meesho&apos;s terms and
            privacy policy apply. We do not receive your payment details.
          </p>

          <h2>Data retention</h2>
          <p>
            Contact enquiries are kept only as long as needed to answer your question and resolve
            follow-ups, and are then deleted. Security logs are retained only as long as needed for
            incident review.
          </p>

          <h2>Your rights</h2>
          <p>
            You can request access to, correction of, or deletion of the personal information you have
            sent us. Email{" "}
            <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a> and we will respond within
            a reasonable period. You may also withdraw consent for optional analytics by blocking the
            relevant cookies.
          </p>

          <h2>Security</h2>
          <p>
            We use HTTPS, secure HTTP headers, server-side validation and rate limiting. Admin access
            is protected by hashed passwords and server-verified sessions. No online system is
            perfectly secure, but we keep the surface deliberately small: no payment data, no
            customer accounts, no unnecessary fields.
          </p>

          <h2>Children</h2>
          <p>
            The catalogue is not directed at children under 13 and we do not knowingly collect their
            personal information.
          </p>

          <h2>Changes and contact</h2>
          <p>
            If this policy changes materially we will update the date above. Questions can be sent to{" "}
            <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
