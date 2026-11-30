# Feature reference

What GJX Luna does, where each feature is managed in the Admin, and which code owns it. This
describes the current implementation; see the [README](../README.md) for an overview,
[development.md](development.md) for development rules, and [deployment.md](deployment.md) for
environment variables and operations.

Conventions used below:

- **Admin** — the collection or Global and its Admin navigation group.
- **Owner** — the Payload config (or module) that defines the behaviour. Limits quoted here come
  from those configs; when they change, update this document.
- "Public" means visible to anonymous visitors. Logged-in users always see drafts and unpublished
  content through the API and preview.

## Contents

1. [Admin navigation at a glance](#admin-navigation-at-a-glance)
2. [Brand and site identity](#brand-and-site-identity)
3. [Products](#products)
4. [Quote requests](#quote-requests)
5. [Pages](#pages)
6. [Blogs](#blogs)
7. [Case studies](#case-studies)
8. [Forms](#forms)
9. [Navigation: Header and Footer](#navigation-header-and-footer)
10. [Media, Documents and Site Assets](#media-documents-and-site-assets)
11. [Publishing workflow](#publishing-workflow)
12. [SEO, sitemaps, redirects and search](#seo-sitemaps-redirects-and-search)
13. [Languages and translation](#languages-and-translation)
14. [Cookie consent and analytics](#cookie-consent-and-analytics)
15. [Email](#email)
16. [Users, roles and the Admin](#users-roles-and-the-admin)
17. [Known gaps](#known-gaps)

## Admin navigation at a glance

| Group | Entries |
|---|---|
| Products | Products, Product Categories, Quote Requests |
| Content | Pages, Blogs, Blog Categories, Case Studies, Forms, Form Submissions |
| Assets | Media, Documents, Site Assets, Folders |
| Site | Users, Redirects, Search Results, Header, Footer, Site Settings, Settings |

Header, Footer, Site Settings and Settings are Globals (one document each). Social Platforms and the
translation collections are hidden from navigation and managed through other screens.

## Brand and site identity

All brand details live in the **Site Settings** Global (Site group), not in code. One deployment
serves one brand.

**Owner:** `src/SiteSettings/config.ts`, `src/SiteSettings/fields/`

| Tab | What it configures |
|---|---|
| Brand | Site name, tagline, site description (fallback meta description), logo (SVG Site Asset), favicon (SVG/PNG/ICO), up to 20 custom label/value fields |
| Contact & Social | Email, phone (with international code), address, up to 20 custom contact fields; social links (platform + absolute http(s) URL, each platform once); newsletter heading and description |
| Legal & Privacy | Legal company name, company registration number, copyright text; Privacy Policy, Cookie Policy and Terms pages; cookie-banner text overrides |
| Integrations | Google Tag Manager container ID and emergency disable switch; Google Translate API key and monthly character limit; SMTP connection; quote notification recipients |
| Language | Public languages and their status, switcher regions, translation usage |

- Social platforms (name + SVG icon for dark backgrounds) are created inline from Social Links. A
  platform name cannot be changed after creation.
- Integration secrets (Translate key, SMTP password) are encrypted with a key derived from
  `PAYLOAD_SECRET` and can never be read back through the API. Only admins can replace or clear them.
  Rotating `PAYLOAD_SECRET` means re-entering them.
- Saving Site Settings refreshes the site layout, sitemaps and translation runtime caches.

The **Settings** Global (Site group) holds listing-page content: the blog hero, blog SEO, article
sharing, the product hero slides, the product category carousel and product SEO. It keeps up to
20 versions. **Owner:** `src/Settings/`

## Products

### Product categories

**Admin:** Product Categories (Products group). **Owner:** `src/collections/ProductCategories/`

- A flat list: categories have no parent, and each product belongs to exactly one category.
  Editors drag categories to set their order.
- Fields: title, description, image (required), slug, SEO.
- A category that is still used by a product (published or draft) cannot be deleted; the error
  lists up to 10 of those products.
- Changing a category slug updates every product in it and creates redirects from the old category
  and product URLs.

### Products

**Admin:** Products (Products group). **Owner:** `src/collections/Products/`

| Tab / area | Fields |
|---|---|
| Overview | Gallery (≥ 1 image), summary (≤ 160 chars), overview text (≤ 1,500 chars; blank-line paragraphs; falls back to the summary), downloadable resources (Documents) |
| Specifications | Groups of label/value rows |
| Details | Up to 8 sections (see below) |
| SEO | Meta title, description and image, each with a generate button |
| Sidebar | Slug (`page` is reserved), category (required), published at, up to 8 related products |

**Sections.** Each section appears in the sticky section navigation on the product page and has a
navigation label (≤ 40 chars), Default or Inverse theme, optional title and description, an anchor
and content blocks. The anchor is generated from the label when left empty, must be unique within
the product and must not be `overview` or `related-products`. Keep anchors stable after
publishing; they are part of shareable URLs.

| Block | Purpose and limits |
|---|---|
| Media Banner | Full-width image or video with title and body; separate mobile media; full-screen, 21:9 or 16:9 |
| Media Carousel | 2–12 slides with captions; 21:9, 16:9 or 4:3 |
| Media Tabs | 2–6 tabs, each with title, description and media |
| Media Accordion | 2–6 items with rich text and media; media on the left or right |
| Media + Text | Title, rich text and media; media on the left or right |
| Custom Code | HTML, CSS and JS rendered in a sandboxed iframe with no access to the page; `{{asset:N}}` inserts an uploaded asset; adjustable height and width |

Video in these blocks plays as **Ambient** (muted loop) or **Player** (with controls).

**Public rules.** A product is public when it is published **and** its published-at date is set
and not in the future. Publishing without a date sets it to now. Moving a published product to a
new slug or category automatically creates a redirect from the old URL.

### Product pages on the website

| URL | Content |
|---|---|
| `/products` | Hero slides (Settings → Product), category carousel, then each category with its latest 4 products |
| `/products/<category>` | 12 products per page, newest first, with pagination and links to other categories |
| `/products/<category>/page/<n>` | Further pages |
| `/products/<category>/<product>` | Gallery, Overview and Specifications, Request a Quote and Download actions, section navigation, sections, and up to 8 related products (hand-picked first, then same category) |

Product listings have no filters. Listing pages are refreshed at least every 10 minutes and
immediately when products, categories or Settings change.

## Quote requests

Visitors send an enquiry from the **Request a Quote** dialog on a product page.

**Admin:** Quote Requests (Products group). **Owner:** `src/collections/QuoteRequests/`,
`src/utilities/quoteRequests/`

- Fields: name, email, company, message (≤ 2,000 chars); the product, its title and slug at
  submission time; status **New / Contacted / Closed**.
- Submissions go only through `POST /api/quote-requests/submit`; the standard create API is closed
  to the public.
- Every submission is checked by **Cloudflare Turnstile** and limited to **5 per visitor IP per
  hour**. The IP is stored only as a salted hash.
- The endpoint refuses all submissions when `TURNSTILE_SECRET_KEY` or `QUOTE_IP_HASH_SALT` is
  missing, and the form shows an "unavailable" message when the Turnstile site key is missing.
- A notification email goes to Site Settings → Integrations → Email Notifications recipients (or
  the contact email when none are set), with Reply-To set to the visitor. A failed email never
  loses the saved request.

Requires a reverse proxy that overwrites `X-Forwarded-For`, so visitors cannot spoof their IP.

## Pages

**Admin:** Pages (Content group). **Owner:** `src/collections/Pages/`, `src/heros/`

- A page has a **hero**, a **content layout** of blocks, and SEO.
- The slug `home` is the site root `/`. Slugs that look like language codes (`fr`, `en-us`) are
  reserved.

**Hero types:** None, Low Impact (text), Medium Impact and High Impact (text + required image or
video), with up to 2 links and a light or dark header theme.

| Block | Purpose |
|---|---|
| Action Card | Title, text, optional image, up to 2 buttons, theme |
| Content | Columns (one third, half, two thirds, full) of rich text with optional links |
| Media | Image or video with caption, aspect ratio and playback mode |
| Archive | Latest public blogs (optionally by category) or a hand-picked list |
| Form Block | Embeds a form built in Forms |

**Legal pages.** The Privacy Policy, Cookie Policy and Terms pages are normal Pages selected in Site
Settings → Legal & Privacy. They are linked in the footer and the cookie banner, are English only,
and are never translated; other language URLs redirect to the English page.

## Blogs

**Admin:** Blogs and Blog Categories (Content group). **Owner:** `src/collections/Blogs/`,
`src/collections/BlogCategories.ts`

- A blog has a hero image, excerpt (≤ 160 chars), rich-text content, category, authors (default:
  the current user), up to 3 related blogs and SEO. Slugs `category` and `page` are reserved.
- Content can embed **Media**, **Key Points**, **Action Card** and **Notice** (info, warning, error,
  success) blocks.
- Like products, a blog is public only when published **and** its published-at date has passed.
- Blog categories are a flat, drag-ordered list with title, description and SEO.

**On the website:**

| URL | Content |
|---|---|
| `/blogs`, `/blogs/page/<n>` | All blogs, 12 per page, newest first; optional hero from Settings → Blog |
| `/blogs/category/<slug>` (+ `/page/<n>`) | Blogs in a category, with the category description |
| `/blogs/<slug>` | Hero, table of contents from headings, content, share links and "More to read" |

- Category tabs start with **All** and show only categories that have visible blogs in the current
  language.
- "More to read" shows 3 blogs: hand-picked first, then the newest in the same category, then the
  newest overall.
- **Sharing** is configured in Settings → Blog → Articles: each platform has a name, an SVG icon
  and a share URL using `{url}` and `{title}` placeholders. Copy link is on by default.

## Case studies

**Admin:** Case Studies (Content group). **Owner:** `src/collections/CaseStudies/`

Case studies use Action Card, Content and Media blocks and are served at `/case-studies/<slug>`.
See [Known gaps](#known-gaps): this feature is only partly connected.

## Forms

**Admin:** Forms and Form Submissions (Content group). **Owner:** official Form Builder plugin,
configured in `src/plugins/index.ts`; validation in `src/plugins/formBuilder/`

- Field types: text, textarea, email, number, select, checkbox, country, state and message.
  Payments and file uploads are off.
- After submission a form shows a confirmation message or redirects. Forms can send emails per
  submission through the site's email settings.
- Add a form to a page with the **Form Block**.
- The server enforces required fields (a required checkbox must be ticked).
- Submissions can be created by anyone and read only in the Admin. Unlike quote requests, form
  submissions have no Turnstile check or rate limit.

## Navigation: Header and Footer

**Owner:** `src/Header/`, `src/Footer/`. Both are Globals in the Site group.

**Header**

- Up to 8 menu items. Each is a **Direct Link**, a **Dropdown**, or **Direct Link + Dropdown**.
- Dropdowns contain 1–12 blocks: **Category Tabs**, **Card Group**, **Link Group** and **Rich
  Card**.
- An optional menu call-to-action button.
- The header includes the language and region switcher (`src/Header/Nav/LanguageSwitcher.tsx`).

**Footer**

- Up to 4 link columns with unique titles and 1–8 links each.
- The footer also shows the logo, site description, social links, contact details, legal links,
  the Cookie settings button and the copyright text; these come from Site Settings.

Links can target Pages, Blogs, Blog Categories or Case Studies, or a custom URL (http(s), a
root-relative path, `#anchor`, `mailto:` or `tel:`).

## Media, Documents and Site Assets

All in the Assets group. Media and Documents can be organised into **Folders**.

| Library | Use | Allowed files |
|---|---|---|
| Media | Images and video used in content | JPEG, PNG, WebP, AVIF, GIF at 1:1, 4:3, 3:2, 16:9, 9:16 or 4:5; MP4 (H.264, AAC/MP3 audio, Fast Start) at 16:9, 9:16, 1:1 or 4:5, ≤ 100 MB, ≤ 10 min |
| Documents | Product downloads | PDF, DOCX, XLSX, PPTX, ≤ 10 MB, no macros |
| Site Assets | Logo, favicon, social and share icons | SVG, PNG, ICO |

**Owner:** `src/collections/Media.ts`, `src/collections/mediaUploadPolicy*.ts`,
`src/collections/Documents/`, `src/collections/SiteAssets.ts`

- **Crop on upload:** an image with an unsupported ratio opens a crop dialog preset to the nearest
  supported ratio. Media also has a focal point.
- **Alt text** is required (5–125 characters) and must describe the image. File-name-like
  (`IMG_1234`, `photo.jpg`) and generic (`image`, `photo`) values are rejected.
- **Document titles** are 3–150 characters and must not be generic or file-name-like.
- **Used in:** every Media, Document and Site Asset shows where it is used. A file that is still
  used by current content cannot be deleted; uses in old versions are listed but do not block
  deletion.
- **Delivery:** only the original file is stored. Responsive image sizes and short-video (≤ 60 s)
  renditions are produced at render time by the delivery provider; Documents and Site Assets use
  their original URLs. See [development.md](development.md#media-delivery-in-development).

## Publishing workflow

**Owner:** collection `versions` configs; jobs in `src/payload.config.ts`

| Content | Drafts & autosave | Scheduled publish | Versions kept |
|---|---|---|---|
| Products, Pages, Blogs, Case Studies | Yes | Yes | 50 per document |
| Settings Global | No | No | 20 |
| Categories, Header, Footer, Site Settings, assets | No | No | — |

- **Live preview** shows drafts at Mobile (375 px), Tablet (768 px) and Desktop (1440 px) widths.
  The Preview button opens the website in draft mode for logged-in users.
- **Scheduled publishing** runs on the jobs queue. Exactly one server process must set
  `JOBS_AUTORUN=true`; otherwise scheduled publishes and translations never run.
- For Products and Blogs, a future **published-at** date also hides published content until that
  time, independently of scheduled publishing.
- Publishing refreshes the affected website pages, listings and sitemaps immediately. Draft saves
  do not.

## SEO, sitemaps, redirects and search

**Owner:** official SEO, Redirects and Search plugins in `src/plugins/index.ts`; `src/search/`;
`src/app/(frontend)/(sitemaps)/`; `src/app/robots.ts`

- **SEO fields** (meta title, description, image) exist on Pages, Blogs, Blog Categories, Case
  Studies, Products, Product Categories, and the blog and product listing pages in Settings. Generate
  buttons fill them from the title, excerpt or summary, and the hero or first gallery image.
- **Metadata:** pages output canonical URLs and, when more than one language is public, `hreflang`
  alternates for translated versions. Drafts and preview are `noindex`.
- **Sitemaps:** `pages-sitemap.xml`, `blogs-sitemap.xml` and `products-sitemap.xml`, with
  per-language entries. `robots.txt` lists them and blocks `/admin/`.
- **Redirects** (Site group): redirect an old path to a Page, Blog, Blog Category, Product, Product
  Category or custom URL. Changes take effect without a rebuild. Product and category slug changes
  create redirects automatically.
- **Search:** `/search?q=` searches public blogs by title, excerpt, slug and meta fields, showing up
  to 12 results. Products are indexed but not shown on the search page.

## Languages and translation

**Owner:** `src/i18n/`, `src/plugins/translation/`, Site Settings → Language

- English is the source language. 17 more languages are available: de, fr, es, it, pt, nl, pl, sv,
  tr, ru, ja, ko, zh, zh-tw, vi, th, id.
- Each language has a status: **Off**, **Translating** (translations are generated but not public)
  or **Live** (public).
- **URLs:** English has no prefix (`/products`); other languages use `/<code>/...`. Visiting `/en/...`
  redirects to the unprefixed URL.
- **Regions** are entries in the language switcher (label, optional group, language). At least one
  English region is required. The site does not detect location or browser language; the URL
  always decides the language.
- When a page is not available in the chosen language, the switcher goes to that language's home
  page with a "not available yet" notice. Missing translations of a page fall back to English.
- **Machine translation** uses Google Cloud Translation. When content is published or a Global is
  saved, a translation job is queued for each Translating or Live language. Unpublishing or
  deleting removes the translations. Secrets, contact numbers, the site name and legal names are
  never translated.
- A monthly character limit (Site Settings → Integrations) caps usage. Requests over the limit wait
  and resume automatically in the next UTC month.
- **Enabling a language does not translate existing content.** An operator must run the backfill
  script; see [deployment.md](deployment.md).

## Cookie consent and analytics

**Owner:** `src/consent/`; GTM template in `docs/analytics/`

- A cookie banner offers **Accept all**, **Reject** and **Settings** for two optional categories,
  **Analytics** and **Marketing**. Necessary cookies are always on. The choice is stored for 180
  days and can be changed from the footer's Cookie settings button.
- Banner text defaults to the site dictionary and can be overridden in Site Settings → Legal &
  Privacy. A link to the Cookie Policy page appears when one is selected.
- Browsers sending **Global Privacy Control** have Marketing forced off.
- **Google Tag Manager** loads only when a valid container ID is set, the emergency switch is off,
  and the visitor has granted at least one optional category. Google Consent Mode v2 defaults to
  denied. Rejecting removes Google Analytics and Ads cookies.
- The site pushes these events to the data layer: `quote_submit`, `form_submit`, `file_download`
  and `contact_click`. Import `docs/analytics/gtm-container-template.json` into GTM to forward them
  to GA4 (replace the `G-XXXXXXXXXX` placeholder first).

## Email

**Owner:** `src/plugins/email/`, Site Settings → Integrations → Email

- Used for quote notifications, form emails and Payload's own emails (such as password reset).
- The SMTP connection is set in Site Settings by an admin, with a **Send test email** button (sends
  to the admin's own address, at most once every 30 seconds).
- When `SMTP_HOST` is set in the environment, the environment supplies the whole connection and the
  Admin fields become read-only.
- Settings are read on every send, so changes apply immediately. Failed emails are logged and never
  block the content write that triggered them.
- For local development, `corepack pnpm mail:up` starts Mailpit; see
  [development.md](development.md#common-commands).

## Users, roles and the Admin

**Owner:** `src/collections/Users/`, `src/access/`, `src/plugins/adminTheme/`

| Capability | Admin | Editor |
|---|---|---|
| Create, edit, publish and delete content, media and Globals | Yes | Yes |
| Read and update other users | Yes | Read only |
| Create or delete users, change roles | Yes | No |
| SMTP, notification settings and integration secrets | Yes | No |

- The first user created on an empty database becomes an admin. New users default to editor.
- **Admin theme** (`src/plugins/adminTheme/`): branding from Site Settings (name, logo, favicon), a
  sidebar Search button for the command palette (⌘K / Ctrl K), and an optional floating layout and
  header account menu. Removing the plugin restores the standard Payload Admin.
- **Dashboard:** site setup checklist (admins, when the name or logo is missing), recent quote
  requests, content activity, quick actions (new product, new blog, upload media), and for admins
  translation and system status (email, translation and job health).

## Known gaps

Current behaviour that differs from what an editor might expect. These are recorded, not fixed.

- **Case studies are partly connected.** There is no listing page; they are not in sitemaps,
  search or the Redirects plugin; the detail page renders the title and blocks but not the Hero
  editors can fill in; and published-at is not set automatically.
- **Newsletter is display-only.** The footer newsletter form is shown when enabled, but its button is
  disabled; there is no subscription backend.
- **Some Site Settings fields are not shown on the website:** tagline, Brand custom fields, Contact
  custom fields and company registration number.
- **Form submissions are unprotected:** no Turnstile or rate limit, unlike quote requests.
- **Redirect help text is stale:** the Redirects `from` field says a rebuild is needed, but
  redirects are read at request time.
