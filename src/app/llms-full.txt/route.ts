import { getCategories, getProducts } from "@/lib/catalog";
import { siteConfig, guideNavigation } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { getSiteSetting } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function GET() {
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let products: Awaited<ReturnType<typeof getProducts>> = [];

  const email = await getSiteSetting("contact_email");

  try {
    [categories, products] = await Promise.all([getCategories(), getProducts()]);
  } catch (error) {
    // Keep the file available with brand-level information if the DB is down.
    console.warn("[llms-full.txt] database unavailable; serving static brand summary", error);
  }

  const lines: string[] = [
    `# ${siteConfig.name} — full catalogue summary`,
    "",
    `> ${siteConfig.description}`,
    "",
    "## Business model",
    "",
    "Alexdeephub manufactures iPhone mobile covers in its own unit in Delhi, India and sells them online only. Visitors browse product information on this website; purchases are completed on Meesho.",
    "",
    "## Scope",
    "",
    "",
  ];

  for (const category of categories) {
    const inCategory = products.filter(
      (product) => String(product.category?.id ?? "") === String(category.id),
    );
    lines.push(`## ${category.name}`, "");
    lines.push(`URL: ${siteConfig.url}/collections/${category.slug}`);
    lines.push(`Device: ${category.deviceModel}`);
    if (category.tagline) lines.push(`Tagline: ${category.tagline}`);
    if (category.description) lines.push("", category.description);
    lines.push("", `Published covers: ${inCategory.length}`, "");

    for (const product of inCategory) {
      lines.push(`### ${product.name}`);
      lines.push(`URL: ${siteConfig.url}/products/${product.slug}`);
      lines.push(`SKU: ${product.sku}`);
      lines.push(`Catalogue price: ${formatPrice(product.price)} (indicative; Meesho listing price applies)`);
      if (product.compatibility) lines.push(`Compatibility: ${product.compatibility}`);
      if (product.material) lines.push(`Material: ${product.material}`);
      if (product.finish) lines.push(`Finish: ${product.finish}`);
      if (product.shortDescription) lines.push(`Summary: ${product.shortDescription}`);
      if (product.features.length) lines.push(`Features: ${product.features.join("; ")}`);
      lines.push(`Purchase: ${product.meeshoUrl}`, "");
    }
  }

  lines.push("## Buying guides", "");
  for (const guide of guideNavigation) {
    lines.push(`- [${guide.label}](${siteConfig.url}${guide.href})`);
  }

  lines.push(
    "",
    "## Contact",
    "",
    `Email: ${email || siteConfig.email}`,
    `Location: ${siteConfig.city}`,
    `Canonical origin: ${siteConfig.url}`,
    "",
    "Prices, availability and delivery terms can change on Meesho. This file describes the catalogue, not a live order contract.",
  );

  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
