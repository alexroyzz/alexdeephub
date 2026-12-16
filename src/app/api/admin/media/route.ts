import { connectDb } from "@/db";
import { Media } from "@/models";
import { getSessionUser } from "@/lib/auth";
import { mediaRecordUrl } from "@/lib/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Authenticated media-library list used by the admin image pickers.
 * Read-only: uploads still go through `/api/admin/upload`.
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ ok: false, error: "Unauthorised" }, { status: 401 });
  }

  try {
    await connectDb();
    const url = new URL(request.url);
    const query = String(url.searchParams.get("q") ?? "").trim().slice(0, 80);
    const slot = String(url.searchParams.get("slot") ?? "").trim().slice(0, 64);
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") ?? "120", 10);
    const limit = Math.min(Math.max(Number.isFinite(requestedLimit) ? requestedLimit : 120, 1), 200);

    const filter: Record<string, unknown> = {};
    if (query) {
      const pattern = new RegExp(escapeRegex(query), "i");
      filter.$or = [{ filename: pattern }, { alt: pattern }, { publicId: pattern }];
    }
    if (slot) filter.usageSlot = slot;

    const rows = await Media.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("publicId externalUrl filename alt width height sizeBytes mimeType usageSlot createdAt")
      .lean();

    return Response.json({
      ok: true,
      items: rows.map((row: any) => ({
        publicId: row.publicId,
        url: mediaRecordUrl(row),
        filename: row.filename,
        alt: row.alt ?? "",
        width: row.width ?? null,
        height: row.height ?? null,
        sizeBytes: row.sizeBytes ?? 0,
        mimeType: row.mimeType ?? "",
        usageSlot: row.usageSlot ?? "",
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      })),
    });
  } catch (error) {
    console.error("[admin/media] list failed", error);
    return Response.json({ ok: false, error: "Could not load the media library." }, { status: 500 });
  }
}
