# Alexdeephub

An SEO-first catalogue for iPhone accessories. Customers browse and compare products here,
then complete the purchase on the matching **Meesho** listing — this site has no cart, checkout or
payment processing.

Built with **Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MongoDB Atlas (Mongoose)**.

---

## Quick start

```bash
npm install
cp .env.example .env       # then fill in the required values
npm run db:seed            # MongoDB admin + collections seed
npm run dev
```

`.env` is deliberately excluded from source control. Use `.env.example` as the key reference.

### Admin access

- Sign-in URL: `/studio-x7k9/login`
- Credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`; no demo password is shipped.
- `/admin` redirects to `/studio-x7k9/dashboard`.

Admin sections:

| Route | Purpose |
|-------|---------|
| `/studio-x7k9/dashboard` | Essential dashboard overview |
| `/studio-x7k9/products` | Product CRUD, publishing and Meesho URLs |
| `/studio-x7k9/collections` | Collections |
| `/studio-x7k9/media` | Upload, replace and delete images |
| `/studio-x7k9/homepage` | Simple homepage settings |
| `/studio-x7k9/settings` | Website settings |
| `/studio-x7k9/seo` | SEO settings |

Every admin mutation re-checks the server session. Uploads, media delivery and admin pages are
excluded from indexing.

---

## Architecture

```
src/
├── app/
│   ├── about, contact, collections, products, guides, privacy-policy, shipping-returns, terms
│   ├── admin/                 login + session-protected (dashboard) route group
│   ├── api/                   health, admin upload, media delivery
│   ├── llms.txt/llms-full.txt AI-readable catalogue summaries
│   ├── robots.ts sitemap.ts manifest.ts icon.svg
│   └── layout.tsx globals.css
├── components/                storefront + admin UI, JSON-LD, analytics
├── db/                        MongoDB (Mongoose) connection + model re-exports
└── lib/                       auth, validation, catalog, SEO, images, media, rate limiting
scripts/seed-mongo.mjs         idempotent seed (admin, collections, products, images)
docs/PHASE-1-DESIGN.md         original design and journey notes
```

### Data model

`categories` → `products` → `product_images`; `admin_users` → `sessions`; `media` for uploads;
`inquiries` for contact messages; `site_images` and `site_settings` for admin-editable public
images, contact details, announcements and verification codes.

### Deliberate deviations from the original brief

| Brief | Implemented | Why |
|-------|-------------|-----|
| MongoDB Atlas | MongoDB Atlas + Mongoose | Document model suits flexible product features/variants. |
| Auth.js | Custom scrypt + server sessions | No extra dependency; HTTP-only cookies, hashed session tokens, role checks and rate limiting are built in. |
| Cloudinary | Optional Cloudinary, DB fallback | Uploads work with or without Cloudinary credentials. |
| GA / Search Console | Env-gated + admin-editable codes | Nothing loads until IDs are configured. |

**Meesho links:** the seed uses Meesho search URLs as placeholders. Replace each product's
**Meesho listing URL** in Admin → Products before launch.

---

## SEO and discovery

- Unique metadata, canonical URLs, Open Graph and Twitter cards on every public page.
- Collection and product SEO titles/descriptions are editable in Admin and should stay specific to the active iPhone 13, 14 and 15 catalogue.
- JSON-LD: Organization, WebSite (+ SearchAction), Product, BreadcrumbList, CollectionPage/ItemList,
  Article and FAQPage where eligible.
- Generated `/sitemap.xml` and `/robots.txt`; AI-crawler summaries at `/llms.txt` and
  `/llms-full.txt`.
- The buying guide links directly to the active model collections and explains how to check fit and listing details.
- Public pages use `optionalImageUrl()`: a missing, unsafe or built-in placeholder image renders a
  neutral text-only layout instead of a placeholder graphic. Open Graph/Twitter images and JSON-LD
  images are omitted rather than advertising a placeholder. Real photography uploaded in Admin appears
  automatically, and each slot can be replaced or cleared from the Media library.
- Unpublished products return 404; admin and API routes are `noindex`.
- Production builds require `NEXT_PUBLIC_SITE_URL` to be the public HTTPS origin. This prevents
  localhost or HTTP URLs from leaking into canonicals, the sitemap or robots.txt.

## Security

- scrypt password hashing with per-user salt and timing-safe comparison; generic auth errors.
- Sessions: 32-byte tokens, SHA-256 hashes in the database, HTTP-only + SameSite=Lax + Secure in
  production, eight-hour expiry.
- Server-side session checks on every admin action and upload; rate limits on login, uploads and the
  contact form; honeypot on the contact form.
- Uploads are authenticated, size-limited and validated by MIME type and magic bytes.
- Security headers in `next.config.ts`: CSP, HSTS in production, `X-Frame-Options: DENY`, nosniff,
  strict referrer policy, restrictive permissions policy and COOP.
- The development CSP permits `unsafe-eval` for React error-stack diagnostics; production CSP does not.
- Secrets stay on the server. No payment data or customer accounts are stored.

## Performance and accessibility

Server-rendered catalogue, GET-based filters, `next/image` with AVIF/WebP and fixed aspect ratios,
priority only on above-the-fold imagery, immutable caching for uploaded media, skip link, labelled
form controls, `aria-live` result counts and reduced-motion-aware animation.

## QA checklist

- [x] Navigation, collections, filtering, search and sorting
- [x] Product detail pages, related products, Meesho redirects (new tab, `noopener`)
- [x] Admin login, rate limiting, session expiry, sign-out
- [x] Product and collection CRUD, publish/unpublish, media library, settings and SEO pages
- [x] Contact form validation, honeypot, persistence and admin inbox
- [x] Metadata, canonicals, sitemap, robots, `llms.txt`, `llms-full.txt`, structured data
- [x] Responsive layouts at 360 / 768 / 1280 px
- [ ] Upload final photography through Admin → Media (public pages stay text-only until then, with no placeholder graphics) and replace the seed Meesho search URLs with exact listings
- [ ] Connect real Search Console, Bing and GA4 properties

## Deployment notes

1. Create a MongoDB Atlas cluster and set `MONGODB_URI`.
2. Set strong `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then run `npm run db:seed`.
3. Set `NEXT_PUBLIC_SITE_URL` to `https://alexdeephub.in`
   before building. Production builds reject missing, HTTP, localhost or path-based values.
4. Point the apex domain and `www` at the deployment host, issue HTTPS, and redirect `www` and HTTP
   traffic to the canonical `https://alexdeephub.in` origin. The registrar's DNS and hosting settings
   must be configured outside this repository.
5. Optionally configure Cloudinary, analytics and verification keys.
6. Deploy, verify HTTPS/HSTS, add the domain to Google Search Console, submit
   `https://alexdeephub.in/sitemap.xml`, and confirm the `meesho_redirect` event in GA4.
7. Keep Atlas automated backups enabled and take a snapshot before destructive changes.
