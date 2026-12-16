"use client";

import { useState } from "react";
import { removeSiteImage, saveSiteImage } from "@/app/admin/actions";
import { ImagePickerField } from "@/components/admin/image-picker-field";

export function SiteImageField({
  slot,
  label,
  current,
}: {
  slot: string;
  label: string;
  current: { url: string; alt: string } | null;
}) {
  const [url, setUrl] = useState(current?.url ?? "");
  const [alt, setAlt] = useState(current?.alt ?? "");

  return (
    <form action={saveSiteImage} className="rounded-2xl border border-line bg-paper p-5">
      <input type="hidden" name="slot" value={slot} />
      <ImagePickerField
        name="url"
        label={label}
        hint="Upload a new file or reuse one from the media library. Save to publish it on the storefront."
        value={url}
        onChange={setUrl}
        altName="alt"
        altValue={alt}
        onAltChange={setAlt}
        usageSlot={slot === "hero_cases" ? "hero" : slot === "home_banner" ? "promotional" : slot}
        aspect={slot === "about_hero" ? "aspect-[8/3]" : undefined}
      />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary btn-sm">
          Publish image
        </button>
        {current ? (
          <button
            type="submit"
            formAction={removeSiteImage}
            formNoValidate
            onClick={() => {
              setUrl("");
              setAlt("");
            }}
            className="text-xs font-medium text-clay underline underline-offset-4"
          >
            Remove image
          </button>
        ) : null}
      </div>
    </form>
  );
}
