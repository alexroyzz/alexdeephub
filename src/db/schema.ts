export {
  Collection,
  Product,
  Media,
  Admin,
  AdminSession,
  Page,
  Navigation,
  Footer,
  WebsiteSettings,
  SEO,
  Newsletter,
  ContactInquiry,
  ActivityLog,
  RateLimit,
  type CollectionDoc,
  type ProductDoc,
  type MediaDoc,
  type AdminDoc,
} from "@/models";

import type { CollectionDoc, ProductDoc } from "@/models";
export type Category = CollectionDoc & { id?: string | number };
export type Product = ProductDoc & {
  id?: string | number;
  category?: Category;
  images?: any[];
  variants?: Array<{ name: string; hex: string; inStock: boolean }>;
};
export type ProductImage = { id?: string; url: string; alt: string; sortOrder?: number };
