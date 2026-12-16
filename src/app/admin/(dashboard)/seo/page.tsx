import type { Metadata } from "next";
import { saveSiteSetting } from "@/app/admin/actions";
import { getSiteSettings, type SiteSettingKey } from "@/lib/site-content";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SEO — Admin",
  robots: { index: false, follow: false, nocache: true },
};

type SearchParams = Promise<{ saved?: string; error?: string }>;

const seoFields: { key: SiteSettingKey; label: string; hint: string }[] = [
  {
    key: "seo_site_title",
    label: "Default site title",
    hint: "Used on pages without their own title. Keep the brand name and primary topic.",
  },
  {
    key: "seo_site_description",
    label: "Default site description",
    hint: "Used on pages without their own description. One clear sentence works best.",
  },
  {
    key: "google_site_verification",
    label: "Google Search Console code",
    hint: "Paste only the verification code, not the full meta tag. GOOGLE_SITE_VERIFICATION in .env takes precedence.",
  },
  {
    key: "bing_site_verification",
    label: "Bing Webmaster Tools code",
    hint: "Paste only the msvalidate.01 code. BING_SITE_VERIFICATION in .env takes precedence.",
  },
];

export default async function AdminSeoPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const settings = await getSiteSettings();
  const parsedSiteUrl = new URL(siteConfig.url);
  const isLocalSiteUrl =
    ["localhost", "127.0.0.1", "[::1]"].includes(parsedSiteUrl.hostname) ||
    parsedSiteUrl.hostname.endsWith(".localhost");
  const hasPublicHttpsUrl = parsedSiteUrl.protocol === "https:" && !isLocalSiteUrl;
  const hasGoogleVerification = Boolean(
    process.env.GOOGLE_SITE_VERIFICATION || settings.google_site_verification,
  );

  const checks = [
    "Unique title and meta description on public pages",
    "Canonical URL and Open Graph / Twitter card metadata",
    "Organization, WebSite, Product, BreadcrumbList, Article and eligible FAQ JSON-LD",
    "Dynamic XML sitemap and robots.txt",
    "llms.txt and llms-full.txt for AI crawlers",
    "Admin and API routes excluded from indexing",
  ];

  return (
    <div>
      <p className="eyebrow">Admin / Discovery</p>
      <h1 className="display-3 mt-2">SEO &amp; crawl settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
        Verification codes can be saved here, or supplied as environment variables for deployments
        that prefer secret management. Nothing is sent to Google or Bing until you complete the
        verification in their own consoles.
      </p>

      {!hasPublicHttpsUrl || !hasGoogleVerification ? (
        <div role="status" className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs leading-relaxed text-clay">
          <p className="font-medium">External SEO setup still needs attention:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {!hasPublicHttpsUrl ? (
              <li>Set NEXT_PUBLIC_SITE_URL to the live HTTPS domain and configure its DNS and HTTP-to-HTTPS redirect at your host.</li>
            ) : null}
            {!hasGoogleVerification ? (
              <li>Add the Google Search Console verification code, verify the property, and submit /sitemap.xml.</li>
            ) : null}
          </ul>
        </div>
      ) : null}

      {params.saved ? (
        <p className="mt-6 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">
          Setting saved.
        </p>
      ) : null}
      {params.error ? (
        <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs text-clay">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <div className="mt-10 space-y-4">
        {seoFields.map((field) => (
          <form
            key={field.key}
            action={saveSiteSetting}
            className="grid gap-3 rounded-2xl border border-line bg-paper p-5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
          >
            <input type="hidden" name="key" value={field.key} />
            <div>
              <label htmlFor={`seo-${field.key}`} className="field-label">
                {field.label}
              </label>
              <p className="mt-1 text-[11px] leading-snug text-mist">{field.hint}</p>
            </div>
            <input
              id={`seo-${field.key}`}
              name="value"
              defaultValue={settings[field.key]}
              className="field font-mono text-xs"
              maxLength={200}
            />
            <button type="submit" className="btn btn-primary btn-sm h-10">
              Save
            </button>
          </form>
        ))}
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="text-base font-medium">Public discovery files</h2>
          <ul className="mt-4 space-y-2 text-sm text-smoke">
            {[
              ["/sitemap.xml", "XML sitemap"],
              ["/robots.txt", "Crawl policy"],
              ["/llms.txt", "AI crawler summary"],
              ["/llms-full.txt", "Full AI-readable catalogue"],
            ].map(([href, label]) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-ink underline underline-offset-4"
                >
                  {label}
                </a>{" "}
                <span className="font-mono text-[11px] text-mist">{href}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-paper p-6">
          <h2 className="text-base font-medium">Implementation checklist</h2>
          <ul className="mt-4 space-y-2 text-xs leading-relaxed text-smoke">
            {checks.map((check) => (
              <li key={check} className="flex gap-2">
                <span aria-hidden className="text-pine">
                  ✓
                </span>
                {check}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-8 font-mono text-[11px] text-mist">Canonical base: {siteConfig.url}</p>
    </div>
  );
}
