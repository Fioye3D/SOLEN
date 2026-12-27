# SOLEN

[Visit the public storefront](https://fioye3d.github.io/SOLEN/)

The GitHub Pages preview loads published products and brands from the public Supabase storefront Edge Function. Database queries run with anonymous permissions. If the service is unavailable, the preview uses a bundled USD catalogue. Shopping bags and preferences stay in the browser. Checkout is simulated. Live commerce requires a merchant account and a commerce-compatible host.

[Women’s wear](https://fioye3d.github.io/SOLEN/womenswear/) includes selected shared styles. The country menu estimates your country via Country.is using your IP address, with browser time zone and locale as fallbacks. A manually selected delivery country takes priority. Automatic estimates are cached in session storage for 30 minutes. The currency follows that country where supported, with a USD fallback. Core shopping labels support English, Spanish, French and Portuguese. Product copy remains in English.

Country and currency data come from [Unicode CLDR](docs/cldr-license.txt) and the public-domain IANA zone table. Conversion uses [ExchangeRate-API](https://www.exchangerate-api.com/). Run `node scripts/market-check.mjs` to test regional pricing on the public preview with Microsoft Edge.

To refresh the static build, run `pnpm build` followed by `node scripts/pages.mjs` with Node 24. Publish the contents of `tools/pages` to the root of the `gh-pages` branch. Changes to `main` alone do not update the preview.

**A multi-brand fashion store with a photographic fitting room.** Start with a complete outfit, select a piece, compare its fit across three poses, then look closely at the fabric under adjustable light.

[Tech stack](#tech-stack) · [Quick start](#quick-start) · [Database](#database) · [Architecture](#architecture) · [Contributing](CONTRIBUTING.md) · [Creative credits](docs/maintenance.md#creative-references)

![SOLEN storefront with collection and studio links](docs/preview/store.jpg)

## Explore the store

The homepage pairs two rotating campaigns with a curated edit, a style guide and shoppable outfits. Use the **+** on a product card to choose a size in its default colour. Open the product for other colours, zoom and fit details. The weekly edit is hand-picked and New in sorts by descending catalogue ID.

![Collection grid with quick add and filters](docs/preview/collection.jpg)

### Storefront checks

With the local server running on port 3010 and Microsoft Edge installed, run `node scripts/storefront.mjs` to check mobile and desktop shopping, filters, bag persistence, zoom and Studio. Run `node scripts/slideshow.mjs` for playback and reduced motion. After changing standalone garment photography, run `node scripts/frames.mjs` to refresh the backdrop colours used around each uncropped image.

| Fitting Studio | Material Lab |
| --- | --- |
| [![Studio with a model and fit controls](docs/preview/studio.jpg)](docs/preview/studio.jpg) | [![Fabric viewer with lighting and zoom controls](docs/preview/fabric.jpg)](docs/preview/fabric.jpg) |
| Select pieces directly, compare colors and save height, size and length. Pin a comparison and save the preview. | Explore SOLEN Designs. Zoom into a textile and rotate the light to see its weave and surface detail. |

Studio loads one complete generated photograph for each alternate outfit colour combination. Original colours support front, stride and back views. Choosing an alternate colour switches to a front view. Reset all colours to return to the other poses. Garment masks are used only to select pieces. Generated images may vary in lighting, detail and fit. The Material Lab only shows SOLEN Designs.

Run `node scripts/check-fits.mjs` to verify the 420 alternate front views against the product palettes and outfit definitions.

The sample catalog includes **112 pieces**, **90 looks** and **270 pose images** across Corporate, Casual, Streetwear, Sport and Experimental. The searchable directory has 182 entries including SOLEN Designs and Unbranded.

> [!IMPORTANT]
> This is a working prototype. Third-party directory entries do not imply stock or retail partnerships. Checkout is simulated. Sizing and recoloring are visual estimates based on generated photographs. Confirm measurements, materials and supplier rights before selling.

## Tech stack

SOLEN uses **TypeScript** for both the web interface and the server. **SQL** defines the database tables and access rules.

| Part | Technology | What it does |
| --- | --- | --- |
| Storefront | React 19 and Next.js 16 | Render pages and interactive shopping controls |
| Styling | Custom CSS and Tailwind CSS 4 | Tailwind loads through PostCSS. Most layout, typography and responsive styling lives in [style.css](app/style.css). |
| Fitting room | HTML Canvas | Draws garment previews and fabric comparisons |
| Interactions | Zustand and GSAP | Manage shopping state and animate transitions |
| Backend | Next.js on Node.js | Serves the catalog API |
| Database | PostgreSQL on Supabase | Stores brands, products and access policies |

## Quick start

Use Node.js 24 and pnpm 11. The repository includes optimized images and a demo catalog. You can run it without a Supabase account.

```sh
git clone https://github.com/Fioye3D/SOLEN.git
cd SOLEN
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1 --port 3010
```

Open [the store](http://127.0.0.1:3010) or jump to [Brands](http://127.0.0.1:3010/brands), [Styles](http://127.0.0.1:3010/styles), [Studio](http://127.0.0.1:3010/studio?look=72) or [Material Lab](http://127.0.0.1:3010/material-lab).

For a production preview, stop the dev server and run `pnpm build` followed by `pnpm start`. The server defaults to port 3000.

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js storefront]
  Browser --> API[GET /api/catalog]
  Next --> Catalog[Server catalog loader]
  API --> Catalog
  Catalog -->|configured| DB[(Supabase Postgres)]
  Catalog -->|no credentials| Demo[Bundled catalog]
  Browser --> Local[Browser storage]
```

| Area | Entry point | Responsibility |
| --- | --- | --- |
| Frontend | [Store](app/store.tsx) · [Looks](app/looks.tsx) | Browsing, wardrobe, bag and checkout demo |
| Studio | [Fitting](app/fitting.tsx) | Canvas previews, textile lighting and image export |
| Backend | [Catalog loader](app/catalog.ts) · [HTTP route](app/api/catalog/route.ts) | Server-side reads and studio compatibility checks |
| Database | [Migration](supabase/migrations/20261219000100_catalog.sql) · [Seed](supabase/seed.sql) | Brands, products, access policies and sample records |
| Assets | [Manifest](public/manifest.json) · [Maintenance](docs/maintenance.md) | Image sources, texture credits and processing instructions |

The frontend and API run in one Next.js application. Saved outfits, preferences and bag contents stay in the browser. A server-capable host is needed to run the API.

## Database

The shared SOLEN project is already seeded. To create a separate development database, run the migration and then the seed linked above in a fresh Supabase SQL editor. Copy [.env.example](.env.example) to `.env.local` and fill in both settings.

| Setting | Value |
| --- | --- |
| `SUPABASE_URL` | Your project's HTTPS URL |
| `SUPABASE_PUBLISHABLE_KEY` | Its publishable API key |

Restart the server and open [GET /api/catalog](http://127.0.0.1:3010/api/catalog). Check that `source` is `supabase`. If either variable is missing, it reads `demo`. The response includes a list of brand names and products with ID, name, brand and USD price.

Row-level security restricts visitors to published rows. The studio uses stable product IDs to match images and variants. A missing ID or failed database request returns HTTP 503. Check the environment, published rows and seed alignment before changing policies.

## Checks

Run `pnpm verify` for linting, asset validation and the production build. See [Contributing](CONTRIBUTING.md) for browser checks and [Security](SECURITY.md) for handling sensitive reports.

## Customer accounts and store management

Open the account icon and sign in with Google or email. Google accounts use the Google profile photo when available. Customers can edit their display name, save delivery addresses, and follow demo order status. Recommendations use recently viewed products, wishlist items and bag contents. Signed-in bags and wishlists sync on page load. Guest items merge into the signed-in bag using the larger quantity for matching variants. Simultaneous edits on two devices can overwrite each other.

Verified operators see **Manage store** in their account. Operator addresses belong in the restricted store_private.operators table, in lowercase. Configure membership through a trusted database administrator. Never use editable profile metadata to assign permissions. The allowlist is intentionally absent from source control.

Apply the migrations in order. The storefront expects a fixed set of 112 product IDs tied to local artwork. Operators can edit those products, group them by collection and add or unlist brands. Blank inventory means untracked. Zero blocks purchases. Counts apply across variants. Demo orders check inventory but never deduct it or generate revenue. The overview reports simulated USD order value and status counts. Customer address books and shopping bags stay private, including from store operators.
