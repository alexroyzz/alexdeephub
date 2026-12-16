import "dotenv/config";
import mongoose from "mongoose";
import { randomBytes, scryptSync } from "node:crypto";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required");

await mongoose.connect(uri);

const adminSchema = new mongoose.Schema({
  numericId: Number,
  email: { type: String, required: true, unique: true, lowercase: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: "admin" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
const collectionSchema = new mongoose.Schema({
  numericId: { type: Number, unique: true, sparse: true },
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  deviceModel: { type: String, required: true },
  tagline: String,
  description: String,
  heroImageUrl: String,
  seoTitle: String,
  seoDescription: String,
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Admin = mongoose.models.Admin ?? mongoose.model("Admin", adminSchema);
const Collection = mongoose.models.Collection ?? mongoose.model("Collection", collectionSchema);

const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
  throw new Error("Set a valid ADMIN_EMAIL");
}

// Re-running the seed must never overwrite a password the admin has changed.
const existingAdmin = await Admin.findOne({ email }).select("_id").lean();
if (existingAdmin) {
  await Admin.updateOne({ _id: existingAdmin._id }, { $set: { isActive: true } });
  console.log(`Admin ${email} already exists; password preserved.`);
} else {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < 8) {
    throw new Error("Set a strong ADMIN_PASSWORD (8+ characters) to create the first admin");
  }
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
  await Admin.create({
    email,
    name: process.env.ADMIN_NAME ?? "Alexdeephub Admin",
    passwordHash,
    role: "admin",
    isActive: true,
  });
  console.log(`Admin ${email} created.`);
}

const collections = [
  ["iphone-13-covers", "iPhone 13 Covers", "iPhone 13"],
  ["iphone-14-covers", "iPhone 14 Covers", "iPhone 14"],
  ["iphone-15-covers", "iPhone 15 Covers", "iPhone 15"],
];

// numericId is unique in the live schema. Reuse saved IDs and allocate only
// unused ones so seeding never collides with collections added in the CMS.
const usedIds = new Set(
  (await Collection.find({ numericId: { $ne: null } }).select("numericId").lean())
    .map((row) => row.numericId)
    .filter((id) => Number.isSafeInteger(id) && id > 0),
);
let nextNumericId = 1;
while (usedIds.has(nextNumericId)) nextNumericId += 1;

for (const [slug, name, deviceModel] of collections) {
  const existing = await Collection.findOne({ slug }).lean();
  if (existing) {
    await Collection.updateOne({ _id: existing._id }, { $set: { isActive: true } });
    if (Number.isSafeInteger(existing.numericId) && existing.numericId > 0) {
      usedIds.add(existing.numericId);
    }
    continue;
  }

  while (usedIds.has(nextNumericId)) nextNumericId += 1;
  await Collection.create({
    slug,
    name,
    deviceModel,
    numericId: nextNumericId,
    isActive: true,
    sortOrder: nextNumericId,
  });
  usedIds.add(nextNumericId);
  nextNumericId += 1;
}

console.log("MongoDB seed complete");
await mongoose.disconnect();
