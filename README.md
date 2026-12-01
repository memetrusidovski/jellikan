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
