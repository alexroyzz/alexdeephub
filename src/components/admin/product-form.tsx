"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ImageFields } from "@/components/admin/image-fields";
import { initialActionState } from "@/lib/action-state";
import { saveProduct } from "@/app/admin/actions";
import type { ProductWithImages } from "@/lib/catalog";

type CategoryOption = { id: number; name: string; deviceModel: string };

const PRODUCT_FEATURE_OPTIONS = [
  "Premium Matte Finish",
  "Sleek & Stylish Design",
  "Slim and Lightweight",
  "Shock-Absorbing Protection",
  "Scratch-Resistant Surface",
  "Raised Camera Protection",
  "Precise Camera Cutouts",
  "Perfect Button Accessibility",
  "Accurate Port Cutouts",
  "Comfortable Grip",
  "Fingerprint-Resistant Surface",
  "Durable & Flexible Material",
  "Easy to Install & Remove",
  "Full Back Protection",
  "Everyday Protection",
];

export function ProductForm({
  categories,
  product,
}: {
  categories: CategoryOption[];
  product?: ProductWithImages | null;
}) {
  const [state, formAction, pending] = useActionState(saveProduct, initialActionState);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(
    () => product?.features?.filter((feature: string) => PRODUCT_FEATURE_OPTIONS.includes(feature)) ?? [],
  );
  const [customFeatures, setCustomFeatures] = useState<string[]>(
    () => product?.features?.filter((feature: string) => !PRODUCT_FEATURE_OPTIONS.includes(feature)) ?? [],
  );
  const selectedCompatibility = product?.compatibility ?? "";
  const initialModels = [13, 14, 15].filter((model) =>
    selectedCompatibility.includes(String(model)),
  );
  const [compatibilityModels, setCompatibilityModels] = useState<number[]>(
    initialModels.length ? initialModels : [13, 14, 15],
  );

  const images =
    product?.images.map((image) => ({
      url: image.url,
      alt: image.alt,
      mediaId: image.mediaPublicId ?? undefined,
    })) ?? [];

  const serializedFeatures = Array.from(
    new Set([...selectedFeatures, ...customFeatures.map((feature) => feature.trim()).filter(Boolean)]),
  ).join("\n");

  function updateCustomFeature(index: number, value: string) {
    setCustomFeatures((current) =>
      current.map((feature, featureIndex) => featureIndex === index ? value : feature),
    );
  }

  function removeCustomFeature(index: number) {
    setCustomFeatures((current) => current.filter((_, featureIndex) => featureIndex !== index));
  }

  const error = (field: string) => state.errors[field];

  return (
    <form action={formAction} className="space-y-6">
      {product?.id ? <input type="hidden" name="id" value={product.id} /> : null}

      {state.status === "error" ? (
        <div role="alert" className="rounded-xl border border-clay/30 bg-clay/5 px-4 py-3 text-sm text-clay">
          {state.message}
        </div>
      ) : null}

      <section className="space-y-6 rounded-2xl border border-line bg-paper p-5 sm:p-6">
        <Field label="Product name" htmlFor="name" error={error("name")} required>
          <input
            id="name"
            name="name"
            required
            maxLength={200}
            defaultValue={product?.name ?? ""}
            className="field"
            placeholder="Premium iPhone cover"
          />
        </Field>

        <fieldset>
          <legend className="field-label">Product features <span className="text-clay">*</span></legend>
          <p className="mt-1 text-xs text-smoke">Select the features that apply. Only selected features appear on the product page.</p>
          <input type="hidden" name="features" value={serializedFeatures} />
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_FEATURE_OPTIONS.map((feature) => {
              const checked = selectedFeatures.includes(feature);
              return (
                <label
                  key={feature}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-xs leading-relaxed transition-colors ${
                    checked ? "border-ink bg-bone" : "border-line bg-paper hover:border-ink/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => setSelectedFeatures((current) =>
                      event.target.checked
                        ? [...current, feature]
                        : current.filter((selected) => selected !== feature),
                    )}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b0b0c]"
                  />
                  {feature}
                </label>
              );
            })}
          </div>
          {error("features") ? <p className="mt-2 text-[11px] text-clay">{error("features")}</p> : null}
          {customFeatures.length ? (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-medium text-smoke">Existing custom features</p>
              {customFeatures.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    value={feature}
                    onChange={(event) => updateCustomFeature(index, event.target.value)}
                    maxLength={200}
                    className="field"
                    aria-label={`Custom feature ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeCustomFeature(index)}
                    className="h-11 px-2 text-xs font-medium text-clay"
                    aria-label={`Remove custom feature ${index + 1}`}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setCustomFeatures((current) => [...current, ""])}
            className="mt-3 text-xs font-medium text-ink underline underline-offset-4"
          >
            + Add custom feature
          </button>
        </fieldset>

        <div>
          <label className="field-label">Product images</label>
          <p className="mt-1 text-xs text-smoke">The first image is the main product photo.</p>
          <div className="mt-3">
            <ImageFields initialImages={images} productName={product?.name} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Selling price (₹)" htmlFor="price" error={error("price")} required>
            <input
              id="price"
              name="price"
              type="number"
              min={1}
              max={1000000}
              required
              defaultValue={product?.price ?? ""}
              className="field"
              placeholder="1499"
            />
          </Field>
          <Field label="Compare-at price (₹) optional" htmlFor="compareAtPrice" error={error("compareAtPrice")} hint="Must be higher than the selling price.">
            <input
              id="compareAtPrice"
              name="compareAtPrice"
              type="number"
              min={0}
              max={1000000}
              defaultValue={product?.compareAtPrice ?? ""}
              className="field"
              placeholder="1999"
            />
          </Field>
        </div>

        <fieldset>
          <legend className="field-label">iPhone compatibility</legend>
          <p className="mt-1 text-xs text-smoke">Select every model this product supports.</p>
          <input type="hidden" name="compatibility" value={compatibilityModels.map((model) => `iPhone ${model}`).join(", ")} />
          <div className="mt-3 flex flex-wrap gap-2">
            {[13, 14, 15].map((model) => (
              <label key={model} className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm">
                <input
                  id={`compat-${model}`}
                  type="checkbox"
                  checked={compatibilityModels.includes(model)}
                  onChange={(event) => setCompatibilityModels((current) =>
                    event.target.checked
                      ? [...current, model].sort()
                      : current.filter((currentModel) => currentModel !== model),
                  )}
                  className="accent-[#0b0b0c]"
                />
                iPhone {model}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Collection optional" htmlFor="categoryId" error={error("categoryId")} hint="Leave blank to use the iPhone model automatically.">
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={product?.categoryId ?? ""}
            className="field"
          >
            <option value="">No collection selected</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Meesho product URL" htmlFor="meeshoUrl" error={error("meeshoUrl")} required hint="Only a Meesho listing link is accepted.">
          <input
            id="meeshoUrl"
            name="meeshoUrl"
            type="url"
            required
            maxLength={500}
            defaultValue={product?.meeshoUrl ?? ""}
            className="field font-mono text-xs"
            placeholder="https://www.meesho.com/..."
          />
        </Field>

        <label className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 text-sm">
          <span>
            <span className="block font-medium">Featured product</span>
            <span className="mt-0.5 block text-xs text-smoke">Show this product in the featured selection.</span>
          </span>
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={product?.isFeatured ?? false}
            className="h-5 w-5 accent-[#0b0b0c]"
          />
        </label>

        <fieldset>
          <legend className="field-label">Product status</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-4 py-3 text-sm">
              <input type="radio" name="isPublished" value="published" defaultChecked={product ? product.isPublished : true} />
              Publish
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-4 py-3 text-sm">
              <input type="radio" name="isPublished" value="draft" defaultChecked={product ? !product.isPublished : false} />
              Save as draft
            </label>
          </div>
        </fieldset>
      </section>

      <details className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
        <summary className="cursor-pointer text-sm font-medium">Advanced settings</summary>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="URL slug" htmlFor="slug" hint="Leave blank to generate automatically." error={error("slug")}>
            <input id="slug" name="slug" maxLength={160} defaultValue={product?.slug ?? ""} className="field font-mono text-xs" />
          </Field>
          <Field label="SKU" htmlFor="sku" hint="Optional. A SKU is generated automatically." error={error("sku")}>
            <input id="sku" name="sku" maxLength={64} defaultValue={product?.sku ?? ""} className="field font-mono text-xs" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Short description" htmlFor="shortDescription">
              <textarea id="shortDescription" name="shortDescription" rows={3} maxLength={300} defaultValue={product?.shortDescription ?? ""} className="field" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Full description" htmlFor="description">
              <textarea id="description" name="description" rows={5} maxLength={6000} defaultValue={product?.description ?? ""} className="field" />
            </Field>
          </div>
          <Field label="SEO title" htmlFor="seoTitle">
            <input id="seoTitle" name="seoTitle" maxLength={200} defaultValue={product?.seoTitle ?? ""} className="field" />
          </Field>
          <Field label="SEO description" htmlFor="seoDescription">
            <textarea id="seoDescription" name="seoDescription" rows={3} maxLength={320} defaultValue={product?.seoDescription ?? ""} className="field" />
          </Field>
          <Field label="Badge" htmlFor="badge">
            <input id="badge" name="badge" maxLength={40} defaultValue={product?.badge ?? ""} className="field" placeholder="New" />
          </Field>
          <Field label="Sort order" htmlFor="sortOrder">
            <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={product?.sortOrder ?? 0} className="field" />
          </Field>
          <input type="hidden" name="material" value={product?.material ?? ""} />
          <input type="hidden" name="finish" value={product?.finish ?? ""} />
          <input type="hidden" name="colorway" value={product?.colorway ?? ""} />
          <input type="hidden" name="variants" value="" />
          <input type="hidden" name="availability" value={product?.availability ?? "in_stock"} />
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Publish product"}
        </button>
        <Link href="/studio-x7k9/products" className="btn btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label}{required ? <span className="ml-1 text-clay">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-[11px] text-mist">{hint}</p> : null}
      {error ? <p className="mt-1 text-[11px] text-clay">{error}</p> : null}
    </div>
  );
}
