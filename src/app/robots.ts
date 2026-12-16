import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const isLocal = /localhost|127\.0\.0\.1/.test(siteConfig.url);
  if (isLocal) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
      sitemap: `${siteConfig.url}/sitemap.xml`,
      host: siteConfig.url,
    };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/studio-x7k9/",
          "/api/admin/",
          "/api/health",
        ],
      },
      // AI crawlers are welcome to read the dedicated llms.txt files.
      {
        userAgent: ["GPTBot", "CCBot", "anthropic-ai", "Claude-Web", "PerplexityBot"],
        allow: ["/", "/llms.txt", "/llms-full.txt"],
        disallow: ["/admin", "/studio-x7k9/", "/api/admin/"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
