import { z } from "zod";
import { isSafeImageUrlInput } from "@/lib/image-url";
import { safeMeeshoUrl } from "@/lib/url";

const safeUrl = z
  .string()
  .trim()
  .min(8)
  .max(500)
  .refine((value) => Boolean(safeMeeshoUrl(value)), "Enter a valid Meesho product URL");

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || isSafeImageUrlInput(value), {
    message: "Enter a valid image URL or path",
  })
  .optional();

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(200)
    .regex(/^[^\s@]+@[^\s@]+$/, "Enter a valid admin email or identifier"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  next: z.string().max(300).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  subject: z.string().trim().min(3, "Add a subject").max(160),
  message: z
    .string()
    .trim()
    .min(20, "Please add a little more detail (20 characters minimum)")
    .max(4000, "Message is too long"),
  /** Hidden honeypot — bots fill it, humans never see it. */
  company: z.string().max(0).optional(),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(3, "Category name is required").max(160),
  slug: z
    .string()
    .trim()
    .max(140)
    .regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens only")
    .optional(),
  deviceModel: z.string().trim().min(2, "Device model is required").max(80),
  tagline: z.string().trim().max(200).optional(),
  description: z.string().trim().max(4000).optional(),
  heroImageUrl: optionalUrl,
  seoTitle: z.string().trim().max(200).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(3, "Product name is required").max(200),
  slug: z
    .string()
    .trim()
    .max(160)
    .regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens only")
    .optional(),
  categoryId: z
    .string()
    .trim()
    .max(50)
    .refine(
      (value) => value === "" || /^[a-f\d]{24}$/i.test(value) || (/^\d+$/.test(value) && Number(value) > 0),
      "Choose a valid collection",
    )
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  sku: z.string().trim().max(64).optional(),
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().max(6000).optional(),
  price: z.coerce.number().int().min(1, "Price must be greater than zero").max(1_000_000),
  compareAtPrice: z.coerce.number().int().min(0).max(1_000_000).optional(),
  meeshoUrl: safeUrl,
  compatibility: z.string().trim().max(200).optional(),
  material: z.string().trim().max(120).optional(),
  finish: z.string().trim().max(120).optional(),
  colorway: z.string().trim().max(120).optional(),
  badge: z.string().trim().max(40).optional(),
  /** One feature per line. */
  features: z.string().trim().min(3, "Add at least one product feature").max(2000),
  /** `Name | #RRGGBB | in` per line. */
  variants: z.string().max(2000).optional(),
  /** `https://image | alt text` per line. */
  images: z.string().max(6000).optional(),
  availability: z.enum(["in_stock", "low_stock", "out_of_stock", "coming_soon"]).default("in_stock"),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  seoTitle: z.string().trim().max(200).optional(),
  seoDescription: z.string().trim().max(320).optional(),
});

export type ProductInput = z.infer<typeof productInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const AVAILABILITY_OPTIONS = [
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Sold out" },
  { value: "coming_soon", label: "Coming soon" },
] as const;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function parseLines(value?: string): string[] {
  if (!value) return [];
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export function parseVariants(value?: string) {
  return parseLines(value)
    .map((line) => {
      const [name, hex, stock] = line.split("|").map((part) => part.trim());
      if (!name) return null;
      return {
        name: name.slice(0, 60),
        hex: HEX.test(hex ?? "") ? hex! : "#111111",
        inStock: stock ? !/^(no|false|out)$/i.test(stock) : true,
      };
    })
    .filter((variant): variant is { name: string; hex: string; inStock: boolean } => Boolean(variant))
    .slice(0, 8);
}

export function parseImages(value?: string) {
  return parseLines(value)
    .map((line) => {
      // `url | alt | mediaPublicId` (media id is optional; older rows have two parts).
      const parts = line.split("|").map((part) => part.trim());
      const url = parts[0] ?? "";
      if (!url || !isSafeImageUrlInput(url)) return null;
      let altParts = parts.slice(1);
      let mediaId: string | undefined;
      const candidate = parts.length >= 3 ? parts[parts.length - 1] : "";
      // Media ids are UUIDs generated by the upload route; anything else belongs to the alt text.
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidate)) {
        mediaId = candidate;
        altParts = parts.slice(1, -1);
      }
      return {
        url: url.slice(0, 600),
        alt: (altParts.join(" | ") || "iPhone cover").slice(0, 200),
        mediaId,
      };
    })
    .filter(
      (image): image is { url: string; alt: string; mediaId: string | undefined } => Boolean(image),
    )
    .slice(0, 8);
}

export function firstError(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
