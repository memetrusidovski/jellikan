// Build each entry in src/ (and local/, when present) into dist/.
// Usage: node tools/build.mjs [--watch]
import { bundleAsync } from 'lightningcss';
import { copyFileSync, existsSync, mkdirSync, readFileSync, watch, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPhosphorCss } from './icons.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const banner = `/*! Jellikan v${version} | MIT | Jellyfin 12.4+ Modern layout */\n`;

// Output name -> entry file. The local entry is optional and is not in git.
const entries = {
  'jellikan.css': 'src/jellikan.css',
  'jellikan-lite.css': 'src/addons/lite.css',
  'local.css': 'local/local.css',
};

const remoteImport = /@import\s+url\(\s*['"]?https?:[^)]*\)[^;]*;/g;

/**
 * Bundle one entry file and write the result to dist/.
 *
 * The bundler can only inline local files. Remote @import rules are removed
 * from each file as it is read and written back at the top of the output,
 * because a browser ignores an @import that comes after a style rule.
 * @param {string} outName File name to write in dist/.
 * @param {string} entry Entry path, relative to the repo root.
 */
async function buildEntry(outName, entry) {
  const filename = join(root, entry);
  if (!existsSync(filename)) return;
  const remotes = new Set();
  const { code } = await bundleAsync({
    filename,
    minify: true,
    resolver: {
      read(path) {
        return readFileSync(path, 'utf8').replace(remoteImport, (rule) => {
          remotes.add(rule);
          return '';
        });
      },
    },
  });
  const imports = [...remotes].map((rule) => `${rule}\n`).join('');
  writeFileSync(join(root, 'dist', outName), banner + imports + code);
  console.log(`${outName}  ${(code.length / 1024).toFixed(1)} KB`);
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

  for (const [outName, entry] of Object.entries(entries)) {
    try {
      await buildEntry(outName, entry);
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
