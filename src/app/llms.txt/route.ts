import { getCategories, getProducts } from "@/lib/catalog";
import { siteConfig, guideNavigation, legalNavigation, navigation } from "@/lib/config";
import { getSiteSetting } from "@/lib/site-content";

export const dynamic = "force-dynamic";

function toText(lines: string[]): string {
  return `${lines.join("\n")}\n`;
}

export async function GET() {
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let products: Awaited<ReturnType<typeof getProducts>> = [];

  const email = await getSiteSetting("contact_email");

  try {
    [categories, products] = await Promise.all([getCategories(), getProducts()]);
  } catch (error) {
    // Static brand information is still useful if the database is unavailable.
    console.warn("[llms.txt] database unavailable; serving static brand summary", error);
  }

  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    "## About",
    "",
    `- ${siteConfig.name} is an online iPhone mobile cover brand.`,
    `- We manufacture iPhone mobile covers in our own manufacturing unit in ${siteConfig.city}.`,
    "- We sell online only. Customers explore the catalogue on this website and complete purchases through Meesho.",
    `- Catalogue size: ${products.length} published cover${products.length === 1 ? "" : "s"}.`,
    "",
    "## Official navigation",
    "",
    ...navigation.map((item) => `- [${item.label}](${siteConfig.url}${item.href})`),
    "",
    "## Product categories",
    "",
    ...categories.map(
      (category) =>
        `- [${category.name}](${siteConfig.url}/collections/${category.slug}) — ${category.deviceModel} covers`,
    ),
    "",
    "## Buying guides",
    "",
    ...guideNavigation.map((item) => `- [${item.label}](${siteConfig.url}${item.href})`),
    "",
    "## Policies",
    "",
    ...legalNavigation.map((item) => `- [${item.label}](${siteConfig.url}${item.href})`),
    "",
    "## Machine-readable files",
    "",
    `- Sitemap: ${siteConfig.url}/sitemap.xml`,
    `- Robots: ${siteConfig.url}/robots.txt`,
    `- Full catalogue summary: ${siteConfig.url}/llms-full.txt`,
    "",
    "## Contact",
    "",
    `- Email: ${email || siteConfig.email}`,
    `- Location: ${siteConfig.city}`,
    "",
    `Last generated: ${new Date().toISOString().slice(0, 10)}`,
  ];

  return new Response(toText(lines), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
