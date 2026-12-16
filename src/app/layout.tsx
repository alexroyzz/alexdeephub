import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import Script from "next/script";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { AnalyticsEvents } from "@/components/analytics-events";
import { siteConfig } from "@/lib/config";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { optionalImageUrl } from "@/lib/image";
import { getSavedSiteImage, getSiteSettings } from "@/lib/site-content";
import { getStorefrontChrome } from "@/lib/storefront-cms";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  // Env vars win; admin-saved codes are a convenient fallback.
  const [saved, savedOgImage] = await Promise.all([getSiteSettings(), getSavedSiteImage("og_default")]);
  const google = process.env.GOOGLE_SITE_VERIFICATION || saved.google_site_verification;
  const bing = process.env.BING_SITE_VERIFICATION || saved.bing_site_verification;
  const title = saved.seo_site_title || "Alexdeephub — iPhone 13, 14 & 15 Covers Made in Delhi";
  const description = saved.seo_site_description || siteConfig.description;
  const favicon = saved.favicon_url ? optionalImageUrl(saved.favicon_url, "hero") : null;
  const ogImage = savedOgImage ? absoluteImage(savedOgImage.url) : null;

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: title,
      template: "%s | Alexdeephub",
    },
    description,
    applicationName: siteConfig.name,
    ...(favicon ? { icons: { icon: favicon, shortcut: favicon } } : {}),
    keywords: [
      "iPhone mobile cover",
      "iPhone back cover",
      "iPhone cover India",
      "iPhone 13 cover",
      "iPhone 14 cover",
      "iPhone 15 cover",
      "iPhone covers made in Delhi",
    ],
    authors: [{ name: siteConfig.name, url: siteConfig.url }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    category: "shopping",
    alternates: { canonical: siteConfig.url },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: siteConfig.url,
      siteName: siteConfig.name,
      title,
      description,
      ...(ogImage
        ? { images: [{ url: ogImage, alt: savedOgImage?.alt || title }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    verification: {
      google: google || undefined,
      other: bing ? { "msvalidate.01": bing } : undefined,
    },
    formatDetection: { telephone: false },
  };
}

function absoluteImage(path: string) {
  return new URL(path, siteConfig.url).toString();
}

function headerLogo(value: string): string {
  return optionalImageUrl(value, "hero") ?? "";
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fdfcfa",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const settings = await getSiteSettings();
  const chrome = await getStorefrontChrome();

  return (
    <html lang="en-IN">
      <body className="min-h-dvh bg-paper text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
        >
          Skip to content
        </a>
        <SiteHeader
          announcement={chrome.announcementText}
          announcementLinkText={chrome.announcementLinkText}
          announcementHref={chrome.announcementHref}
          brandName={chrome.brandName}
          brandTagline={chrome.brandTagline}
          logoUrl={headerLogo(chrome.logoUrl)}
          items={chrome.items}
        />
        <main id="main">{children}</main>
        <SiteFooter
          brandName={chrome.brandName}
          description={chrome.footerDescription}
          contactEmail={chrome.contactEmail}
          instagramUrl={chrome.instagramUrl}
          pinterestUrl={chrome.pinterestUrl}
          meeshoStoreUrl={chrome.meeshoStoreUrl}
          copyrightText={chrome.copyrightText}
          groups={chrome.groups}
        />
        <JsonLd
          data={[
            organizationJsonLd({
              email: settings.contact_email,
              instagramUrl: settings.instagram_url,
              pinterestUrl: settings.pinterest_url,
            }),
            websiteJsonLd(),
          ]}
        />
        <Suspense fallback={null}>
          <AnalyticsEvents />
        </Suspense>
        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
