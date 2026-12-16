"use client";

import { useState } from "react";

/**
 * Plain <img> thumbnail with a neutral fallback. Plain <img> avoids next/image
 * remote-host failures in the admin and keeps broken URLs from becoming broken-image icons.
 */
export function MediaThumb({
  src,
  alt,
  className = "h-full w-full object-cover",
  fallbackLabel = "No image",
}: {
  src?: string | null;
  alt?: string;
  className?: string;
  fallbackLabel?: string;
}) {
  // Remember which URL failed instead of clearing state in an effect: a new src is
  // automatically "not failed" and renders without a cascading re-render.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-bone px-2 text-center text-[10px] leading-snug text-mist">
        {fallbackLabel}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt ?? ""}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
