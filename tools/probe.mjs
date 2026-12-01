// Screenshot one part of one page at several widths. For layout work.
// Usage: npm run probe -- '<hash>' '<css selector>' <width> [width ...]
// Example: npm run probe -- '#/home' 'header.MuiAppBar-root' 1440 1024 800
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { login, openPage, visit } from './session.mjs';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots');
const [hash, selector, ...widths] = process.argv.slice(2);

mkdirSync(outDir, { recursive: true });
const auth = await login();
for (const width of widths.map(Number)) {
  const { browser, page } = await openPage(auth, { width, height: 800 });
  await visit(page, hash);
  const path = join(outDir, `probe-${width}.png`);
  await page.locator(selector).first().screenshot({ path });
  console.log(path);
  await browser.close();
}
