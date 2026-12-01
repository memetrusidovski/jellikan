// Copy the theme fonts into dist/fonts/ and make their @font-face rules.
// The theme then loads no file from another host.
//   Google Sans (OFL-1.1), from @fontsource-variable/google-sans
//   Material Icons Round (Apache-2.0), from material-icons
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sans = join(root, 'node_modules/@fontsource-variable/google-sans');
const icons = join(root, 'node_modules/material-icons/iconfont/material-icons-round.woff2');

/**
 * Copy the font files and build the @font-face rules.
 *
 * Each language subset is one file with a unicode-range, so a browser only
 * downloads the subsets that a page uses.
 * @returns {string} CSS text. The URLs are relative to the theme file.
 */
export function buildFontCss() {
  const outDir = join(root, 'dist/fonts');
  mkdirSync(outDir, { recursive: true });

  let css = '';
  for (const sheet of ['wght.css', 'wght-italic.css']) {
    css += readFileSync(join(sans, sheet), 'utf8')
      .replace(/\/\*[^*]*\*\//g, '')
      // The vendored base asks for the family by its plain name.
      .replaceAll("'Google Sans Variable'", "'Google Sans'")
      .replace(/url\(\.\/files\/([^)]+)\)/g, (_, file) => {
        copyFileSync(join(sans, 'files', file), join(outDir, file));
        return `url(fonts/${file})`;
      })
      .replace(/\s+/g, ' ');
  }

  copyFileSync(icons, join(outDir, basename(icons)));
  css += " @font-face { font-family: 'Material Icons Round'; font-style: normal; font-weight: 400;"
    + ` font-display: block; src: url(fonts/${basename(icons)}) format('woff2'); }`;
  return `${css.trim()}\n`;
}
