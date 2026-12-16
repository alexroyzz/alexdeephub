import Link from "next/link";
import { ArrowUpRight, Instagram, Mail, Pinterest, Shield } from "@/components/icons";
import { guideNavigation, legalNavigation, siteConfig } from "@/lib/config";
import { safeExternalUrl, safeHref } from "@/lib/url";

const shopLinks = [
  { label: "All iPhone covers", href: "/products" },
];

const companyLinks = [
  { label: "About Alexdeephub", href: "/about" },
  { label: "Contact us", href: "/contact" },
  ...legalNavigation,
];

export function SiteFooter({
  contactEmail,
  instagramUrl,
  pinterestUrl,
  brandName = "Alexdeephub",
  description,
  meeshoStoreUrl,
  copyrightText,
  groups = [],
}: {
  contactEmail: string;
  instagramUrl: string;
  pinterestUrl: string;
  brandName?: string;
  description?: string;
  meeshoStoreUrl?: string;
  copyrightText?: string;
  groups?: { title: string; links: { label: string; href: string }[] }[];
}) {
  const safeEmail = contactEmail.replace(/[\r\n<>"']/g, "");
  const mailto = `mailto:${encodeURIComponent(safeEmail)}`;

  return (
    <footer className="mt-24 border-t border-line bg-bone">
      <div className="container-page py-14 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="text-[15px] font-semibold tracking-[0.26em] uppercase">
              {brandName}
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-smoke">
              {description ?? "An online catalogue of iPhone accessories selected for fit, material and considered design."}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href={safeExternalUrl(instagramUrl, siteConfig.socials.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-smoke transition-colors hover:border-ink hover:text-ink"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={safeExternalUrl(pinterestUrl, siteConfig.socials.pinterest)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pinterest"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-smoke transition-colors hover:border-ink hover:text-ink"
              >
                <Pinterest className="h-4 w-4" />
              </a>
              <a
                href={mailto}
                data-analytics="contact"
                aria-label={`Email ${siteConfig.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-smoke transition-colors hover:border-ink hover:text-ink"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          {groups.length ? groups.map((group) => (
            <FooterColumn key={group.title} title={group.title} links={group.links} />
          )) : (
            <>
              <FooterColumn title="Shop" links={shopLinks} />
              <FooterColumn title="Guides" links={guideNavigation} />
              <FooterColumn title="Company" links={companyLinks} />
            </>
          )}

          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.22em] uppercase text-ink">
              Customer care
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-smoke">
              <li>
                <a className="transition-colors hover:text-ink" href={mailto}>
                  {contactEmail}
                </a>
              </li>
              <li>Online catalogue · orders on Meesho</li>
              <li>{siteConfig.city}</li>
            </ul>
            <a
              href={safeExternalUrl(meeshoStoreUrl, siteConfig.meeshoStoreUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink underline-offset-4 hover:underline"
            >
              Visit our Meesho store
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-smoke">
            <Shield className="h-4 w-4" />
            Orders, payments and delivery are handled securely by Meesho.
          </p>
          <p className="text-xs text-mist">
            © {new Date().getFullYear()} {copyrightText ?? `${brandName}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <div>
      <h2 className="text-[11px] font-semibold tracking-[0.22em] uppercase text-ink">{title}</h2>
      <ul className="mt-5 space-y-3 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={safeHref(link.href, "/products")} className="text-smoke transition-colors hover:text-ink">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
