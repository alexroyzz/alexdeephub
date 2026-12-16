import { connectDb } from "@/db";
import { Media } from "@/models";
import { isAllowedRemoteImageUrl } from "@/lib/image-url";

export const runtime = "nodejs";

const SAFE_ID = /^[a-zA-Z0-9-]{8,64}$/;
const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!SAFE_ID.test(id)) {
    return new Response("Not found", { status: 404 });
  }

  await connectDb();
  const record = await Media.findOne({ publicId: id }).lean();

  if (!record) return new Response("Not found", { status: 404 });

  if (record.externalUrl) {
    if (!isAllowedRemoteImageUrl(record.externalUrl)) {
      return new Response("Not found", { status: 404 });
    }
    return Response.redirect(record.externalUrl, 302);
  }

  if (!record.data || !IMAGE_MIME_TYPES.has(record.mimeType)) {
    return new Response("Not found", { status: 404 });
  }

  const buffer = Buffer.from(record.data, "base64");

  // "Replace image" in the admin keeps the same /api/media/<id> URL, so the response must be
  // revalidated rather than cached as immutable, or visitors keep seeing the old picture.
  const etag = `"${id}-${new Date(record.updatedAt ?? 0).getTime()}-${buffer.length}"`;
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, {
      status: 304,
      headers: { ETag: etag, "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" },
    });
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": record.mimeType,
      "Content-Length": String(buffer.length),
      ETag: etag,
      "Cache-Control": "public, max-age=300, stale-while-revalidate=86400",
      "Content-Disposition": `inline; filename="${record.filename.replace(/[^a-zA-Z0-9._-]/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
