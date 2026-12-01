// Make the Phosphor add-on: CSS that draws Phosphor icons in place of the
// Material icons of the web client. The map is src/addons/phosphor-map.json.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'node_modules/@phosphor-icons/core/assets');

/**
 * Read one Phosphor icon and return it as a CSS url() value.
 * @param {string} spec Icon name, with an optional weight: "heart" or "heart:fill".
 * @returns {string} A url() with the SVG as a data URI.
 */
function iconUrl(spec) {
  const [name, weight = 'regular'] = spec.split(':');
  const file = join(assets, weight, weight === 'regular' ? `${name}.svg` : `${name}-${weight}.svg`);
  if (!existsSync(file)) throw new Error(`Phosphor has no icon "${spec}"`);
  const svg = readFileSync(file, 'utf8').trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Build the add-on stylesheet.
 *
 * Each icon is drawn as a mask: the element is filled with the text colour and
 * the Phosphor shape cuts it out. The icon therefore keeps the colour and size
 * that Jellyfin gives it. An icon that is not in the map stays a Material icon.
 * @returns {string} CSS text.
 */
export function buildPhosphorCss() {
  const map = JSON.parse(readFileSync(join(root, 'src/addons/phosphor-map.json'), 'utf8'));
  const muiSelector = (id) => `.MuiSvgIcon-root[data-testid="${id}"]`;
  const fontSelector = (name) => `.material-icons.${name}`;

  // Group selectors by icon, so each SVG is in the file one time only.
  const byIcon = new Map();
  const add = (spec, selector) => byIcon.set(spec, [...(byIcon.get(spec) || []), selector]);
  for (const [id, spec] of Object.entries(map.mui)) add(spec, muiSelector(id));
  for (const [name, spec] of Object.entries(map.font)) add(spec, fontSelector(name));

  const mui = Object.keys(map.mui).map(muiSelector);
  const font = Object.keys(map.font).map(fontSelector);
  const mask = 'background:currentColor;mask:var(--jk-icon) center/contain no-repeat;-webkit-mask:var(--jk-icon) center/contain no-repeat';

  return [
    '/* Phosphor Icons (MIT), https://phosphoricons.com. Made by tools/icons.mjs. */',
    ...[...byIcon].map(([spec, selectors]) => `${selectors.join(',')}{--jk-icon:${iconUrl(spec)}}`),
    // Modern layout: hide the Material shape inside the SVG, paint the SVG box.
    `${mui.join(',')}{${mask}}`,
    `:is(${mui.join(',')})>*{display:none}`,
    // Font icons: replace the glyph with an empty box of the same size.
    `:is(${font.join(',')})::before{content:"";display:block;width:1em;height:1em;${mask}}`,
  ].join('\n');
}
