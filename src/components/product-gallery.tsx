"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Close, Plus } from "@/components/icons";
import { normalizeImageUrl } from "@/lib/image-url";

const isPlaceholder = (url: string) => url.trim().startsWith("/images/placeholder-");

type GalleryImage = { url: string; alt: string };

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProductGallery({
  images,
  productName,
}: {
  images: GalleryImage[];
  productName: string;
}) {
  const safeImages = images
    .filter((image) => Boolean(image.url && image.url.trim()) && !isPlaceholder(image.url))
    .map((image) => ({
      url: normalizeImageUrl(image.url, "product"),
      alt: image.alt || productName,
    }));
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const skipClick = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (zoomOpen && !dialog.open) dialog.showModal();
    if (!zoomOpen && dialog.open) dialog.close();
  }, [zoomOpen]);

  function tiltView(event: ReactPointerEvent<HTMLButtonElement>) {
    if (
      event.pointerType === "pen" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--view-tilt-x", `${-vertical * 6}deg`);
    event.currentTarget.style.setProperty("--view-tilt-y", `${horizontal * 8}deg`);
    event.currentTarget.style.setProperty("--view-light-x", `${(horizontal + 0.5) * 100}%`);
    event.currentTarget.style.setProperty("--view-light-y", `${(vertical + 0.5) * 100}%`);
  }

  function resetView(event: ReactPointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.setProperty("--view-tilt-x", "0deg");
    event.currentTarget.style.setProperty("--view-tilt-y", "0deg");
    event.currentTarget.style.setProperty("--view-light-x", "50%");
    event.currentTarget.style.setProperty("--view-light-y", "50%");
  }

  function startExplore(event: ReactPointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, y: event.clientY };
  }

  function endExplore(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = dragStart.current;
    dragStart.current = null;
    resetView(event);
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 18) return;

    skipClick.current = true;
    if (safeImages.length > 1 && Math.abs(deltaX) > 40) {
      setActive((index) => (index + (deltaX < 0 ? 1 : safeImages.length - 1)) % safeImages.length);
    }
    window.setTimeout(() => {
      skipClick.current = false;
    }, 300);
  }

  function cancelExplore(event: ReactPointerEvent<HTMLButtonElement>) {
    dragStart.current = null;
    resetView(event);
  }

  if (!safeImages.length) {
    return (
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[1.5rem] border border-line bg-linear-to-br from-sand via-bone to-sand">
        <div className="text-center">
          <span
            aria-hidden
            className="text-4xl font-medium tracking-[0.18em] text-mist uppercase"
          >
            {initials(productName)}
          </span>
          <p className="mt-3 px-6 text-xs leading-relaxed text-smoke">
            Studio photography for this cover is being finalised.
          </p>
        </div>
      </div>
    );
  }

  const current = safeImages[Math.min(active, safeImages.length - 1)];

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="product-viewer relative">
          <button
            type="button"
            onPointerDown={startExplore}
            onPointerMove={tiltView}
            onPointerLeave={resetView}
            onPointerUp={endExplore}
            onPointerCancel={cancelExplore}
            onClick={() => {
              if (!skipClick.current) setZoomOpen(true);
            }}
            aria-label={`Open zoom view for ${current.alt}`}
            className="product-viewer__surface relative block aspect-square w-full overflow-hidden rounded-[1.5rem] border border-line bg-bone text-left"
          >
            <Image
              key={current.url}
              src={current.url}
              alt={current.alt}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 55vw"
              className="animate-fade object-contain p-2"
            />
            <span className="product-viewer__hint absolute inset-x-4 bottom-4 rounded-full border border-line/70 bg-paper/90 px-4 py-2 text-center text-[10px] font-medium tracking-[0.12em] uppercase text-smoke backdrop-blur">
              Drag to explore · Tap to zoom
            </span>
          </button>
        </div>

        {safeImages.length > 1 ? (
          <div
            className="grid grid-cols-4 gap-2.5 sm:gap-3"
            role="tablist"
            aria-label={`${productName} images`}
          >
            {safeImages.map((image, index) => (
              <button
                key={`${image.url}-${index}`}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`Show image ${index + 1}: ${image.alt}`}
                onClick={() => setActive(index)}
                className={`relative aspect-square overflow-hidden rounded-xl border bg-bone transition-all ${
                  index === active
                    ? "border-ink ring-1 ring-ink"
                    : "border-line opacity-80 hover:opacity-100"
                }`}
              >
                <Image src={image.url} alt="" fill sizes="15vw" className="object-contain" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`${productName} image zoom`}
        onKeyDown={(event) => {
          if (event.key === "Escape") setZoomOpen(false);
        }}
        onCancel={(event) => {
          event.preventDefault();
          setZoomOpen(false);
        }}
        onClose={() => {
          setZoomOpen(false);
          setZoomed(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setZoomOpen(false);
        }}
        className="product-zoom-dialog"
      >
        <div className="product-zoom-stage relative mx-auto flex items-center justify-center overflow-hidden rounded-2xl bg-[#f6f4ef]">
          <Image
            src={current.url}
            alt={current.alt}
            fill
            sizes="94vw"
            className={`object-contain p-3 transition-transform duration-300 ${zoomed ? "scale-150" : ""}`}
          />
          <div className="absolute inset-x-3 top-3 z-10 flex justify-end gap-2 sm:inset-x-5 sm:top-5">
            <button
              type="button"
              onClick={() => setZoomed((value) => !value)}
              className="flex h-11 items-center gap-2 rounded-full border border-line bg-paper/95 px-4 text-xs font-medium text-ink shadow-soft backdrop-blur"
              aria-label={zoomed ? "Reset image zoom" : "Zoom in on image"}
            >
              {zoomed ? null : <Plus className="h-4 w-4" />}
              {zoomed ? "Reset zoom" : "Zoom in"}
            </button>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper/95 text-ink shadow-soft backdrop-blur"
              aria-label="Close image zoom"
            >
              <Close className="h-5 w-5" />
            </button>
          </div>
          <p className="absolute inset-x-4 bottom-4 z-10 text-center text-xs text-smoke">
            {current.alt}
          </p>
        </div>
      </dialog>
    </>
  );
}
