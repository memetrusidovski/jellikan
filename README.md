# Jellikan

A minimal dark glass theme for Jellyfin **12.4+** (Modern layout), with support
for Jellyfin Enhanced and Media Bar. Plain CSS, one import.

Jellikan starts from [Abyss](https://github.com/AumGupta/abyss-jellyfin) (MIT)
and replaces it one surface at a time with token-driven modules.

> Status: early. The build is Abyss plus the Jellikan token layer.

## Install

Serve `dist/` from your own web server (see below), then paste this into
**Dashboard → General → Custom CSS**:

```css
@import url("https://YOUR-SERVER/jellikan/jellikan.css");
```

## Customise

Set tokens after the import. The full list is in `src/tokens.css`.

```css
:root {
    --jk-accent-r: 120; --jk-accent-g: 170; --jk-accent-b: 255;
    --jk-radius: 8px;
}
```

For slow devices, also import `jellikan-lite.css`.

### Colour themes

The default look is neutral (Mono). To change the colour, import one theme
file after the theme:

```css
@import url("https://YOUR-SERVER/jellikan/jellikan.css");
@import url("https://YOUR-SERVER/jellikan/jellikan-theme-ocean.css");
```

| File | Colour |
|---|---|
| `jellikan-theme-ocean.css` | Blue |
| `jellikan-theme-amethyst.css` | Purple |
| `jellikan-theme-rose.css` | Pink |
| `jellikan-theme-ember.css` | Orange |
| `jellikan-theme-forest.css` | Green |

A theme sets the accent and the tint of the glass. To add one, add an entry to
`src/themes.json` and build.

### Light theme

Import `jellikan-theme-light.css` after the theme, in the same way as a colour
theme. Pages that draw text on a picture stay dark: the details page, the
video player, the Media Bar slides and the Watchlist charts. Do not combine
the light theme with a colour theme; the colour themes are made for the dark
look.

### A colour for each user

Each user can select their own colour. In **Settings → Display → Custom CSS
code**, paste one theme import, or set the tokens directly:

```css
@import url("https://YOUR-SERVER/jellikan/jellikan-theme-rose.css");
```

```css
:root { --jk-accent-r: 255; --jk-accent-g: 210; --jk-accent-b: 90; }
```

Jellyfin loads the user's CSS after the server's CSS, so the user's colour
wins. Jellyfin saves this setting for each browser or app, not for the account.

Keep **Settings → Display → Theme** on **Dark**. The vendored base only
applies to Jellyfin's Dark theme.

### Phosphor icons (optional)

Import `jellikan-phosphor.css` after the theme to draw
[Phosphor](https://phosphoricons.com) icons (MIT) in place of Material icons.
The map is `src/addons/phosphor-map.json`. An icon that is not in the map stays
a Material icon. Icons that a plugin writes as text (for example the Jellyfin
Enhanced bookmark button) cannot be replaced with CSS. Run `npm run icons:scan`
to list the icons your server draws.

### Companion script (optional)

The theme is CSS only. `jellikan.js` adds two things that CSS cannot do:

- The icon tray in the top bar opens and closes on a click. Without the
  script it opens on hover, on a tap, and on keyboard focus.
- On a phone, the details page shows the item backdrop as a hero image.

Load it with a script plugin, for example JavaScript Injector:

```js
import('https://YOUR-SERVER/jellikan/jellikan.js');
```

### Fonts

The theme serves its own fonts from the `fonts/` folder next to
`jellikan.css`, so copy that folder too. It loads nothing from another host.

## Develop

```sh
npm install
npm run watch     # rebuild dist/ on change
npm run serve     # http://localhost:8787/jellikan.css, for this machine only
npm test          # build + guardrails
npm run deploy    # test, then copy dist/ to your server
```

To try a change without touching other users, put
`@import url("http://localhost:8787/jellikan.css");` in **Settings → Display →
Custom CSS** in your own browser.

## Host it on the Jellyfin machine

The browser loads the theme, not Jellyfin. If your server uses HTTPS, the
theme must use HTTPS too, so serve it from the same nginx:

1. Copy `tools/server-setup.sh` to the server and run it once with `sudo`.
2. Create `local/deploy.env` with `JELLIKAN_HOST`, `JELLIKAN_DIR`, `JELLIKAN_URL`.
3. Run `npm run deploy` after each change.

Personal rules for one server (for example, hidden libraries) go in
`local/local.css`. That folder is not in git. It builds to `dist/local.css`.

## Compatibility

| Jellyfin | Layout | Status |
|---|---|---|
| 12.4.x | Modern | Target |
| 12.4.x | Legacy | Not supported |

## License

MIT. Includes Abyss, MIT, © Om Gupta.

The build also copies these fonts into `dist/fonts/`: Google Sans (SIL Open
Font License 1.1) and Material Icons Round (Apache License 2.0).
