import type { Metadata } from "next";
import Link from "next/link";
import { saveFooter, saveNavigation, saveSiteSetting } from "@/app/admin/actions";
import { SettingImageField } from "@/components/admin/setting-image-field";
import { SiteImageField } from "@/components/admin/site-image-field";
import { getStorefrontChrome } from "@/lib/storefront-cms";
import {
  getSavedSiteImages,
  getSiteSettings,
  SITE_IMAGE_SLOTS,
  type SiteImageSlot,
  type SiteSettingKey,
} from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings — Admin",
  robots: { index: false, follow: false, nocache: true },
};

type SearchParams = Promise<{ saved?: string; error?: string }>;

const settingFields: { key: SiteSettingKey; label: string; hint: string; type?: string }[] = [
  { key: "brand_name", label: "Brand name", hint: "Website-wide brand name used in the header and footer." },
  { key: "brand_tagline", label: "Brand tagline", hint: "Short tagline beneath or beside the brand logo." },
  { key: "announcement_link_text", label: "Announcement link text", hint: "Call-to-action text shown in the announcement bar." },
  { key: "announcement_href", label: "Announcement link", hint: "Internal or external announcement destination.", type: "url" },
  { key: "meesho_store_url", label: "Meesho store URL", hint: "Official Meesho store destination.", type: "url" },
  { key: "footer_description", label: "Footer description", hint: "Brand description shown in the public footer." },
  { key: "copyright_text", label: "Copyright text", hint: "Footer copyright notice." },
  {
    key: "contact_email",
    label: "Contact email",
    hint: "Shown on the contact page and in clickable mailto links.",
    type: "email",
  },
  {
    key: "instagram_url",
    label: "Instagram URL",
    hint: "Leave the placeholder until the official account is created.",
    type: "url",
  },
  {
    key: "pinterest_url",
    label: "Pinterest URL",
    hint: "Leave the placeholder until the official account is created.",
    type: "url",
  },
  {
    key: "announcement_text",
    label: "Announcement bar",
    hint: "Short, factual text only. Avoid unverified offers or discounts.",
  },
];

const imageSlots: SiteImageSlot[] = [
  "hero_cases",
  "home_banner",
  "products_hero",
  "about_hero",
  "material_aramid",
  "story_main",
  "og_default",
];

export default async function AdminSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [settings, images, chrome] = await Promise.all([
    getSiteSettings(),
    getSavedSiteImages(),
    getStorefrontChrome(),
  ]);
  const navRows = Array.from({ length: 8 }, (_, index) => chrome.items[index] ?? { label: "", href: "" });
  const footerGroups = Array.from({ length: 3 }, (_, index) => chrome.groups[index] ?? { title: "", links: [] });
  const savedMessage =
    params.saved === "navigation"
      ? "Navigation saved."
      : params.saved === "footer"
        ? "Footer saved."
        : "Changes saved.";

  return (
    <div>
      <p className="eyebrow">Admin / Configuration</p>
      <h1 className="display-3 mt-2">Site settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-smoke">
        Contact details, social placeholders and storefront image slots are stored here so they can
        be changed without editing source code. Secrets and analytics IDs remain environment
        variables.
      </p>

      {params.saved ? (
        <p className="mt-6 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">
          {savedMessage}
        </p>
      ) : null}
      {params.error ? (
        <p className="mt-6 rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-xs text-clay">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <section className="mt-10">
        <h2 className="text-base font-medium">Contact &amp; navigation</h2>
        <div className="mt-5 space-y-4">
          {settingFields.map((field) => (
            <form
              key={field.key}
              action={saveSiteSetting}
              className="grid gap-3 rounded-2xl border border-line bg-paper p-5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
            >
              <input type="hidden" name="key" value={field.key} />
              <div>
                <label htmlFor={`setting-${field.key}`} className="field-label">
                  {field.label}
                </label>
                <p className="mt-1 text-[11px] leading-snug text-mist">{field.hint}</p>
              </div>
              <input
                id={`setting-${field.key}`}
                name="value"
                type={field.type ?? "text"}
                defaultValue={settings[field.key]}
                className="field text-sm"
                maxLength={500}
              />
              <button type="submit" className="btn btn-primary btn-sm h-10">
                Save
              </button>
            </form>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-base font-medium">Brand logo &amp; favicon</h2>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-smoke">
          Upload or reuse an image from the media library. Leave empty to use the text brand and the
          browser default icon.
        </p>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <SettingImageField
            settingKey="logo_url"
            label="Website logo"
            hint="Shown in the public header. A wide, transparent image works best."
            value={settings.logo_url}
            usageSlot="logo_url"
            aspect="aspect-[3/1]"
          />
          <SettingImageField
            settingKey="favicon_url"
            label="Favicon"
            hint="Square image used by browser tabs and bookmarks."
            value={settings.favicon_url}
            usageSlot="favicon_url"
            aspect="aspect-square"
          />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-base font-medium">Header navigation</h2>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-smoke">
          These links are saved as CMS content and drive the public header. Use internal paths such as
          <code className="mx-1 rounded bg-bone px-1">/products</code>
          for menu items. At least one link is required.
        </p>
        <form
          action={saveNavigation}
          className="mt-5 space-y-5 rounded-2xl border border-line bg-paper p-5"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="nav-announcement-text" className="field-label">
                Announcement text
              </label>
              <input
                id="nav-announcement-text"
                name="announcement_text"
                defaultValue={chrome.announcementText}
                className="field mt-2 text-sm"
                maxLength={200}
              />
            </div>
            <div>
              <label htmlFor="nav-announcement-link-text" className="field-label">
                Announcement link text
              </label>
              <input
                id="nav-announcement-link-text"
                name="announcement_link_text"
                defaultValue={chrome.announcementLinkText}
                className="field mt-2 text-sm"
                maxLength={80}
              />
            </div>
            <div>
              <label htmlFor="nav-announcement-href" className="field-label">
                Announcement link
              </label>
              <input
                id="nav-announcement-href"
                name="announcement_href"
                defaultValue={chrome.announcementHref}
                className="field mt-2 text-sm"
                maxLength={500}
              />
            </div>
          </div>
          <div className="space-y-3">
            <p className="field-label">Menu links (up to 8)</p>
            {navRows.map((row, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
                <input
                  name="nav_label"
                  aria-label={`Menu label ${index + 1}`}
                  placeholder="Label"
                  defaultValue={row.label}
                  className="field text-sm"
                  maxLength={60}
                />
                <input
                  name="nav_href"
                  aria-label={`Menu link ${index + 1}`}
                  placeholder="/products"
                  defaultValue={row.href}
                  className="field text-sm"
                  maxLength={500}
                />
              </div>
            ))}
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            Save navigation
          </button>
        </form>
      </section>

      <section className="mt-12">
        <h2 className="text-base font-medium">Footer</h2>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-smoke">
          Add up to three groups. Enter one link per line as <code className="rounded bg-bone px-1">Label|/path</code>.
          At least one group with a link is required.
        </p>
        <form
          action={saveFooter}
          className="mt-5 space-y-5 rounded-2xl border border-line bg-paper p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="footer-description" className="field-label">
                Footer description
              </label>
              <input
                id="footer-description"
                name="footer_description"
                defaultValue={chrome.footerDescription}
                className="field mt-2 text-sm"
                maxLength={500}
              />
            </div>
            <div>
              <label htmlFor="footer-copyright" className="field-label">
                Copyright text
              </label>
              <input
                id="footer-copyright"
                name="copyright_text"
                defaultValue={chrome.copyrightText}
                className="field mt-2 text-sm"
                maxLength={200}
              />
            </div>
          </div>
          {footerGroups.map((group, index) => (
            <div key={index} className="grid gap-3 sm:grid-cols-[0.6fr_1.4fr]">
              <div>
                <label htmlFor={`footer-group-title-${index}`} className="field-label">
                  Group {index + 1} title
                </label>
                <input
                  id={`footer-group-title-${index}`}
                  name={`footer_group_title_${index}`}
                  defaultValue={group.title}
                  className="field mt-2 text-sm"
                  maxLength={60}
                />
              </div>
              <div>
                <label htmlFor={`footer-links-${index}`} className="field-label">
                  Group {index + 1} links
                </label>
                <textarea
                  id={`footer-links-${index}`}
                  name={`footer_links_${index}`}
                  defaultValue={group.links.map((link) => `${link.label}|${link.href}`).join("\n")}
                  className="field mt-2 text-sm"
                  rows={4}
                />
              </div>
            </div>
          ))}
          <button type="submit" className="btn btn-primary btn-sm">
            Save footer
          </button>
        </form>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-medium">Storefront image slots</h2>
            <p className="mt-2 text-xs text-smoke">
              Upload files in the{" "}
              <Link href="/studio-x7k9/media" className="font-medium text-ink underline underline-offset-4">
                media library
              </Link>
              , then paste or select a URL below.
              <Link href="/studio-x7k9/story" className="ml-2 font-medium text-ink underline underline-offset-4">
                Manage Our Story
              </Link>
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-5">
          {imageSlots.map((slot) => (
            <SiteImageField
              key={slot}
              slot={slot}
              label={SITE_IMAGE_SLOTS[slot].label}
              current={images[slot]}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
