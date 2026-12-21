# SOLEN · Form / Light

Local Next.js storefront with a photographic fitting room, a Material Lab and a simulated checkout. No payment credentials or image service keys are needed. No customer data leaves the local demo through an order or newsletter endpoint.

## Run locally

Use Node 24 and pnpm 11. The optimized images are already in public. No image processing is needed to run the store.

The Next.js frontend and backend share one server. GET /api/catalog returns the brand directory and product records. Without credentials it serves the bundled demo. For a new Supabase instance, run supabase/migrations/20261219000100_catalog.sql followed by supabase/seed.sql in the SQL editor. Copy .env.example to .env.local and set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Never use an admin key. Restart after configuration. The existing SOLEN database is already seeded. Public roles can only read published records. The studio needs a complete sequence of product IDs matching app/data.ts. Update the seed and the local fallback together. Other brands are directory entries pending supplier access.

```powershell
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1 --port 3010
```

Visit [SOLEN](http://127.0.0.1:3010), [Shop by style](http://127.0.0.1:3010/styles) or the [Studio](http://127.0.0.1:3010/studio). Use pnpm build and pnpm start for a local production preview. Publication is separate.

## Using the Studio

Pick a look in the gallery, click a garment marker or name and adjust size, length or color. Use the pose thumbnails to examine a front view, a walking pose and a back view. Pin the left half to compare against a different setting. Download includes the selected pose, body profile and garment variants. Browser storage retains preferences, looks, recent items, favorites and bag. Changing browser profiles or clearing site data resets them.

The models are original AI fashion illustrations. Their styling is fixed per ensemble. Height changes the depicted proportions and width changes the silhouette relative to each source model. Size and length are regional image adjustments. There are no body scans, pattern measurements, garment physics or guaranteed size recommendations. The provisional UK womenswear mapping must be approved and replaced with product-specific size charts before sale. Colors may spill into nearby fabric, and alternate views may vary in construction or appearance.

## Editing the shop

- Append a row in app/data.ts with name, USD price, slot, textile, color list and description. The index is the stored ID. Keep existing order stable. Add colors and sizing conventions there.
- Add the product ID to an outfit in app/looks.tsx. The first item is the lead product. Each group uses zero-based look indices. Update categories, style thumbnails and the gallery order for an editorial change.
- Provide matching 3-column by 3-row portrait contact sheets in assets-source, numbered from zero. Use looks-N.png for the front, turn-N.png for walking and back-N.png for rear. Update the batch count in scripts/photos.mjs if adding sheets. All three sheets must have the same order. Confirm the extracted cells and marker positions in app/fitting.tsx. The filename numbers in public/looks start at 01.
- Run pnpm photos to crop and compress new sheets and regenerate public/poses.json. Run pnpm optimize for other PNG originals. Run pnpm manifest then pnpm validate to refresh and check asset records. pnpm download attempts the public Poly Haven texture refresh. Review unavailable entries and compare downloaded maps before replacing sample mappings.
- app/store.tsx owns the local shopping flows. app/fitting.tsx renders the photo previews and fabric views. The Lab uses diffuse, normal and roughness maps. Nylon and canvas use clearly disclosed substitute samples. Product details are concept data. Confirm photos, textile samples, pricing, inventory, production measurements, licenses and care before commercial launch.

## Tests

Use pnpm lint, pnpm exec tsc --noEmit and pnpm build. With the dev server on port 3010, run node scripts/check.mjs for commerce and sizing, node scripts/inspect.mjs for styles and filtering, and node scripts/poses.mjs --all for pose selection and image decoding. These use installed Microsoft Edge in headless mode. Browser screenshots go into docs.

## Creative references

The styling research used Pinterest's [summer report](https://newsroom.pinterest.com/news/summer-trend-report-2026/), [men’s trend report](https://newsroom.pinterest.com/en-us/news/men-trend-report-2026/) and [palette](https://newsroom.pinterest.com/news/from-cool-blue-to-persimmon-meet-the-2026-pinterest-palette/). All campaign visuals were generated for the concept. No Pinterest photos were copied. Texture credits and source links are in public/manifest.json.

