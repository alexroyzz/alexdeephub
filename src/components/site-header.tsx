"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Close, Menu, Search } from "@/components/icons";
import { siteConfig } from "@/lib/config";
import { safeHref, safeInternalHref } from "@/lib/url";

export function SiteHeader({
  announcement,
  announcementLinkText,
  announcementHref,
  brandName,
  brandTagline,
  logoUrl,
  items,
}: {
  announcement?: string;
  announcementLinkText?: string;
  announcementHref?: string;
  brandName?: string;
  brandTagline?: string;
  logoUrl?: string;
  items?: readonly { label: string; href: string }[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navigation = items ?? [];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <>
      <div className="bg-ink text-paper">
        <div className="container-page flex h-10 items-center justify-center gap-3 text-center text-[11px] tracking-[0.14em] uppercase sm:text-xs">
          <span className="hidden h-1 w-1 rounded-full bg-sand sm:inline-block" aria-hidden />
          <p className="text-paper/90">{announcement || siteConfig.announcement.text}</p>
          <Link
            href={safeHref(announcementHref || siteConfig.announcement.href, siteConfig.announcement.href)}
            className="hidden items-center gap-1 border-b border-paper/40 pb-0.5 text-[11px] font-medium transition-colors hover:border-paper sm:inline-flex"
          >
            {announcementLinkText || siteConfig.announcement.linkText}
          </Link>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/85 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
          <Link href="/" className="group flex flex-col leading-none" aria-label={`${siteConfig.name} home`}>
            {logoUrl ? (
              // CMS-managed brand logo
              <Image
                src={logoUrl}
                alt={brandName || siteConfig.name}
                width={120}
                height={32}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <span className="text-[15px] font-semibold tracking-[0.26em] uppercase text-ink sm:text-base">
                {brandName || siteConfig.name}
              </span>
            )}
            <span className="mt-1 hidden text-[9px] tracking-[0.3em] uppercase text-mist sm:block">
              {brandTagline || "iPhone covers, curated"}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
            {navigation.map((item, index) => (
              <Link
                key={`${item.href}-${index}`}
                href={safeInternalHref(item.href, "/products")}
                aria-current={isActive(safeInternalHref(item.href, "/products")) ? "page" : undefined}
                className={`relative py-2 text-[13px] font-medium tracking-[-0.01em] transition-colors ${
                  isActive(safeInternalHref(item.href, "/products")) ? "text-ink" : "text-smoke hover:text-ink"
                }`}
              >
                {item.label}
                <span
                  className={`absolute -bottom-0.5 left-0 h-px w-full origin-left bg-ink transition-transform duration-300 ${
                    isActive(safeInternalHref(item.href, "/products")) ? "scale-x-100" : "scale-x-0"
                  }`}
                  aria-hidden
                />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/products?focus=1"
              aria-label="Search covers"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-bone"
            >
              <Search className="h-[18px] w-[18px]" />
            </Link>
            <Link href="/products" className="btn btn-primary btn-sm hidden sm:inline-flex">
              Shop covers
            </Link>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-bone lg:hidden"
            >
              {open ? <Close className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-nav"
            className="animate-fade absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-paper lg:hidden"
          >
          <nav aria-label="Mobile" className="container-page flex flex-col py-6">
            {navigation.map((item, index) => (
              <Link
                key={`${item.href}-${index}`}
                href={safeInternalHref(item.href, "/products")}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-line py-4 text-lg font-medium tracking-[-0.02em] text-ink"
              >
                {item.label}
                <span className="text-mist" aria-hidden>
                  →
                </span>
              </Link>
            ))}
            <Link
              href="/products"
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-6 w-full"
            >
              Shop all covers
            </Link>
            <p className="mt-4 text-xs text-smoke">
              Browse here · purchase securely on Meesho
            </p>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
