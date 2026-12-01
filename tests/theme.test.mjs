// Guardrails for the built theme. Run with: npm test
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('..', import.meta.url).pathname;
const dist = readFileSync(join(root, 'dist/jellikan.css'), 'utf8');

/**
 * Read all Jellikan-owned source files (not the vendored base).
 * @returns {{file: string, css: string}[]} One entry for each CSS file in src/.
 */
function readOwnSources() {
  return readdirSync(join(root, 'src'), { recursive: true })
    .filter((file) => file.endsWith('.css'))
    .map((file) => ({ file, css: readFileSync(join(root, 'src', file), 'utf8') }));
}

test('build has no generated Emotion class names', () => {
  // Names such as .css-1a2b3c change with each Jellyfin build.
  assert.doesNotMatch(dist, /\.css-[a-z0-9]{5,}/i);
});

test('build sets the Jellyfin 12 palette variables', () => {
  for (const name of [
    '--jf-palette-primary-main',
    '--jf-palette-primary-mainChannel',
    '--jf-palette-AppBar-defaultBg',
    '--jf-card-borderRadius',
  ]) {
    assert.ok(dist.includes(`${name}:`), `${name} is missing`);
  }
});

test('build has no cascade layers', () => {
  // Jellyfin CSS has no layers, so layered rules here would always lose.
  assert.doesNotMatch(dist, /@layer\b/);
});

test('remote imports stay at the top of the build', () => {
  const lastImport = dist.lastIndexOf('@import');
  const firstRule = dist.indexOf('{');
  assert.ok(lastImport < firstRule, 'an @import after a rule is ignored by browsers');
});

test('own sources do not use a global reset', () => {
  for (const { file, css } of readOwnSources()) {
    assert.doesNotMatch(css, /(^|[},])\s*\*\s*\{/m, `${file} styles the bare * selector`);
  }
});

test('own sources stay inside the !important budget', () => {
  // The vendored base is excluded. Raise the budget only with a reason.
  // 40: most uses beat an !important in the vendored base or an inline style
  // of a plugin. Lower it when vendored rules are deleted.
  const budget = 40;
  const count = readOwnSources()
    .reduce((sum, { css }) => sum + (css.match(/!important/g) || []).length, 0);
  assert.ok(count <= budget, `${count} uses of !important, budget is ${budget}`);
});

test('icon add-on covers each entry of the map one time', () => {
  const map = JSON.parse(readFileSync(join(root, 'src/addons/phosphor-map.json'), 'utf8'));
  const css = readFileSync(join(root, 'dist/jellikan-phosphor.css'), 'utf8');
  for (const id of Object.keys(map.mui)) assert.ok(css.includes(`[data-testid="${id}"]`), `${id} is missing`);
  for (const name of Object.keys(map.font)) assert.ok(css.includes(`.material-icons.${name}`), `${name} is missing`);
});

test('each colour theme is built and keeps text on the accent readable', () => {
  const themes = JSON.parse(readFileSync(join(root, 'src/themes.json'), 'utf8'));
  // Relative luminance of an sRGB colour (WCAG 2).
  const luminance = (rgb) => rgb
    .map((value) => value / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  // --jk-on-accent is --jk-gray-900 (#121214). Buttons draw it on the accent.
  const onAccent = luminance([18, 18, 20]);
  for (const [id, { accent }] of Object.entries(themes)) {
    const css = readFileSync(join(root, `dist/jellikan-theme-${id}.css`), 'utf8');
    assert.ok(css.includes(`--jk-accent-r:${accent[0]};`), `${id} does not set the accent`);
    const ratio = (luminance(accent) + 0.05) / (onAccent + 0.05);
    assert.ok(ratio >= 4.5, `${id}: contrast on the accent is ${ratio.toFixed(2)}, need 4.5`);
  }
});

test('build loads nothing from another host', () => {
  // Fonts are served with the theme. A public CDN would see each visitor.
  assert.doesNotMatch(dist, /url\(\s*['"]?(https?:)?\/\//);
  const files = [...dist.matchAll(/url\((fonts\/[^)]+)\)/g)].map((match) => match[1]);
  assert.ok(files.length > 0, 'no font files are referenced');
  for (const file of files) assert.ok(existsSync(join(root, 'dist', file)), `${file} is missing`);
});

test('light theme gives the dark islands the full dark token set', () => {
  const light = readFileSync(join(root, 'dist/jellikan-theme-light.css'), 'utf8');
  assert.match(light, /color-scheme:light/);
  const island = light.slice(light.indexOf('#itemDetailPage'));
  // An island that misses a derived token would mix light and dark colours.
  for (const name of ['--jk-ink-channel', '--jk-accent', '--abyss-accent', '--jf-palette-text-primary']) {
    assert.ok(island.includes(`${name}:`), `${name} is not set again for the islands`);
  }
});
