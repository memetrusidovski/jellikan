// Guardrails for the built theme. Run with: npm test
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
