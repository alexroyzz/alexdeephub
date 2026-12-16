"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MediaThumb } from "@/components/admin/media-thumb";
import { uploadImageFile } from "@/lib/admin-upload";

export type MediaLibraryItem = {
  publicId: string;
  url: string;
  filename: string;
  alt: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  mimeType: string;
  usageSlot: string;
  createdAt: string | null;
};

export function MediaPicker({
  open,
  onClose,
  onSelect,
  uploadSlot = "",
  title = "Choose an image",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaLibraryItem) => void;
  uploadSlot?: string;
  title?: string;
}) {
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setStatus(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/admin/media?${params.toString()}`, { cache: "no-store" });
      const json = (await response.json()) as { ok?: boolean; items?: MediaLibraryItem[]; error?: string };
      if (!response.ok || !json.ok) throw new Error(json.error || "Could not load the media library.");
      setItems(json.items ?? []);
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "Could not load the media library." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    // Opening the dialog is an external event; loading the library is the intended sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load("");
    // Load once per opening; search has its own submit handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function upload(file: File | null) {
    if (!file) return;
    setProgress(0);
    setStatus(null);
    try {
      const uploaded = await uploadImageFile(file, {
        usageSlot: uploadSlot,
        onProgress: setProgress,
      });
      const item: MediaLibraryItem = {
        publicId: uploaded.publicId,
        url: uploaded.url,
        filename: file.name,
        alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        width: uploaded.width,
        height: uploaded.height,
        sizeBytes: file.size,
        mimeType: file.type,
        usageSlot: uploadSlot,
        createdAt: new Date().toISOString(),
      };
      setItems((current) => [item, ...current]);
      setStatus({ tone: "info", text: "Uploaded. Selecting it now." });
      onSelect(item);
      onClose();
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setProgress(null);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close media library"
        onClick={onClose}
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            <p className="mt-0.5 text-[11px] text-mist">Select an existing image or upload a new one.</p>
          </div>
          <button type="button" onClick={onClose} className="text-xs font-medium text-smoke underline underline-offset-4">
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void load(search);
            }}
          >
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="field h-9 text-xs"
              placeholder="Search by file name or alt text"
              aria-label="Search media"
            />
            <button type="submit" className="btn btn-secondary btn-sm h-9">Search</button>
          </form>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              event.target.value = "";
              void upload(file);
            }}
          />
          <button
            type="button"
            disabled={progress !== null}
            onClick={() => inputRef.current?.click()}
            className="btn btn-primary btn-sm h-9"
          >
            {progress !== null ? `Uploading ${progress}%` : "Upload new"}
          </button>
        </div>

        {progress !== null ? (
          <div className="px-5 pt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-bone">
              <div className="h-full rounded-full bg-pine transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : null}

        {status ? (
          <p
            role="status"
            className={`mx-5 mt-3 rounded-xl border px-3 py-2 text-[11px] ${
              status.tone === "error" ? "border-clay/30 bg-clay/5 text-clay" : "border-pine/20 bg-pine-soft text-pine"
            }`}
          >
            {status.text}
          </p>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <p className="py-10 text-center text-xs text-mist">Loading media…</p>
          ) : items.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => (
                <li key={item.publicId}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="group w-full overflow-hidden rounded-xl border border-line bg-bone text-left transition-colors hover:border-ink"
                    title={item.filename}
                  >
                    <span className="relative block aspect-square bg-bone">
                      <MediaThumb src={item.url} alt={item.alt || item.filename} fallbackLabel="Unavailable" />
                    </span>
                    <span className="block truncate px-2 py-1.5 text-[10px] text-smoke">{item.alt || item.filename}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-line px-4 py-12 text-center">
              <p className="text-xs font-medium">No images found.</p>
              <p className="mt-1 text-[11px] text-mist">Upload your first image with the button above.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
