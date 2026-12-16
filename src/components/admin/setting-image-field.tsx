"use client";

import { useState } from "react";
import { saveSiteSetting } from "@/app/admin/actions";
import { ImagePickerField } from "@/components/admin/image-picker-field";

/** Logo/favicon control. Stores a single URL setting, no separate alt text. */
export function SettingImageField({
  settingKey,
  label,
  hint,
  value,
  usageSlot,
  aspect = "aspect-[3/1]",
}: {
  settingKey: string;
  label: string;
  hint?: string;
  value: string;
  usageSlot: string;
  aspect?: string;
}) {
  const [url, setUrl] = useState(value);

  return (
    <form action={saveSiteSetting} className="rounded-2xl border border-line bg-paper p-5">
      <input type="hidden" name="key" value={settingKey} />
      <ImagePickerField
        name="value"
        label={label}
        hint={hint}
        value={url}
        onChange={setUrl}
        usageSlot={usageSlot}
        aspect={aspect}
      />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary btn-sm">
          Save {label.toLowerCase()}
        </button>
        {url ? (
          <button
            type="button"
            onClick={() => setUrl("")}
            className="text-xs font-medium text-clay underline underline-offset-4"
          >
            Clear (save to remove)
          </button>
        ) : null}
      </div>
    </form>
  );
}
