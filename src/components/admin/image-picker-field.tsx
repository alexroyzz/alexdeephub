"use client";

import { useRef, useState } from "react";
import { MediaPicker, type MediaLibraryItem } from "@/components/admin/media-picker";
import { MediaThumb } from "@/components/admin/media-thumb";
import { uploadImageFile } from "@/lib/admin-upload";

type ImagePickerFieldProps = {
  /** Hidden form field that carries the image URL. */
  name: string;
  label: string;
  hint?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  altName?: string;
  altValue?: string;
  defaultAlt?: string;
  onAltChange?: (value: string) => void;
  usageSlot: string;
  /** Tailwind aspect class for the preview. */
  aspect?: string;
  disabled?: boolean;
};

/**
 * Reusable admin image control: preview, direct upload with progress, media-library picker,
 * replace and remove. The chosen URL is submitted through a hidden input, so it works inside
 * existing server-action forms without duplicating upload systems.
 */
export function ImagePickerField({
  name,
  label,
  hint,
  value,
  defaultValue = "",
  onChange,
  altName,
  altValue,
  defaultAlt = "",
  onAltChange,
  usageSlot,
  aspect = "aspect-[4/3]",
  disabled = false,
}: ImagePickerFieldProps) {
  const [internalUrl, setInternalUrl] = useState(defaultValue);
  const [internalAlt, setInternalAlt] = useState(defaultAlt);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentUrl = value !== undefined ? value : internalUrl;
  const currentAlt = altValue !== undefined ? altValue : internalAlt;

  function updateUrl(next: string) {
    setInternalUrl(next);
    onChange?.(next);
  }

  function updateAlt(next: string) {
    setInternalAlt(next);
    onAltChange?.(next);
  }

  async function upload(file: File | null) {
    if (!file) return;
    setProgress(0);
    setStatus(null);
    try {
      const uploaded = await uploadImageFile(file, { usageSlot, onProgress: setProgress });
      updateUrl(uploaded.url);
      if (altName && !currentAlt.trim()) {
        updateAlt(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      }
      setStatus({ tone: "info", text: "Uploaded. Save the form to publish this image." });
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setProgress(null);
    }
  }

  function selectFromLibrary(item: MediaLibraryItem) {
    updateUrl(item.url);
    if (altName && (!currentAlt.trim() || currentAlt === label)) {
      updateAlt(item.alt || item.filename);
    }
    setStatus({ tone: "info", text: "Selected from the media library. Save the form to publish." });
  }

  return (
    <div className="rounded-xl border border-line bg-paper p-4">
      <input type="hidden" name={name} value={currentUrl} />

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-ink">{label}</p>
          {hint ? <p className="mt-0.5 text-[11px] leading-snug text-mist">{hint}</p> : null}
        </div>
        {currentUrl ? (
          <span className="rounded-full bg-pine-soft px-2 py-0.5 text-[10px] font-medium text-pine">Image set</span>
        ) : (
          <span className="rounded-full bg-bone px-2 py-0.5 text-[10px] font-medium text-smoke">No image</span>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[150px_1fr]">
        <div className={`relative overflow-hidden rounded-xl border border-line bg-bone ${aspect}`}>
          {currentUrl ? (
            <MediaThumb src={currentUrl} alt={currentAlt || label} fallbackLabel="Image unavailable" />
          ) : (
            <div className="flex h-full items-center justify-center px-3 text-center text-[10px] leading-snug text-mist">
              Empty — upload or choose from the media library
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              disabled={disabled || progress !== null}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                event.target.value = "";
                void upload(file);
              }}
            />
            <button
              type="button"
              disabled={disabled || progress !== null}
              onClick={() => inputRef.current?.click()}
              className="btn btn-secondary btn-sm"
            >
              {progress !== null ? `Uploading ${progress}%` : currentUrl ? "Replace" : "Upload"}
            </button>
            <button
              type="button"
              disabled={disabled || progress !== null}
              onClick={() => setPickerOpen(true)}
              className="btn btn-secondary btn-sm"
            >
              Choose from media
            </button>
            {currentUrl ? (
              <button
                type="button"
                disabled={disabled || progress !== null}
                onClick={() => {
                  updateUrl("");
                  setStatus({ tone: "info", text: "Image removed. Save the form to apply." });
                }}
                className="text-xs font-medium text-clay underline underline-offset-4"
              >
                Remove
              </button>
            ) : null}
          </div>

          {progress !== null ? (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-bone">
              <div className="h-full rounded-full bg-pine transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          ) : null}

          {status ? (
            <p
              role="status"
              className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                status.tone === "error" ? "border-clay/30 bg-clay/5 text-clay" : "border-pine/20 bg-pine-soft text-pine"
              }`}
            >
              {status.text}
            </p>
          ) : null}

          {altName ? (
            <div className="mt-3">
              <label htmlFor={`alt-${name}`} className="field-label">
                Alt text
              </label>
              <input
                id={`alt-${name}`}
                name={altName}
                value={currentAlt}
                onChange={(event) => updateAlt(event.target.value)}
                maxLength={240}
                className="field mt-1 text-xs"
                placeholder="Describe the image for screen readers"
              />
            </div>
          ) : null}

          {currentUrl ? <p className="mt-2 truncate font-mono text-[10px] text-mist" title={currentUrl}>{currentUrl}</p> : null}
        </div>
      </div>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={selectFromLibrary}
        uploadSlot={usageSlot}
        title={`Choose ${label.toLowerCase()}`}
      />
    </div>
  );
}
