import { getSessionUser } from "@/lib/auth";
import { storeUpload, validateUploadFile } from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ ok: false, error: "Unauthorised" }, { status: 401 });
  }

  // Explicit same-origin check on top of Next's server action protections.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ ok: false, error: "Invalid origin" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const usageSlot = String(formData.get("usageSlot") ?? "").trim().slice(0, 64);
    if (usageSlot && !/^[a-z0-9_-]+$/i.test(usageSlot)) {
      return Response.json({ ok: false, error: "Invalid usage slot." }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return Response.json({ ok: false, error: "No file received." }, { status: 400 });
    }

    const validationError = await validateUploadFile(file);
    if (validationError) {
      return Response.json({ ok: false, error: validationError }, { status: 400 });
    }

    // Scope authenticated uploads to the admin account instead of the shared IP.
    // The counter is consumed only after a request has been validated as a real image.
    const limit = await rateLimit(`upload:admin:${user.id}`, { limit: 20, windowMs: 60_000 });
    if (!limit.ok) {
      return Response.json(
        { ok: false, error: `Too many uploads. Try again in ${limit.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      );
    }

    const result = await storeUpload(file, user.id, usageSlot);
    if (!result.ok) {
      return Response.json({ ok: false, error: result.error }, { status: 400 });
    }

    return Response.json({
      ok: true,
      url: result.url,
      publicId: result.publicId,
      storage: result.storage,
      width: result.width,
      height: result.height,
    });

  } catch (error) {
    console.error("[upload] request failed", error);
    return Response.json({ ok: false, error: "Upload failed. Please try again." }, { status: 500 });
  }
}
