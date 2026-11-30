# GJX Luna

**GJX Luna is a self-hosted, brand-neutral website and content-management system for companies
that present products, publish content, and collect enquiries.**

One application serves both the public website and the editing Admin. Brand identity — name,
logos, favicon, social links, legal details — lives in **Site Settings**, not in code, so the same
system can power any brand. Content stays in your own database and object storage.

## Highlights

- **Brand-neutral by design** — every brand detail is configured in the Admin; deploy one instance
  per brand without forking code.
- **Product catalogue** — ordered categories, `/products/<category>/<product>` URLs, and product
  pages with specifications, downloadable documents, and configurable sections (media banners,
  carousels, tabs, accordions, media + text, sandboxed custom code).
- **Blog & case studies** — category tabs, per-page SEO, sharing, drafts, and scheduled publishing.
- **Pages & navigation** — block-based page builder, Header and Footer managed as Globals with
  responsive mobile navigation.
- **Media & documents** — governed image/video uploads with folders and reference tracking;
  responsive delivery URLs generated at render time; separate Documents library for downloads.
- **Enquiries** — request-a-quote forms with Cloudflare Turnstile spam protection and email
  notifications (SMTP configurable in the Admin or by environment).
- **International** — multi-language content, region-aware routing, machine-translation backfill,
  and consent-aware Google Tag Manager with a cookie banner.
- **Polished Admin** — Payload Admin with a removable macOS-style theme plugin and command palette.
- **Production ready** — Docker image, Docker Compose + Caddy (automatic HTTPS), versioned releases
  with one-command upgrade and rollback.

## Architecture

```text
Visitor -> CDN / TLS -> Caddy -> Next.js + Payload CMS
                                   |-> MongoDB        (content)
                                   `-> Object storage (media, via S3-compatible adapter; R2 by default)

GitHub Actions -> GHCR image -> Docker Compose
```

| Layer | Technology |
|---|---|
| Content model, Admin, APIs | Payload CMS 4 |
| Website & hosting runtime | Next.js 16, React 19, TypeScript, CSS Modules |
| Database | MongoDB 7 |
| Media storage | Cloudflare R2 (replaceable storage adapter) |
| Deployment | Docker, Docker Compose, Caddy |

## Quick start

Requirements: Node.js `^24.22.3` or `>=26.13.1` (see `engines` in `package.json`), Corepack
(pnpm 9.15.4), and a running MongoDB.

```bash
git clone https://github.com/guojunxuan/gjx-luna.git
cd gjx-luna
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm generate:importmap
cp .env.example .env   # then edit .env as described below
DATABASE_URI=mongodb://127.0.0.1:27017/gjx-luna corepack pnpm dev
```

For a local try-out, edit `.env` before starting:

- Set `PAYLOAD_SECRET` to a random value, for example the output of `openssl rand -hex 32`. Keep it
  stable: it signs sessions and encrypts integration credentials.
- Set `DISABLE_R2_STORAGE=true` to store uploads locally. The `R2_*` variables must still be
  non-empty, but the placeholders are fine while R2 is disabled; real R2 credentials are only
  needed for deployments that use object storage.

- Website: <http://localhost:3000>
- Admin: <http://localhost:3000/admin> — create the first user, then set up your brand in
  **Site Settings**.

> Upgrading from a pre-rename checkout: the default local database name changed to `gjx-luna`.
> Point `DATABASE_URI` at your existing database to keep using it. Integration credentials saved in
> the Admin before the rename must be re-entered.

## Common commands

```bash
corepack pnpm dev                 # Development server
corepack pnpm test:int            # Integration tests (MongoDB required)
corepack pnpm test:e2e:all        # Playwright browser tests
corepack pnpm exec tsc --noEmit   # Type-check
corepack pnpm lint                # ESLint
corepack pnpm build               # Production build
corepack pnpm start               # Run a production build
```

## Documentation

- [Feature reference](docs/features.md) — what each feature does, where it is managed in the Admin, and its code owner
- [Development guide](docs/development.md) — media rules, testing profiles, migrations, styling ownership
- [Deployment](docs/deployment.md) — server setup, environment variables, releases, backups
- [Architecture](docs/architecture/) — design notes and upgrade checklists

## Configuration & security

Copy `.env.example` to `.env`; [`docs/deployment.md`](docs/deployment.md#environment-variables)
documents every variable. Use separate databases, buckets, and credentials per environment, and
never commit `.env`, secrets, or storage keys.
