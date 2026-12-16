"use client";

import { useMemo, useRef, useState } from "react";
import { assignMediaSlot, deleteMedia, replaceMedia, updateMediaAlt } from "@/app/admin/actions";
import { MediaThumb } from "@/components/admin/media-thumb";
import { uploadImageFile } from "@/lib/admin-upload";

type MediaItem = {
  publicId: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storage: string;
  createdAt: string;
  alt: string;
  width: number | null;
  height: number | null;
  usageSlot: string;
};

type Guide = {
  slot: string;
  title: string;
  inches: string;
  ratio: string;
  pixels: string;
  maxMb: number;
  /** Shown for library-only slots that are picked by URL elsewhere in the admin. */
  note?: string;
};

const GUIDES: Guide[] = [
  { slot: "hero", title: "Homepage Hero Banner", inches: "12 × 5 in", ratio: "12:5", pixels: "2400 × 1000 px", maxMb: 5 },
  { slot: "promotional", title: "Promotional Banner", inches: "6 × 3 in", ratio: "2:1", pixels: "1200 × 600 px", maxMb: 5 },
  { slot: "products_hero", title: "All Covers Hero Image", inches: "12 × 5 in", ratio: "12:5", pixels: "2400 × 1000 px", maxMb: 5, note: "Assigns the image to the All Covers page. It can also be changed or removed in Admin → Settings → Storefront image slots." },
  { slot: "about_hero", title: "Our Story Banner Image", inches: "16 × 6 in", ratio: "8:3", pixels: "2400 × 900 px", maxMb: 5, note: "Assigns the full-width banner on the Our Story page. It can also be changed or removed in Admin → Our Story." },
  { slot: "product_main", title: "Product Main Image", inches: "6 × 6 in", ratio: "1:1", pixels: "1200 × 1200 px", maxMb: 5, note: "Stored in the library. Attach it to a cover under Products → Edit → Product images → Choose from media." },
  { slot: "product_gallery", title: "Product Gallery Images", inches: "6 × 6 in", ratio: "1:1", pixels: "1200 × 1200 px", maxMb: 5, note: "Stored in the library. Attach it to a cover under Products → Edit → Product images → Choose from media." },
  { slot: "collection", title: "Collection Banner", inches: "8 × 4 in", ratio: "2:1", pixels: "1600 × 800 px", maxMb: 5, note: "Assign it from Collections → Edit → Collection hero image using “Choose from media”. Remove the collection assignment before permanently deleting the upload." },
  { slot: "story_main", title: "Brand Story Image", inches: "6 × 5 in", ratio: "6:5", pixels: "1200 × 1000 px", maxMb: 5 },
  { slot: "material_aramid", title: "Materials Section Image", inches: "6 × 5 in", ratio: "6:5", pixels: "1200 × 1000 px", maxMb: 5 },
  { slot: "og_default", title: "Default Social Sharing Image", inches: "6 × 3.15 in", ratio: "1.91:1", pixels: "1200 × 630 px", maxMb: 5 },
  { slot: "logo_url", title: "Website Logo", inches: "3 × 1 in", ratio: "3:1", pixels: "600 × 200 px", maxMb: 5 },
  { slot: "favicon_url", title: "Favicon", inches: "1 × 1 in", ratio: "1:1", pixels: "200 × 200 px", maxMb: 5 },
];

const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"];

export function MediaManager({ items }: { items: MediaItem[] }) {
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Record<string, { publicId: string; url: string }>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const bySlot = useMemo(() => {
    const map = new Map<string, MediaItem[]>();
    for (const item of items) {
      if (!item.usageSlot) continue;
      map.set(item.usageSlot, [...(map.get(item.usageSlot) ?? []), item]);
    }
    return map;
  }, [items]);

  function previewFile(slot: string, file: File | null) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setMessage({ tone: "error", text: "Use JPG, JPEG, PNG, WEBP or AVIF." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ tone: "error", text: "This file is larger than 5 MB." });
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviews((current) => ({ ...current, [slot]: url }));
  }

  async function uploadForSlot(slot: string, file: File) {
    setUploading((current) => ({ ...current, [slot]: true }));
    setProgress((current) => ({ ...current, [slot]: 0 }));
    setMessage(null);
    try {
      const uploaded = await uploadImageFile(file, {
        usageSlot: slot,
        onProgress: (value) => setProgress((current) => ({ ...current, [slot]: value })),
      });
      setPending((current) => ({
        ...current,
        [slot]: { publicId: uploaded.publicId, url: uploaded.url },
      }));
      setMessage({ tone: "info", text: "Upload ready. Confirm it to connect this image to the selected section." });
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setUploading((current) => ({ ...current, [slot]: false }));
      setProgress((current) => {
        const next = { ...current };
        delete next[slot];
        return next;
      });
    }
  }

  return (
    <div>
      <section>
        <p className="eyebrow">Image Upload Guide</p>
        <h2 className="mt-2 text-lg font-semibold">Choose the correct image type</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-smoke">
          Inches are a visual design reference, not a physical digital size. Pixel dimensions help you prepare accurate images.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {GUIDES.map((guide) => {
            const current = (bySlot.get(guide.slot) ?? [])[0];
            const preview = previews[guide.slot];
            return (
              <article
                key={guide.slot}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const file = event.dataTransfer.files?.[0] ?? null;
                  previewFile(guide.slot, file);
                  if (file) void uploadForSlot(guide.slot, file);
                }}
                className="rounded-2xl border border-line bg-paper p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-medium">{guide.title}</h3>
                    <p className="mt-1 text-xs text-smoke">Recommended: {guide.inches} · {guide.ratio} ratio</p>
                    {guide.note ? <p className="mt-1 text-[11px] leading-snug text-mist">{guide.note}</p> : null}
                  </div>
                  <span className="rounded-full bg-bone px-2.5 py-1 text-[10px] font-medium text-smoke">{guide.maxMb} MB max</span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.25fr]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-bone">
                    {preview ? (
                      <MediaThumb
                        src={preview}
                        alt={`${guide.title} upload preview`}
                        className="h-full w-full object-contain"
                        fallbackLabel="Preview unavailable"
                      />
                    ) : current ? (
                      <MediaThumb
                        src={current.url}
                        alt={current.alt || guide.title}
                        className="h-full w-full object-contain"
                        fallbackLabel="Image unavailable"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center px-3 text-center text-xs text-mist">No image uploaded</div>
                    )}
                  </div>

                  <div className="text-sm">
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-3"><dt className="text-mist">Recommended pixels</dt><dd className="text-right font-medium">{guide.pixels}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-mist">Format</dt><dd className="text-right">JPG, JPEG, PNG, WEBP, AVIF</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-mist">Actual size</dt><dd className="text-right">{current?.width && current?.height ? `${current.width} × ${current.height} px` : "Not uploaded"}</dd></div>
                      <div className="flex justify-between gap-3"><dt className="text-mist">File size</dt><dd className="text-right">{current ? `${(current.sizeBytes / 1024 / 1024).toFixed(2)} MB` : "—"}</dd></div>
                    </dl>

                    <input
                      ref={(element) => { inputRefs.current[guide.slot] = element; }}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        previewFile(guide.slot, file);
                        if (file) void uploadForSlot(guide.slot, file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploading[guide.slot]}
                      onClick={() => inputRefs.current[guide.slot]?.click()}
                      className="btn btn-primary btn-sm mt-4 w-full"
                    >
                      {uploading[guide.slot]
                        ? `Uploading ${progress[guide.slot] ?? 0}%`
                        : current ? "Replace image" : "Upload image"}
                    </button>
                    {uploading[guide.slot] ? (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bone">
                        <div
                          className="h-full rounded-full bg-pine transition-[width]"
                          style={{ width: `${progress[guide.slot] ?? 0}%` }}
                        />
                      </div>
                    ) : null}

                    {pending[guide.slot] ? (
                      <form action={async (formData) => {
                        const old = current?.publicId;
                        if (old) {
                          formData.set("oldPublicId", old);
                          formData.set("newPublicId", pending[guide.slot].publicId);
                          await replaceMedia(formData);
                          return;
                        }
                        const slotForm = new FormData();
                        slotForm.set("publicId", pending[guide.slot].publicId);
                        slotForm.set("slot", guide.slot);
                        await assignMediaSlot(slotForm);
                      }} className="mt-2">
                        <input type="hidden" name="oldPublicId" value={current?.publicId ?? ""} />
                        <input type="hidden" name="newPublicId" value={pending[guide.slot].publicId} />
                        <button type="submit" className="text-xs font-medium text-pine underline underline-offset-4">
                          Confirm {current ? "replacement" : "upload"}
                        </button>
                      </form>
                    ) : null}

                    {current ? (
                      <form action={deleteMedia} className="mt-2">
                        <input type="hidden" name="publicId" value={current.publicId} />
                        <button type="submit" className="text-xs font-medium text-clay underline underline-offset-4">Delete image</button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {message ? (
        <p role="status" className={`mt-5 rounded-xl border px-4 py-3 text-xs ${message.tone === "error" ? "border-clay/30 bg-clay/5 text-clay" : "border-pine/20 bg-pine-soft text-pine"}`}>
          {message.text}
        </p>
      ) : null}

      <section className="mt-12">
        <h2 className="text-base font-medium">Uploaded images</h2>
        {items.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-xs text-mist">No uploads yet.</p>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.publicId} className="overflow-hidden rounded-2xl border border-line bg-paper">
                <div className="relative aspect-4/3 bg-bone">
                  <MediaThumb src={item.url} alt={item.alt || item.filename} fallbackLabel="Image unavailable" />
                </div>
                <div className="p-4">
                  <p className="truncate text-xs font-medium" title={item.filename}>{item.filename}</p>
                  <p className="mt-1 text-[10px] text-mist">{item.width && item.height ? `${item.width} × ${item.height} px` : "Dimensions unavailable"} · {(item.sizeBytes / 1024 / 1024).toFixed(2)} MB · {item.mimeType}</p>
                  <p className="mt-2 break-all font-mono text-[10px] text-smoke">{item.url}</p>
                  <form action={updateMediaAlt} className="mt-3">
                    <input type="hidden" name="publicId" value={item.publicId} />
                    <label htmlFor={`alt-${item.publicId}`} className="field-label">Alt text</label>
                    <input id={`alt-${item.publicId}`} name="alt" defaultValue={item.alt} maxLength={240} className="field mt-2 text-xs" />
                    <button type="submit" className="mt-2 text-[11px] font-medium underline underline-offset-4">Save alt text</button>
                  </form>
                  <form action={deleteMedia} className="mt-3">
                    <input type="hidden" name="publicId" value={item.publicId} />
                    <button type="submit" className="text-[11px] font-medium text-clay underline underline-offset-4">Delete</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
