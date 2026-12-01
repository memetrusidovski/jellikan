# Architecture

## How Jellyfin loads the theme

Jellyfin 12 puts the server's Custom CSS in a plain `<style>` element, and each
user's own Custom CSS in a second one after it. The browser then fetches any
`@import` in that text. The Jellyfin server never fetches the theme.

The Modern layout is built with MUI. It exposes its palette as CSS variables
with the `jf` prefix (`--jf-palette-*`, `--jf-card-borderRadius`). Jellyfin's
built-in themes are mostly values for these variables.

## Layers of the build

`src/jellikan.css` imports, in cascade order:

1. `vendor/abyss/` — the pinned Abyss base. Shrinks over time.
2. `src/tokens.css` — `--jk-*` tokens. The public API.
3. `src/bridge.css` — maps tokens to `--abyss-*` (temporary) and `--jf-*`.
4. `src/base.css`, then `src/modern/*` — one module for each surface.
5. `src/plugins/*` — one file for each plugin.

`tools/build.mjs` bundles and minifies with Lightning CSS. It moves remote
`@import` rules to the top of the output.

## Outputs

- `dist/jellikan.css` — the theme.
- `dist/jellikan-lite.css` — optional, lower blur.
- `dist/local.css` — optional, from `local/local.css`.
- `dist/jellikan-phosphor.css` — optional icon add-on, made by `tools/icons.mjs`.
- `dist/jellikan.js` — optional script. It only sets `data-jk-*` attributes and
  `--jk-*` variables on `html`; all drawing stays in the CSS, and each feature
  has a CSS-only fallback.

## Replacing a vendored surface

1. Write `src/modern/<surface>.css` with tokens only.
2. Check the surface on desktop and mobile widths.
3. Delete the matching rules in `vendor/abyss/abyss.css` and list them in
   `vendor/abyss/README.md`.

## Upgrading Jellyfin

Selectors can change between Jellyfin versions. After an upgrade, check each
surface and update the compatibility table in the README.
