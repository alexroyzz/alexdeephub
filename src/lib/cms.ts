import { cache } from "react";
import { connectDb } from "@/db";
import { Page, WebsiteSettings } from "@/models";
import { isSafeImageUrlInput } from "@/lib/image-url";

export type CmsSection = {
  id: string;
  kind: string;
  title: string;
  enabled: boolean;
  sortOrder: number;
  config: Record<string, unknown>;
};

export const getPublishedCmsPage = cache(async function getPublishedCmsPage(slug: string, preview = false) {
  try {
    await connectDb();
    let page = await Page.findOne({ slug }).lean();
    if (!page && slug === "home") {
      const created = await Page.create({
        slug: "home",
        title: "Homepage",
        status: "published",
        sections: [
          { kind: "hero", title: "Premium iPhone accessories", sortOrder: 0, enabled: true, status: "published", draftConfig: { eyebrow: "The Alexdeephub edit", heading: "iPhone covers, made with love. Chosen online.", description: "Explore premium iPhone accessories selected for considered design, quality materials and everyday protection.", buttonLabel: "Shop the collection", buttonHref: "/products", imageUrl: "", imageAlt: "" }, publishedConfig: { eyebrow: "The Alexdeephub edit", heading: "iPhone covers, made with love. Chosen online.", description: "Explore premium iPhone accessories selected for considered design, quality materials and everyday protection.", buttonLabel: "Shop the collection", buttonHref: "/products", imageUrl: "", imageAlt: "" } },
          { kind: "collection_cards", title: "Shop by iPhone model", sortOrder: 1, enabled: true, status: "published", draftConfig: { eyebrow: "Shop by model", heading: "Find your iPhone.", description: "Explore collections fitted for your exact iPhone model." }, publishedConfig: { eyebrow: "Shop by model", heading: "Find your iPhone.", description: "Explore collections fitted for your exact iPhone model." } },
          { kind: "featured_grid", title: "Bestsellers", sortOrder: 2, enabled: true, status: "published", draftConfig: { eyebrow: "Bestsellers", heading: "The most considered choices.", description: "Discover featured accessories from the current catalogue.", buttonLabel: "Shop all", buttonHref: "/products" }, publishedConfig: { eyebrow: "Bestsellers", heading: "The most considered choices.", description: "Discover featured accessories from the current catalogue.", buttonLabel: "Shop all", buttonHref: "/products" } },
          { kind: "brand_story", title: "Our brand story", sortOrder: 3, enabled: false, status: "published", draftConfig: { eyebrow: "Designed in India", heading: "A quieter kind of everyday luxury.", description: "Alexdeephub brings considered materials and precise fit to accessories made for daily use.", buttonLabel: "Our story", buttonHref: "/about", imageUrl: "", imageAlt: "" }, publishedConfig: { eyebrow: "Designed in India", heading: "A quieter kind of everyday luxury.", description: "Alexdeephub brings considered materials and precise fit to accessories made for daily use.", buttonLabel: "Our story", buttonHref: "/about", imageUrl: "", imageAlt: "" } },
          { kind: "newsletter", title: "Newsletter", sortOrder: 4, enabled: true, status: "published", draftConfig: { heading: "Stay in the edit.", description: "Receive considered new arrivals and collection updates." }, publishedConfig: { heading: "Stay in the edit.", description: "Receive considered new arrivals and collection updates." } },
        ],
      });
      page = await Page.findById(created._id).lean();
    }
    if (!page || (!preview && page.status !== "published")) return null;
    const siteImageRows = await WebsiteSettings.find({
      key: { $in: ["site_image:hero_cases", "site_image:home_banner", "site_image:story_main"] },
    }).lean();
    const siteImages = new Map(
      siteImageRows
        .map((row) => [row.key, row.value])
        .filter((entry): entry is [string, { url?: string; alt?: string }] =>
          !!entry[1] && typeof entry[1] === "object",
        ),
    );
    const sections = (page.sections ?? []).sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return {
      page,
      sections: sections
        .filter((section: any) => preview || (section.enabled && section.status === "published"))
        .map((section: any) => {
          const config = { ...((preview ? section.draftConfig : section.publishedConfig) as Record<string, unknown>) };
          const settingKey =
            section.kind === "hero" ? "site_image:hero_cases"
              : section.kind === "promotional" ? "site_image:home_banner"
                : section.kind === "brand_story" ? "site_image:story_main"
                  : null;
          const siteImage = settingKey ? siteImages.get(settingKey) : null;
          // A stored placeholder path is "no real image yet": it must never reach the live
          // homepage or shadow an image the admin assigned to the matching slot.
          const sectionImage = typeof config.imageUrl === "string" ? config.imageUrl.trim() : "";
          const hasSectionImage =
            sectionImage.length > 0 &&
            !sectionImage.startsWith("/images/placeholder-") &&
            isSafeImageUrlInput(sectionImage);
          if (hasSectionImage) {
            config.imageUrl = sectionImage;
          } else {
            config.imageUrl = "";
            const slotUrl = typeof siteImage?.url === "string" ? siteImage.url.trim() : "";
            if (
              slotUrl &&
              !slotUrl.startsWith("/images/placeholder-") &&
              isSafeImageUrlInput(slotUrl)
            ) {
              config.imageUrl = slotUrl;
              if (siteImage?.alt) config.imageAlt = siteImage.alt;
            }
          }
          return {
            id: section._id ? String(section._id) : "",
            kind: section.kind,
            title: section.title,
            enabled: section.enabled,
            sortOrder: section.sortOrder,
            config,
          };
        }) satisfies CmsSection[],
    };
  } catch (error) {
    console.warn(`[cms] could not load page "${slug}"`, error);
    return null;
  }
});
