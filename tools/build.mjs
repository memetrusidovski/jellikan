// Build each entry in src/ (and local/, when present) into dist/.
// Usage: node tools/build.mjs [--watch]
import { bundleAsync } from 'lightningcss';
import { copyFileSync, existsSync, mkdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFontCss } from './fonts.mjs';
import { buildPhosphorCss } from './icons.mjs';
import { buildDarkIslandCss, buildThemeCss } from './themes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const banner = `/*! Jellikan v${version} | MIT | Jellyfin 12.4+ Modern layout */\n`;

// Output name -> entry file. The local entry is optional and is not in git.
const entries = {
  'jellikan.css': 'src/jellikan.css',
  'jellikan-lite.css': 'src/addons/lite.css',
  'jellikan-theme-light.css': 'src/addons/light.css',
  'local.css': 'local/local.css',
};

const remoteImport = /@import\s+url\(\s*['"]?https?:[^)]*\)[^;]*;/g;
// Fonts are served from dist/fonts/ (see tools/fonts.mjs). The vendored base
// loads the same fonts from public CDNs, so those rules are removed here.
const remoteFontImport = /fonts\.googleapis\.com/;
// The vendored base writes white and near-black as literal colours. These
// patches route them through tokens, so the light theme can change them.
// With the default tokens the result is the same colour as before.
const vendorPatches = [
  [/rgba\((?:255, ?255, ?255|245, ?245, ?247), ?([\d.]+)\)/g, 'rgb(var(--jk-ink-channel) / $1)'],
  [/rgba\(245, ?245, ?247\)/g, 'rgb(var(--jk-ink-channel))'],
  [/(\bcolor: ?)(?:white|#fff)\b/g, '$1rgb(var(--jk-ink-channel))'],
  [/(\bcolor: ?)#121212\b(?![0-9a-f])/gi, '$1var(--jk-on-accent)'],
];
const remoteFontFace = /@font-face\s*\{[^}]*url\(\s*['"]?https?:[^}]*\}/g;

/**
 * Bundle one entry file and write the result to dist/.
 *
 * The bundler can only inline local files. Remote @import rules are removed
 * from each file as it is read and written back at the top of the output,
 * because a browser ignores an @import that comes after a style rule.
 * @param {string} outName File name to write in dist/.
 * @param {string} entry Entry path, relative to the repo root.
 * @param {string} [head] CSS to put before the bundled rules.
 * @param {string} [tail] CSS to bundle after the entry file.
 */
async function buildEntry(outName, entry, head = '', tail = '') {
  const filename = join(root, entry);
  if (!existsSync(filename)) return;
  const remotes = new Set();
  const { code } = await bundleAsync({
    filename,
    minify: true,
    resolver: {
      read(path) {
        let css = readFileSync(path, 'utf8') + (path === filename ? tail : '');
        if (path.includes('/vendor/')) {
          for (const [pattern, replacement] of vendorPatches) css = css.replace(pattern, replacement);
        }
        return css
          .replace(remoteFontFace, '')
          .replace(remoteImport, (rule) => {
            if (!remoteFontImport.test(rule)) remotes.add(rule);
            return '';
          });
      },
    },
  });
  const imports = [...remotes].map((rule) => `${rule}\n`).join('');
  writeFileSync(join(root, 'dist', outName), banner + imports + head + code);
  console.log(`${outName}  ${((head.length + code.length) / 1024).toFixed(1)} KB`);
}

/** Build all entries. In watch mode, report an error and continue. */
async function buildAll() {
  mkdirSync(join(root, 'dist'), { recursive: true });
  copyFileSync(join(root, 'src/js/jellikan.js'), join(root, 'dist/jellikan.js'));

  // The icon add-on is generated, not bundled. It is made first, because
  // local/local.css can import it.
  const icons = buildPhosphorCss();
  writeFileSync(join(root, 'dist', 'jellikan-phosphor.css'), banner + icons);
  console.log(`jellikan-phosphor.css  ${(icons.length / 1024).toFixed(1)} KB`);

  const themes = buildThemeCss();
  for (const [outName, css] of Object.entries(themes)) writeFileSync(join(root, 'dist', outName), banner + css);
  console.log(`colour themes  ${Object.keys(themes).length} files`);

  const fonts = buildFontCss();
  for (const [outName, entry] of Object.entries(entries)) {
    try {
      await buildEntry(
        outName,
        entry,
        outName === 'jellikan.css' ? fonts : '',
        outName === 'jellikan-theme-light.css' ? buildDarkIslandCss() : '',
      );
    } catch (error) {
      console.error(`${entry}: ${error.message}`);
      if (!process.argv.includes('--watch')) process.exit(1);
    }
  }
}

await buildAll();

if (process.argv.includes('--watch')) {
  let timer;
  for (const dir of ['src', 'vendor', 'local']) {
    if (!existsSync(join(root, dir))) continue;
    watch(join(root, dir), { recursive: true }, () => {
      // Editors write a file more than once. Wait, then build one time.
      clearTimeout(timer);
      timer = setTimeout(buildAll, 100);
    });
  }
  console.log('Watching src/, vendor/ and local/ ...');
}
