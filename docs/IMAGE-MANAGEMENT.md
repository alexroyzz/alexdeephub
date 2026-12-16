# Image management — audit and fixes

Every image on the storefront is now managed through the existing Media library and admin forms.
There is one upload system (`POST /api/admin/upload`), one library list (`GET /api/admin/media`) and
one set of reusable picker controls. No image URL is hardcoded in a public page.

Publishing a Homepage hero, promotional or story image slot also creates its missing Homepage CMS
section when needed. Saving only a Media Library upload does not publish it; confirm the slot or
save the relevant Admin form to connect it to storefront content.

The Materials editorial section is rendered on the Homepage whether it uses the legacy layout or
the published CMS layout. Its optional image is read from the Materials section image slot, and the
editorial copy remains available when that slot is empty.

## Where each image is managed

| Storefront image | Admin location | Controls |
| --- | --- | --- |
| Homepage hero | Admin → Homepage → Hero banner; Admin → Settings → Homepage hero | upload, replace, remove, media picker, alt text |
| Homepage promotional banner | Admin → Homepage → Promotional banner; Admin → Settings → banner slot | upload, replace, remove, media picker, alt text |
| Homepage brand story / Our Story image | Admin → Homepage → Brand story; Admin → Our Story | upload, replace, remove, media picker, alt text |
| Materials section image | Admin → Our Story → Materials section image | upload, replace, remove, media picker, alt text |
| All Covers full-bleed hero background | Admin → Settings → Storefront image slots | upload, replace, remove, media picker, alt text |
| Our Story page full-bleed banner image | Admin → Our Story → Our Story banner image | upload, replace, remove, media picker, alt text |
| Collections hero | Admin → Collections → new/edit → hero image | upload, replace, remove, media picker |
| Product images | Admin → Products → new/edit → Product images | multi-upload with progress, drag to reorder, replace, remove, media picker |
| Logo and favicon | Admin → Settings → Brand logo & favicon | upload, replace, clear, media picker |
| Default social image | Admin → Settings → Default social sharing image | upload, replace, remove, media picker |
| Any uploaded file | Admin → Media library | list, alt text, replace, delete, slot guidance |

Uploads validate MIME type and magic bytes on the server, are limited to 5 MB and stream real
progress. Success and error messages are shown next to the control; server actions revalidate the
storefront so saved changes appear on the next request.

## Replacement behaviour

Replacing an image in the Media library keeps the existing media record (and its stable
`/api/media/<publicId>` identity). The new binary/Cloudinary URL is copied into that record, all
product, collection, homepage-section, settings, navigation and SEO references are rewritten, the
temporary record is deleted, and the obsolete Cloudinary asset is destroyed only when no other
record still references it. Existing product/collection/page relationships therefore never break.

Replacing inside a product or section form uploads a new record and repoints that form only; save the
form to publish it. The previous record stays in the library and can be reviewed/deleted from there.

## Deletion safety

`deleteMedia` scans every known reference before doing anything:

- product images (URL aliases and embedded `images.mediaId`)
- collection hero images
- homepage draft and published section images
- page social images and SEO records
- website settings, including logo, favicon and `site_image:*` slots
- navigation logo/favicon

If any reference exists, deletion is refused with a message naming where the image is used. Removing
the slot/section image first (or replacing it) releases the reference. Cloudinary assets are
destroyed only after the record is confirmed unused. If Cloudinary deletion fails, the Media Library
record is kept and Admin reports the failure instead of silently orphaning the asset.

## Missing images

Public pages resolve images through `optionalImageUrl()`. A missing, invalid or built-in placeholder
path renders a deliberate text-only/neutral layout:

- hero, promo and story sections collapse to a single text column
- collection cards become text cards
- product cards and the product gallery show a subtle monogram panel plus a note that photography is
  being finalised
- Open Graph/Twitter and JSON-LD images are omitted instead of pointing at a placeholder

The placeholder JPGs remain in `public/images/` only as a last-resort server-side guard for metadata
and are never selected on the live storefront.

## Verification

- `npm run audit:images` is read-only. It checks collection/product/CMS/site-slot/navigation
  references, Media Library mappings, Cloudinary public IDs, and live approved remote image delivery.
- A missing or unassigned collection image remains text-only until a real model image is uploaded
  and assigned in Admin → Collections; the audit reports each active collection without an image.
