// Make one small CSS file for each colour theme in src/themes.json.
// A theme only sets tokens. The default look (Mono) is src/tokens.css itself.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Read the theme list.
 * @returns {Record<string, {label: string, accent: number[], glass: number[]}>}
 *   Theme id -> label, accent RGB and glass tint RGB.
 */
export function readThemes() {
  return JSON.parse(readFileSync(join(root, 'src/themes.json'), 'utf8'));
}

/**
 * Build the CSS of each theme.
 * @returns {Record<string, string>} File name in dist/ -> CSS text.
 */
export function buildThemeCss() {
  const files = {};
  for (const [id, { label, accent, glass }] of Object.entries(readThemes())) {
    for (const value of [...accent, ...glass]) {
      if (!Number.isInteger(value) || value < 0 || value > 255) {
        throw new Error(`Theme ${id}: ${value} is not a colour channel (0 to 255)`);
      }
    }
    files[`jellikan-theme-${id}.css`] = [
      `/* Jellikan colour theme: ${label}. Import it after jellikan.css. */`,
      ':root{',
      `--jk-accent-r:${accent[0]};--jk-accent-g:${accent[1]};--jk-accent-b:${accent[2]};`,
      `--jk-glass-r:${glass[0]};--jk-glass-g:${glass[1]};--jk-glass-b:${glass[2]}`,
      '}',
      '',
    ].join('\n');
  }
  return files;
}

// Where the light theme keeps the dark tokens, because text is drawn on a
// picture there. A full page (details, video player) makes the whole
// document dark while it is open, so the top bar and the page agree.
const darkIslands = [
  ':root:has(#itemDetailPage:not(.hide), #videoOsdPage:not(.hide))',
  ':root #slides-container', // Media Bar plugin: text on the slide picture
  // KefinTweaks draws its chart labels in white on a canvas, which CSS
  // cannot change, so the chart cards stay dark.
  ':root .sections.watchlist .stats-chart-card',
];

/**
 * Build the rule that gives the dark tokens back to the dark islands.
 *
 * A token such as --jk-accent is computed where it is declared (on :root),
 * so an island cannot change only the base numbers. It must declare the full
 * token set again. This copies all declarations of tokens.css and bridge.css.
 * @returns {string} One CSS rule.
 */
export function buildDarkIslandCss() {
  const declarations = ['src/tokens.css', 'src/bridge.css']
    .map((file) => readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
    .flatMap((css) => [...css.matchAll(/\{([^}]*)\}/g)].map((match) => match[1].trim()))
    .join('\n');
  return `${darkIslands.join(',\n')} {\ncolor-scheme: dark;\ncolor: var(--jk-text);\n${declarations}\n}\n`;
}
