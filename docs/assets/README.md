# Goose Book Asset Index

`docs/assets/` is the canonical source asset directory for Goose Book design,
brand, icon, and illustration files.

Runtime assets live under:

- `public/brand/`
- `public/icons/`
- `public/fonts/`

## Current Source Assets

- `brand/Logo.png` — source logo asset.
- `icons/App Icon.png` — source app icon asset.
- `icons/favicon.png` — source favicon asset.
- `illustrations/` — source illustration assets for README, Reader, GooseHub,
  404, and related brand surfaces.

## OpenArc Mapping

OpenArc prefers this logical structure:

- `brand/` for logos and brand identity assets.
- `icons/` for icon and app-icon source assets.
- `illustrations/` for source illustrations.
- `screenshots/` for UI captures.
- `references/` for inspiration and external references.

Existing source assets have been physically moved into this structure. Keep new
source assets in the matching subdirectory and update runtime copies under
`public/` only when the app needs to serve them directly.
