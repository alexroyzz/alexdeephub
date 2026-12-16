import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

const staticRoutes: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/products", priority: 0.95, changeFrequency: "daily" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/guides/iphone-cover-materials-guide", priority: 0.6, changeFrequency: "monthly" },
  { path: "/shipping-returns", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${siteConfig.url}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  try {
    const [categories, products] = await Promise.all([getCategories(), getProducts()]);

    for (const category of categories) {
      entries.push({
        url: `${siteConfig.url}/collections/${category.slug}`,
        lastModified: category.updatedAt ?? now,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }

    for (const product of products) {
      entries.push({
        url: `${siteConfig.url}/products/${product.slug}`,
        lastModified: product.updatedAt ?? now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (error) {
    // Never fail the sitemap request because of a transient DB issue.
    console.warn("[sitemap] database unavailable; serving static routes only", error);
  }

  return entries;
}
