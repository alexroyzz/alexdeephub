/**
 * Connects images that are ALREADY in the Media Library to collections.
 * Nothing is invented: it only uses records you uploaded in the admin panel.
 *
 *   npm run collections:images                     # list collections and library images
 *   npm run collections:images -- \
 *     --iphone-13-covers=<mediaPublicId> --iphone-14-covers=<id> --iphone-15-covers=<id>
 *                                                  # dry run: shows what would change
 *   npm run collections:images -- --apply ...      # writes heroImageUrl
 */
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is required (run via `npm run collections:images`).");

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const picks = Object.fromEntries(
  args.filter((a) => a.startsWith("--") && a.includes("=") && a !== "--apply")
    .map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=")]; }),
);

await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
const db = mongoose.connection.db;
const collections = await db.collection("collections").find({}).sort({ sortOrder: 1 }).toArray();
const media = await db.collection("media")
  .find({}, { projection: { publicId: 1, filename: 1, alt: 1, storage: 1, externalUrl: 1, usageSlot: 1, width: 1, height: 1, data: { $slice: 0 } } })
  .toArray();

console.log("\nCollections:");
for (const c of collections) console.log(`  ${c.slug.padEnd(20)} ${c.heroImageUrl ? c.heroImageUrl : "(no image)"}`);
console.log(`\nMedia Library (${media.length}):`);
for (const m of media) console.log(`  ${m.publicId}  ${m.filename}  [${m.usageSlot || "unassigned"}]  ${m.width ?? "?"}x${m.height ?? "?"}`);

const slugs = new Set(collections.map((c) => c.slug));
for (const [slug, publicId] of Object.entries(picks)) {
  if (!slugs.has(slug)) { console.log(`\nSkipped: no collection "${slug}".`); continue; }
  const m = media.find((row) => row.publicId === publicId);
  if (!m) { console.log(`\nSkipped ${slug}: media "${publicId}" is not in the library.`); continue; }
  const url = `/api/media/${m.publicId}`;
  console.log(`\n${apply ? "Assigning" : "Would assign"} ${url} -> ${slug}`);
  if (apply) {
    await db.collection("collections").updateOne({ slug }, { $set: { heroImageUrl: url } });
    await db.collection("media").updateOne({ publicId }, { $set: { usageSlot: "collection" } });
  }
}
if (!apply && Object.keys(picks).length) console.log("\nDry run only. Add --apply to save.");
await mongoose.disconnect();
