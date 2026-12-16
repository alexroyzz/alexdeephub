"use client";

import { useRef, useState } from "react";
import { MediaPicker, type MediaLibraryItem } from "@/components/admin/media-picker";
import { MediaThumb } from "@/components/admin/media-thumb";
import { uploadImageFile } from "@/lib/admin-upload";

type ProductImage = { url: string; alt: string; mediaId?: string };

export function ImageFields({
  initialImages,
  productName,
}: {
  initialImages: ProductImage[];
  productName?: string;
}) {
  const [images, setImages] = useState<ProductImage[]>(initialImages);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function defaultAlt(file: File) {
    return `${productName || file.name.replace(/\.[^.]+$/, "")} product image`;
  }

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 10);
    setUploading(true);
    setMessage(null);
    const uploaded: ProductImage[] = [];
    for (const file of list) {
      setProgress(0);
      try {
        const result = await uploadImageFile(file, {
          usageSlot: "product_gallery",
          onProgress: (value) => setProgress(value),
        });
        uploaded.push({ url: result.url, alt: defaultAlt(file), mediaId: result.publicId });
      } catch (error) {
        setMessage({
          tone: "error",
          text: `${file.name}: ${error instanceof Error ? error.message : "upload failed."}`,
        });
      }
    }
    if (uploaded.length) {
      setImages((current) => [...current, ...uploaded]);
      setMessage({
        tone: "info",
        text: `${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded. Save the product to attach them.`,
      });
    }
    setProgress(0);
    setUploading(false);
  }

  async function replaceImage(index: number, file: File | null) {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setMessage(null);
    try {
      const result = await uploadImageFile(file, {
        usageSlot: "product_gallery",
        onProgress: setProgress,
      });
      setImages((current) =>
        current.map((image, imageIndex) =>
          imageIndex === index
            ? {
                url: result.url,
                alt: image.alt || defaultAlt(file),
                mediaId: result.publicId,
              }
            : image,
        ),
      );
      setMessage({ tone: "info", text: "Image replaced. Save the product to apply." });
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Replacement failed." });
    } finally {
      setProgress(0);
      setUploading(false);
    }
  }

  function addFromLibrary(item: MediaLibraryItem) {
    setImages((current) => [
      ...current,
      {
        url: item.url,
        alt: item.alt || item.filename || `${productName || "Product"} image`,
        mediaId: item.publicId,
      },
    ]);
    setMessage({ tone: "info", text: "Added from the media library. Save the product to apply." });
  }

  function moveImage(from: number, to: number) {
    if (from === to) return;
    setImages((current) => {
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  const value = images
    .map((image) =>
      image.mediaId
        ? `${image.url} | ${image.alt} | ${image.mediaId}`
        : `${image.url} | ${image.alt}`,
    )
    .join("\n");

  return (
    <div>
      <textarea name="images" value={value} readOnly className="sr-only" aria-label="Product image references" />

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void uploadFiles(event.dataTransfer.files);
        }}
        className="rounded-xl border border-dashed border-line bg-bone/40 p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="btn btn-secondary btn-sm"
          >
            {uploading ? `Uploading ${progress}%` : "Upload images"}
          </button>
          <button
            type="button"
            onClick={() => setShowLibrary(true)}
            disabled={uploading}
            className="btn btn-secondary btn-sm"
          >
            Choose from media
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="hidden"
            onChange={(event) => {
              void uploadFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
        <p className="mt-2 text-[11px] text-mist">
          Drag images here or upload JPG, PNG, WebP or AVIF. Maximum 5 MB each.
        </p>
        {uploading ? (
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bone">
            <div className="h-full rounded-full bg-pine transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        ) : null}
        {message ? (
          <p className={`mt-2 text-xs ${message.tone === "error" ? "text-clay" : "text-pine"}`} role="status">
            {message.text}
          </p>
        ) : null}
      </div>

      {showLibrary ? (
        <MediaPicker
          open={showLibrary}
          onClose={() => setShowLibrary(false)}
          onSelect={addFromLibrary}
          uploadSlot="product_gallery"
          title="Add a product image"
        />
      ) : null}

      {images.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <li
              key={`${image.url}-${index}`}
              draggable
              onDragStart={() => setDragged(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragged !== null) moveImage(dragged, index);
                setDragged(null);
              }}
              className="overflow-hidden rounded-xl border border-line bg-paper"
            >
              <div className="relative aspect-square bg-bone">
                <MediaThumb src={image.url} alt={image.alt || "Product image"} fallbackLabel="Image unavailable" />
                {index === 0 ? (
                  <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-1 text-[9px] font-semibold text-paper">
                    Main image
                  </span>
                ) : null}
              </div>
              <div className="p-2">
                <input
                  value={image.alt}
                  onChange={(event) =>
                    setImages((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, alt: event.target.value } : item,
                      ),
                    )
                  }
                  className="field h-9 text-xs"
                  aria-label={`Alt text for image ${index + 1}`}
                  placeholder="Image description"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  {index === 0 ? (
                    <span className="text-[10px] text-mist">Primary</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => moveImage(index, 0)}
                      className="text-[10px] font-medium underline underline-offset-4"
                    >
                      Make main
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    className="text-[10px] font-medium text-clay"
                  >
                    Remove
                  </button>
                </div>
                <label className="mt-2 block cursor-pointer text-[10px] font-medium text-ink underline underline-offset-4">
                  Replace
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      event.target.value = "";
                      void replaceImage(index, file);
                    }}
                  />
                </label>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-xs text-mist">
          No product images yet. Upload one or choose from the media library.
        </p>
      )}
    </div>
  );
}
