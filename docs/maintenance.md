# Store maintenance and creative credits

## Using the Studio

Pick a look in the gallery, click a garment or its name and adjust size, length or color. Use the pose thumbnails to examine a front view, a walking pose and a back view. Pin the left half to compare against a different setting. Download includes the selected pose, body profile and garment variants. Browser storage retains preferences, looks, recent items, favorites and bag. Changing browser profiles or clearing site data resets them.

The models are original AI fashion illustrations. Their styling is fixed per ensemble. The original pose is preserved. Height and garment measurements are profile and order preferences. Sizes are compared against the usual size. Each visible piece has a separate color preview. There are no body scans, pattern measurements, garment physics or guaranteed size recommendations. The provisional UK womenswear mapping must be approved and replaced with product-specific size charts before sale. Colors may spill into nearby fabric, and alternate views may vary in construction or appearance.

## Garment masks

Every public/looks WebP has a matching grayscale PNG in public/masks. The masks were initialized locally with [SegFormer clothes](https://huggingface.co/Xenova/segformer_b2_clothes) and refined per outfit. No inference or external image uploads happen in the browser. Use the source image dimensions and hard grayscale values 64, 128 and 192 for the first, second and third garment. Zero leaves the original pixels alone. For looks 23, 24, 84 and 85 the second mask identifies the bottom of a single two-piece product. Hidden pieces may have no visible pixels. Review new photos in all three views before release.

The first swatch always restores the photographed layer. The Studio composes separate prepared WebP garment variants over the existing photograph. Other colors are digital samples derived from the photograph, not supplier photographs. Run `node --experimental-strip-types scripts/variants.mjs` on Node 24 to regenerate public/variants after replacing a source or mask. Append a look number to generate just that look. The generator refines boundaries and includes manual registration for the three cape poses in look 73. Update that registration if replacing the photos. Keep the overlay dimensions and position identical to the corresponding WebP photo. Check the garment hem, cuffs, collar and edges manually after changing the images. Run `node --experimental-strip-types scripts/validate-variants.mjs` to check all overlays against the selection maps.

The Material Lab is limited to pieces with the SOLEN Designs brand in the catalog. Other product pages retain fabric information and fitting previews.

## Brand directory

The brands table supplies names. app/directory.json maps names to site icons and selected external links. Brand site icons in public/brands were retrieved through the Google favicon service for the corresponding domains. They identify external brands and remain subject to their owners’ rights. Use initials when no suitable mark is available. Review domain ownership, target country and permission to use assets before launch. Featured collections link to external stores. These links do not populate SOLEN inventory. Run node scripts/catalog-check.mjs against the local server to exercise these pages, the material restriction and the black shirt preview.

Run node scripts/layers.mjs with the site running on port 3010 to check click selection, color isolation and reset. The script refreshes the Studio screenshot.

## Editing the shop

- Append a row in app/data.ts with name, USD price, slot, textile, color list and description. The index is the stored ID. Keep existing order stable. Add colors and sizing conventions there.
- Add the product ID to an outfit in app/looks.tsx. The first item is the lead product. Each group uses zero-based look indices. Update categories, style thumbnails and the gallery order for an editorial change.
- Provide matching 3-column by 3-row portrait contact sheets in assets-source, numbered from zero. Use looks-N.png for the front, turn-N.png for walking and back-N.png for rear. Update the batch count in scripts/photos.mjs if adding sheets. All three sheets must have the same order. Confirm the extracted cells and mask alignment in app/fitting.tsx. The filename numbers in public/looks start at 01.
- Run pnpm photos to crop and compress new sheets and regenerate public/poses.json. Run pnpm optimize for other PNG originals. Run pnpm manifest then pnpm validate to refresh and check asset records. pnpm download attempts the public Poly Haven texture refresh. Review unavailable entries and compare downloaded maps before replacing sample mappings.
- app/store.tsx owns the local shopping flows. app/fitting.tsx renders the photo previews and fabric views. The Lab uses diffuse, normal and roughness maps. Nylon and canvas use clearly disclosed substitute samples. Product details are concept data. Confirm photos, textile samples, pricing, inventory, production measurements, licenses and care before commercial launch.

## Tests

Use pnpm lint, pnpm exec tsc --noEmit and pnpm build. With the dev server on port 3010, run node scripts/check.mjs for commerce and sizing, node scripts/inspect.mjs for styles and filtering, and node scripts/poses.mjs --all for pose selection and image decoding. These use installed Microsoft Edge in headless mode. Browser screenshots go into docs.

## Creative references

The styling research used Pinterest's [summer report](https://newsroom.pinterest.com/news/summer-trend-report-2026/), [men’s trend report](https://newsroom.pinterest.com/en-us/news/men-trend-report-2026/) and [palette](https://newsroom.pinterest.com/news/from-cool-blue-to-persimmon-meet-the-2026-pinterest-palette/). All campaign visuals were generated for the concept. No Pinterest photos were copied. Texture credits and source links are in public/manifest.json.
## Individual product images

The product gallery starts with the item alone. Color changes keep the active view. The original campaign slides use top-aligned framing to leave space for the navigation.

To rebuild the catalog imagery with Node 24, run these in order.

```sh
node --experimental-strip-types scripts/pieces.mjs --extract
node scripts/enhance.cjs
node --experimental-strip-types scripts/pieces.mjs
```

The larger images use 2× Lanczos resampling with sharpening. The standalone product images and alternate colors are digital illustrations. Verify the designs and shades against physical samples before sale. Run node scripts/framing.mjs with the server on port 3010 to check the carousel, product color selection and collection image loading.

## Optional ASOS directory links

With Node 24, use `node scripts/asos.mjs export.json` to stage an existing Apify dataset in ignored asos-review.json. Review links, permissions and brand names. Only exact case-insensitive matches to existing directory brands appear. Run `node scripts/asos.mjs asos-review.json --publish-links` to replace app/asos.json for the next build. No SOLEN stock, checkout or Lab entries are created.

A live run can incur subscription and usage fees. Check the [Actor pricing](https://apify.com/epctex/asos-scraper) and scripts/asos-input.json first. Only after approving costs, configure APIFY_TOKEN in .env.local and use `node scripts/asos.mjs --run-paid`. Check run history after a timeout before retrying. No runs are scheduled.
