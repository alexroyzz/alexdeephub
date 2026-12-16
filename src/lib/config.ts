
const LOCAL_SITE_URL = "http://localhost:3000";

function getSiteUrl(): string {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Set NEXT_PUBLIC_SITE_URL to the public HTTPS origin before building for production.");
    }
    return LOCAL_SITE_URL;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_SITE_URL must be an absolute HTTPS origin.");
    }
    return LOCAL_SITE_URL;
  }

  const isOrigin =
    url.pathname === "/" &&
    !url.search &&
    !url.hash &&
    !url.username &&
    !url.password;
  const isLocal =
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.hostname.endsWith(".localhost");

  if (
    process.env.NODE_ENV === "production" &&
    (!isOrigin || url.protocol !== "https:" || isLocal)
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be the public HTTPS origin, not a localhost or HTTP URL.");
  }

  if (!isOrigin || !["http:", "https:"].includes(url.protocol)) return LOCAL_SITE_URL;
  return url.origin;
}

export const siteConfig = {
  name: "Alexdeephub",
  legalName: "Alexdeephub",
  tagline: "iPhone covers, made with love.",
  description:
    "Explore Alexdeephub's iPhone 13, 14 and 15 covers, made in Delhi, India. Compare model-specific back covers and product details, then shop through Meesho.",
  url: getSiteUrl(),
  locale: "en_IN",
  currency: "INR",
  /** Fallback retained on purpose; editable from Admin → Settings. */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "deepakbusiness004@gmail.com",
  city: "Delhi, India",
  businessModel: "Online retail through this catalogue and the matching Meesho listings.",
  meeshoStoreUrl:
    process.env.NEXT_PUBLIC_MEESHO_STORE_URL || "https://www.meesho.com/ALEXDEEPHUB?ms=2",
  socials: {
    /** Placeholders until the official accounts are created; editable in Admin → Settings. */
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/",
    pinterest: process.env.NEXT_PUBLIC_PINTEREST_URL || "https://www.pinterest.com/",
  },
  announcement: {
    text: "Online only · iPhone covers made in Delhi",
    linkText: "Explore the collection",
    href: "/products",
  },
} as const;

export const navigation = [
  { label: "All covers", href: "/products" },
  { label: "Our story", href: "/about" },
] as const;

export const guideNavigation = [
  { label: "Materials & protection", href: "/guides/iphone-cover-materials-guide" },
] as const;

export const legalNavigation = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Shipping & Returns", href: "/shipping-returns" },
] as const;

export const trustPoints = [
  {
    title: "Made in Delhi",
    body: "We manufacture our iPhone covers in our own unit in Delhi, India.",
    icon: "sparkle" as const,
  },
  {
    title: "Online retail only",
    body: "Browse the catalogue here and complete your purchase through the matching Meesho listing.",
    icon: "shield" as const,
  },
  {
    title: "Model-specific fit",
    body: "Every product states the exact iPhone model it is intended for, so you can compare with confidence.",
    icon: "truck" as const,
  },
  {
    title: "Human support",
    body: "Questions on fit, finish or a listing? Use the contact form and our team will help.",
    icon: "chat" as const,
  },
];

export const availabilityLabels: Record<string, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Sold out",
  coming_soon: "Coming soon",
};
