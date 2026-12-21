# Contributing to SOLEN

1. Follow the [quick start](README.md#quick-start) and create a branch from main.
2. Keep changes focused. For catalog changes, keep product IDs stable across the database, demo data and look mappings. Use a new migration for schema changes.
3. Run `pnpm verify`. Check the affected pages at desktop and mobile widths.
4. Open a pull request with the user-visible change, test results, screenshots for visual work and any migration or rollback instructions.

## Browser tests

Start the development server on port 3010 as shown in the README. These scripts use Playwright with Microsoft Edge installed locally.

| Command | Coverage |
| --- | --- |
| `node scripts/check.mjs` | Shopping flow and sizing |
| `node scripts/inspect.mjs` | Style pages and filtering |
| `node scripts/poses.mjs --all` | Pose selection and image decoding |

For new photography and textile maps, follow the [asset guide](docs/maintenance.md). Record provenance and usage rights in the manifest. Keep real customer information and supplier credentials out of fixtures and screenshots.
