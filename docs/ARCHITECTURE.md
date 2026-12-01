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
- `dist/jellikan-theme-<id>.css` — optional colour themes, made by
  `tools/themes.mjs` from `src/themes.json`. A theme sets tokens only.
- `dist/jellikan-theme-light.css` — optional light theme, from
  `src/addons/light.css`.
- `dist/fonts/` — the font files, copied from npm packages by
  `tools/fonts.mjs`. The `@font-face` rules go at the top of `jellikan.css`.
- `dist/jellikan-phosphor.css` — optional icon add-on, made by `tools/icons.mjs`.
- `dist/jellikan.js` — optional script. It only sets `data-jk-*` attributes and
  `--jk-*` variables on `html`; all drawing stays in the CSS, and each feature
  has a CSS-only fallback.

## Build-time changes to the vendored base

`vendor/` is never edited. `tools/build.mjs` changes the vendored text as it
reads it:

- It removes the rules that load fonts from public CDNs.
- It replaces literal white and near-black colours with the `--jk-ink-channel`
  and `--jk-on-accent` tokens. With the default tokens the colours are the
  same as before.

## Light theme and dark islands

The light theme sets tokens on `:root`. Some places draw text on a picture,
or on a canvas that CSS cannot reach. They keep the dark tokens: these are
the "dark islands", listed in `tools/themes.mjs`.

A token such as `--jk-accent` is computed where it is declared. An island can
therefore not change only the base numbers. The build copies all declarations
of `tokens.css` and `bridge.css` into one rule for the islands.

## Replacing a vendored surface

1. Write `src/modern/<surface>.css` with tokens only.
2. Check the surface on desktop and mobile widths.
3. Delete the matching rules in `vendor/abyss/abyss.css` and list them in
   `vendor/abyss/README.md`.

## Upgrading Jellyfin

Selectors can change between Jellyfin versions. After an upgrade, check each
surface and update the compatibility table in the README.
