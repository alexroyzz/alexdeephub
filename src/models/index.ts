import mongoose, { InferSchemaType, Model, Schema } from "mongoose";

const timestamps = { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } };

function modelWithDefaults<T>(name: string, schema: Schema<T>) {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

const productVariantSchema = new Schema({
  name: { type: String, required: true, trim: true },
  hex: { type: String, required: true, trim: true },
  inStock: { type: Boolean, default: true },
}, { _id: false });

const productImageSchema = new Schema({
  url: { type: String, required: true },
  alt: { type: String, required: true },
  sortOrder: { type: Number, default: 0 },
  mediaId: { type: Schema.Types.ObjectId, ref: "Media" },
}, { timestamps: true });

export const CollectionSchema = new Schema({
  numericId: { type: Number, unique: true, sparse: true },
  slug: { type: String, required: true, unique: true, trim: true, index: true },
  name: { type: String, required: true, trim: true },
  deviceModel: { type: String, required: true, trim: true },
  tagline: String,
  description: String,
  heroImageUrl: String,
  seoTitle: String,
  seoDescription: String,
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, timestamps);

export const ProductSchema = new Schema({
  numericId: { type: Number, unique: true, sparse: true },
  slug: { type: String, required: true, unique: true, trim: true, index: true },
  name: { type: String, required: true, trim: true },
  categoryId: { type: Schema.Types.ObjectId, required: true, ref: "Collection", index: true },
  sku: { type: String, required: true, unique: true, trim: true },
  shortDescription: String,
  description: String,
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, min: 0 },
  meeshoUrl: {
    type: String,
    required: true,
    validate: {
      validator: (value: string) => {
        try {
          const url = new URL(value);
          return ["meesho.com", "www.meesho.com"].includes(url.hostname) && ["http:", "https:"].includes(url.protocol);
        } catch { return false; }
      },
      message: "Meesho URL must use a trusted Meesho domain.",
    },
  },
  compatibility: String,
  material: String,
  finish: String,
  colorway: String,
  badge: String,
  features: { type: [String], default: [] },
  variants: { type: [productVariantSchema], default: [] },
  images: { type: [productImageSchema], default: [] },
  availability: { type: String, enum: ["in_stock", "low_stock", "out_of_stock", "coming_soon"], default: "in_stock" },
  isPublished: { type: Boolean, default: true, index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  isBestseller: { type: Boolean, default: false, index: true },
  sortOrder: { type: Number, default: 0 },
  seoTitle: String,
  seoDescription: String,
}, timestamps);
ProductSchema.index({ name: "text", shortDescription: "text", description: "text", sku: "text", material: "text", finish: "text", colorway: "text", badge: "text" });

export const MediaSchema = new Schema({
  publicId: { type: String, required: true, unique: true },
  filename: { type: String, required: true },
  mimeType: { type: String, required: true },
  sizeBytes: { type: Number, required: true, min: 0 },
  width: Number,
  height: Number,
  usageSlot: { type: String, default: "" },
  storage: { type: String, enum: ["database", "cloudinary"], default: "database" },
  externalUrl: String,
  /** Cloudinary asset id, kept so replacements/deletions can destroy the remote asset. */
  cloudinaryPublicId: { type: String, default: "" },
  data: String,
  alt: { type: String, default: "" },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
}, timestamps);

export const AdminSchema = new Schema({
  numericId: { type: Number, unique: true, sparse: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin"], default: "admin" },
  isActive: { type: Boolean, default: true },
  lastLoginAt: Date,
  totpSecret: { type: String, select: false },
  totpEnabled: { type: Boolean, default: false },
  recoveryCodeHashes: { type: [String], default: [], select: false },
}, timestamps);

export const AdminSessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, required: true, ref: "Admin", index: true },
  userAgent: String,
  expiresAt: { type: Date, required: true },
}, timestamps);
AdminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PageSectionSchema = new Schema({
  kind: { type: String, required: true, enum: ["hero", "promotional", "product_carousel", "featured_grid", "collection_cards", "image_text", "editorial_image", "brand_story", "benefits", "faq", "newsletter", "rich_text"] },
  title: { type: String, required: true, trim: true },
  sortOrder: { type: Number, default: 0 },
  enabled: { type: Boolean, default: true },
  status: { type: String, enum: ["draft", "published"], default: "draft" },
  draftConfig: { type: Schema.Types.Mixed, default: {} },
  publishedConfig: { type: Schema.Types.Mixed, default: {} },
}, timestamps);

export const PageSchema = new Schema({
  slug: { type: String, required: true, unique: true, trim: true },
  title: { type: String, required: true, trim: true },
  status: { type: String, enum: ["draft", "published"], default: "draft" },
  sections: { type: [PageSectionSchema], default: [] },
  draftConfig: { type: Schema.Types.Mixed, default: {} },
  publishedConfig: { type: Schema.Types.Mixed, default: {} },
  seo: {
    title: String,
    description: String,
    keywords: { type: [String], default: [] },
    ogImageUrl: String,
    noindex: { type: Boolean, default: false },
  },
}, timestamps);

export const NavigationSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  status: { type: String, enum: ["draft", "published"], default: "published" },
  logoUrl: String,
  faviconUrl: String,
  announcement: {
    enabled: { type: Boolean, default: true },
    text: String,
    linkText: String,
    href: String,
  },
  items: [{
    label: { type: String, required: true },
    href: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
  }],
}, timestamps);

export const FooterSchema = new Schema({
  slug: { type: String, required: true, unique: true, default: "main" },
  groups: [{
    title: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    enabled: { type: Boolean, default: true },
    links: [{
      label: { type: String, required: true },
      href: { type: String, required: true },
      sortOrder: { type: Number, default: 0 },
      enabled: { type: Boolean, default: true },
    }],
  }],
  description: String,
  copyrightText: String,
}, timestamps);

export const WebsiteSettingsSchema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: Schema.Types.Mixed, required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
}, timestamps);

export const SEOSchema = new Schema({
  path: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  keywords: { type: [String], default: [] },
  ogImageUrl: String,
  noindex: { type: Boolean, default: false },
  status: { type: String, enum: ["draft", "published"], default: "draft" },
}, timestamps);

export const NewsletterSchema = new Schema({
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  status: { type: String, enum: ["subscribed", "unsubscribed"], default: "subscribed" },
  source: { type: String, default: "storefront" },
}, timestamps);

export const ContactInquirySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ["new", "handled"], default: "new", index: true },
}, timestamps);

export const ActivityLogSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: "Admin" },
  action: { type: String, required: true },
  entityType: { type: String, required: true },
  entityId: String,
  metadata: { type: Schema.Types.Mixed, default: {} },
}, timestamps);
ActivityLogSchema.index({ createdAt: -1 });

export const LoginAttemptSchema = new Schema({
  scope: { type: String, required: true, index: true },
  ip: { type: String, required: true, index: true },
  email: { type: String, lowercase: true, trim: true },
  succeeded: { type: Boolean, required: true },
  createdAt: { type: Date, default: Date.now, expires: 86400, index: true },
});

LoginAttemptSchema.index({ scope: 1, ip: 1, createdAt: -1 });
LoginAttemptSchema.index({ scope: 1, email: 1, createdAt: -1 });

/** Shared rate-limit counters; the hashed key avoids storing raw IPs or emails. */
export const RateLimitSchema = new Schema({
  keyHash: { type: String, required: true, unique: true },
  hits: { type: [Number], default: [] },
  windowMs: { type: Number, required: true },
  allowed: { type: Boolean, default: true },
  retryAt: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
}, timestamps);

RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type CollectionDoc = InferSchemaType<typeof CollectionSchema>;
export type ProductDoc = InferSchemaType<typeof ProductSchema>;
export type MediaDoc = InferSchemaType<typeof MediaSchema>;
export type AdminDoc = InferSchemaType<typeof AdminSchema>;

export const Collection = modelWithDefaults("Collection", CollectionSchema);
export const Product = modelWithDefaults("Product", ProductSchema);
export const ProductImage = { modelName: "embedded" };
export const Media = modelWithDefaults("Media", MediaSchema);
export const Admin = modelWithDefaults("Admin", AdminSchema);
export const AdminSession = modelWithDefaults("AdminSession", AdminSessionSchema);
export const Page = modelWithDefaults("Page", PageSchema);
export const Navigation = modelWithDefaults("Navigation", NavigationSchema);
export const Footer = modelWithDefaults("Footer", FooterSchema);
export const WebsiteSettings = modelWithDefaults("WebsiteSettings", WebsiteSettingsSchema);
export const SEO = modelWithDefaults("SEO", SEOSchema);
export const Newsletter = modelWithDefaults("Newsletter", NewsletterSchema);
export const ContactInquiry = modelWithDefaults("ContactInquiry", ContactInquirySchema);
export const ActivityLog = modelWithDefaults("ActivityLog", ActivityLogSchema);
export const LoginAttempt = modelWithDefaults("LoginAttempt", LoginAttemptSchema);
export const RateLimit = modelWithDefaults("RateLimit", RateLimitSchema);
