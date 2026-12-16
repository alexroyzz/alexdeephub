"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveCategory } from "@/app/admin/actions";
import { ImagePickerField } from "@/components/admin/image-picker-field";
import { initialActionState } from "@/lib/action-state";
import type { Category } from "@/db/schema";

export function CategoryForm({ category }: { category?: Category | null }) {
  const [state, formAction, pending] = useActionState(saveCategory, initialActionState);
  const [heroUrl, setHeroUrl] = useState(category?.heroImageUrl ?? "");
  const error = (field: string) => state.errors[field];

  return (
    <form action={formAction} className="space-y-5 rounded-2xl border border-line bg-paper p-5 sm:p-6">
      {category?.id ? <input type="hidden" name="id" value={category.id} /> : null}

      {state.status === "error" ? (
        <p role="alert" className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="category-name" className="field-label">
            Collection name
          </label>
          <input
            id="category-name"
            name="name"
            required
            maxLength={160}
            defaultValue={category?.name ?? ""}
            className="field"
            placeholder="iPhone 16 Covers"
          />
          {error("name") ? <p className="mt-1 text-[11px] text-clay">{error("name")}</p> : null}
        </div>

        <div>
          <label htmlFor="category-slug" className="field-label">
            URL slug
          </label>
          <input
            id="category-slug"
            name="slug"
            maxLength={140}
            defaultValue={category?.slug ?? ""}
            className="field font-mono text-xs"
            placeholder="iphone-16-covers"
          />
          {error("slug") ? <p className="mt-1 text-[11px] text-clay">{error("slug")}</p> : null}
        </div>

        <div>
          <label htmlFor="category-device" className="field-label">
            Device model
          </label>
          <input
            id="category-device"
            name="deviceModel"
            required
            maxLength={80}
            defaultValue={category?.deviceModel ?? ""}
            className="field"
            placeholder="iPhone 16"
          />
          {error("deviceModel") ? (
            <p className="mt-1 text-[11px] text-clay">{error("deviceModel")}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="category-sort" className="field-label">
            Sort order
          </label>
          <input
            id="category-sort"
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={category?.sortOrder ?? 0}
            className="field"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="category-tagline" className="field-label">
            Tagline
          </label>
          <input
            id="category-tagline"
            name="tagline"
            maxLength={200}
            defaultValue={category?.tagline ?? ""}
            className="field"
            placeholder="Precision protection, quietly premium."
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="category-description" className="field-label">
            Collection description
          </label>
          <textarea
            id="category-description"
            name="description"
            rows={4}
            maxLength={4000}
            defaultValue={category?.description ?? ""}
            className="field"
          />
        </div>

        <div className="sm:col-span-2">
          <ImagePickerField
            name="heroImageUrl"
            label="Collection hero image"
            hint="Used on the collection page and collection card. Upload, change or remove it here; save the collection to apply your change. Permanently delete unused uploads from the Media Library."
            value={heroUrl}
            onChange={setHeroUrl}
            usageSlot="collection"
            aspect="aspect-video"
          />
          {error("heroImageUrl") ? (
            <p className="mt-1 text-[11px] text-clay">{error("heroImageUrl")}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="category-seo-title" className="field-label">
            SEO title
          </label>
          <input
            id="category-seo-title"
            name="seoTitle"
            maxLength={200}
            defaultValue={category?.seoTitle ?? ""}
            className="field"
          />
        </div>

        <div>
          <label htmlFor="category-seo-description" className="field-label">
            SEO description
          </label>
          <input
            id="category-seo-description"
            name="seoDescription"
            maxLength={320}
            defaultValue={category?.seoDescription ?? ""}
            className="field"
          />
        </div>
      </div>

      <label className="flex items-center gap-3 text-sm text-graphite">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={category ? category.isActive : true}
          className="h-4 w-4 rounded border-line"
        />
        Active and visible on the storefront
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : category ? "Save collection" : "Create collection"}
        </button>
        <Link href="/studio-x7k9/collections" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
