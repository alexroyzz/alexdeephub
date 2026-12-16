# Alexdeephub — Phase 1: UI/UX Design & Design System

This document is the approved design foundation for the build. Every decision below is
implemented in the storefront, so the design file and the product stay in sync.

---

## 1. Project understanding

Alexdeephub is a **premium product catalogue**, not a checkout. Customers discover iPhone
covers, evaluate materials and fit, then complete the purchase on the matching Meesho
listing. Therefore:

- The site's job is **confidence** (photography, materials, compatibility) and **clarity of
  hand-off** (Buy Now → Meesho).
- There is no cart, no payment form, no account for shoppers.
- Success metrics: product-page engagement, Meesho redirect rate, organic traffic to
  collection pages, and returning visitors.

### Information architecture principles

1. Shoppers think in **models** first ("iPhone 14"), finishes second.
2. The catalogue stays short and legible; every product earns its place.
3. Meesho is explained on the homepage, product page, and policy pages — never hidden.
4. Collections and products are data-driven so new iPhone generations need no redesign.

---

## 2. Sitemap

```
/                                   Homepage
├── /products                       All covers (search, filter, sort)
│   └── /products/[slug]            Individual product page
├── /collections/iphone-13-covers   iPhone 13 collection
├── /collections/iphone-14-covers   iPhone 14 collection
├── /collections/iphone-15-covers   iPhone 15 collection
├── /about                          Brand story & model
├── /contact                        Contact form + support info
├── /shipping-returns               Delivery, returns, order flow
├── /privacy-policy                 Privacy policy
├── /terms                          Terms & conditions
├── /sitemap.xml                    Generated XML sitemap
├── /robots.txt                     Generated robots policy
├── /icon.svg · /manifest.webmanifest
└── /admin                          Admin (noindex, auth-protected)
    ├── /admin/ip/login
    ├── /admin                      Overview & stats
    ├── /admin/products             List, search, filter, publish, delete
    │   ├── /admin/products/new
    │   └── /admin/products/[id]/edit
    ├── /admin/categories           Collections
    │   ├── /admin/categories/new
    │   └── /admin/categories/[id]/edit
    └── /admin/inquiries            Contact enquiries
```

Future expansion slots: `/collections/[slug]` already supports new models and accessory
categories (chargers, cables, screen protectors) without new routes.

---

## 3. Homepage section structure

| # | Section | Purpose |
|---|---------|---------|
| 0 | Announcement bar | Offer + entry into the catalogue |
| 1 | Header | Brand, model navigation, search, Shop CTA, mobile menu |
| 2 | Hero | Positioning line, subtitle, two CTAs, trust stats, hero photography, floating editor's pick card |
| 3 | Collections | Three model cards with cover counts and imagery |
| 4 | Signature edit | Four featured products (4-col desktop grid) |
| 5 | Brand/material story | Aramid macro image + three quality principles + About link |
| 6 | New in | Latest 8 products |
| 7 | How it works | Browse → choose → Buy on Meesho, on dark panel |
| 8 | Trust strip | Curation, Meesho security, delivery, human support |
| 9 | FAQ | Fit, models, checkout hand-off (FAQ schema) |
| 10 | Footer | Shop, company, policies, support, socials, Meesho notice |

---

## 4. User journeys

### Primary — discovery to Meesho
`Google ("iphone 14 back cover")` → collection page → product card → product page →
*Buy Now on Meesho* → Meesho listing → payment → delivery.

### Model-first
Homepage → "iPhone 15" collection card → filtered grid → product page → Meesho.

### Considered buyer
Product page → materials accordion → fit & compatibility → shipping & returns → back to
product → Meesho.

### Support
Footer/contact → contact form (validated, rate limited) → enquiry stored → admin inbox →
email reply. Order-specific issues are pointed to Meesho support, which holds the record.

### Admin
`/admin/ip/login` → dashboard → create/edit cover → upload images → set Meesho URL →
publish → verify on storefront.

---

## 5. Design direction

**Reference feeling:** Apple product pages' restraint, Aesop's material honesty, and a
fashion lookbook's confidence in whitespace.

- Editorial calm, not SaaS density. Generous margins, few borders, no gradients on text.
- Warm neutrals instead of cold grey — photography sits on `bone`/`sand` surfaces.
- One accent only (deep pine) for availability, trust and focus states.
- Motion is restrained: 0.25–0.7s transforms, image zoom on hover, a single hero fade-up.
  All motion is disabled under `prefers-reduced-motion`.
- Sharp information design: uppercase micro-labels, tabular pricing, thin rules.

**Anti-patterns avoided:** carousels, countdown timers, fake reviews, star ratings we cannot
verify, stock "sale" stickers, pop-ups.

---

## 6. Colour palette

| Token | Hex | Use |
|-------|-----|-----|
| `ink` | `#0B0B0C` | Text, primary buttons, dark panels |
| `graphite` | `#26262A` | Secondary body text, admin hover |
| `smoke` | `#6E6E73` | Supporting copy, meta |
| `mist` | `#8E8E93` | Lowest-emphasis labels, placeholders |
| `line` | `#E5E2DC` | Hairlines, card borders |
| `bone` | `#F6F4EF` | Section backgrounds, image wells |
| `sand` | `#ECE6DA` | Warm accents, floating badges |
| `paper` | `#FDFCFA` | Page background, cards |
| `pine` | `#2F4F45` | Single accent: availability, trust icons |
| `pine-soft` | `#E7EDE9` | Accent surfaces, success states |
| `clay` | `#A2653F` | Validation errors only |

Contrast: ink on paper ≈ 18:1, smoke on paper ≈ 5.4:1, pine on pine-soft ≈ 7:1. All body
text meets WCAG AA.

## 7. Typography

- **Family:** system UI stack (`SF Pro Display/Text` on Apple devices, Segoe UI / Roboto
  elsewhere). Zero font downloads → no render blocking, no CLS, no network dependency.
- **Display 1** `clamp(2.5rem, 6.2vw, 4.75rem)` / 0.98 / -0.035em — hero only.
- **Display 2** `clamp(1.9rem, 3.6vw, 3rem)` / 1.04 / -0.03em — section headings.
- **Display 3** `clamp(1.4rem, 2.2vw, 1.9rem)` — page headings, admin titles.
- **Lede** `clamp(1rem, 1.15vw, 1.125rem)` / 1.7 / smoke — intro paragraphs.
- **Eyebrow** 11px, 600, 0.22em tracking, uppercase — section labels.
- **Body** 14–16px / 1.7. **Micro** 10–11px for meta and badges.
- Heading hierarchy is strictly `h1 → h2 → h3`; visual size never substitutes for structure.

## 8. Spacing, radius, elevation

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96px.
- Page gutters: 20px mobile, 32px tablet, 48px desktop; max content width 1320px.
- Section rhythm: 64px mobile → 96px desktop.
- Radii: cards 20–24px, images 24–28px, pills fully rounded, inputs 12px.
- Shadows: `soft` (resting cards) and `lift` (hover / floating cards) only.

## 9. Components

`SiteHeader` (sticky, blurred, mobile drawer) · `AnnouncementBar` · `BuyButton` (client,
GA4 event) · `ProductCard` (4:5 image, badge, discount pill, price, Buy Now) ·
`ProductGrid` (1 / 2 / 4 columns) · `ProductGallery` (client thumbnails) ·
`ProductFilters` (GET form — zero JS) · `SectionHeading` · `TrustStrip` · `PageHeader` ·
`JsonLd` · Admin: `AdminNav`, `ProductForm`, `CategoryForm`, `ImageFields`, `ConfirmButton`.

## 10. Wireframes (desktop)

```
┌──────────────────────────────────────────────────────────────┐
│ ANNOUNCEMENT — launch offer                    Shop the edit │
├──────────────────────────────────────────────────────────────┤
│ ALEXDEEPHUB      All covers  13  14  15  Story  Contact  ⌕  │
├───────────────────────────────┬──────────────────────────────┤
│ eyebrow                       │                              │
│ H1 Covers that feel like      │        hero photograph       │
│    the phone they protect.    │                              │
│ lede .........                │   ┌────────────────────┐     │
│ [Shop all] [iPhone 15]        │   │ editor's pick card │     │
│ curated | fit | checkout      │   └────────────────────┘     │
├───────────────────────────────┴──────────────────────────────┤
│ Find your iPhone.                    View all covers →       │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐                         │
│ │ iPhone  │ │ iPhone  │ │ iPhone  │                         │
│ │ 13      │ │ 14      │ │ 15      │                         │
│ └─────────┘ └─────────┘ └─────────┘                         │
├──────────────────────────────────────────────────────────────┤
│ Signature edit                                               │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐   4-up product grid             │
│ └────┘ └────┘ └────┘ └────┘                                  │
├───────────────────────────────┬──────────────────────────────┤
│ material photography          │ The Alexdeephub standard     │
├───────────────────────────────┴──────────────────────────────┤
│ New in — 8 products (4 × 2)                                  │
├──────────────────────────────────────────────────────────────┤
│ ██ dark panel: Browse here. Check out on Meesho. 01 02 03 ██ │
├──────────────────────────────────────────────────────────────┤
│ Curation | Meesho secure | Delivery | Human support          │
├──────────────────────────────────────────────────────────────┤
│ FAQ                                       Contact us →       │
├──────────────────────────────────────────────────────────────┤
│ Footer: Shop · Company · Customer care · socials · ©         │
└──────────────────────────────────────────────────────────────┘
```

## 11. Layout plan by breakpoint

| Breakpoint | Width | Grid | Behaviour |
|-----------|-------|------|-----------|
| Mobile | < 640px | 1 col | Stacked hero, full-bleed images, drawer nav, 44px+ targets, filters wrap |
| Tablet | 640–1023px | 2 col | 2-up collections & products, hero image below copy |
| Laptop | 1024–1279px | 4 col | Two-column hero, sticky product gallery, 4-up grids |
| Desktop | ≥ 1280px | 4 col | Max 1320px canvas, larger section rhythm, sticky gallery |

**Mobile-first product page:** gallery → title → price → variants → Buy Now → details →
accordions → related covers. The Buy Now button stays visible above the fold on all sizes.

## 12. Design review checklist (completed)

- [x] Clear h1 per page, single primary CTA above the fold
- [x] All imagery has descriptive alt text and fixed aspect ratio (no CLS)
- [x] Contrast AA on every text surface
- [x] Focus-visible rings on all interactive elements
- [x] No colour-only status communication (labels + colour)
- [x] Prices, discounts and availability never rely on hover
- [x] Meesho hand-off explained at every decision point
- [x] Admin UI uses the same tokens for visual continuity
