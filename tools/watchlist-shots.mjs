// Screenshot each tab of the KefinTweaks Watchlist page.
// Usage: npm run shots:watchlist
// The tab is opened with a click: the plugin fills it only after a click.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { login, openPage, visit } from './session.mjs';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots');
mkdirSync(outDir, { recursive: true });
const auth = await login();
const sizes = { desktop: [{ width: 1440, height: 900 }, false], mobile: [{ width: 390, height: 844 }, true] };

for (const [sizeName, [viewport, isMobile]] of Object.entries(sizes)) {
  const { browser, page } = await openPage(auth, viewport, isMobile);
  await visit(page, '#/home');
  if (isMobile) {
    await visit(page, '#/home?tab=2');
  } else {
    await page.click('#customTabButton_0');
  }
  await page.waitForSelector('.watchlist-tabs', { timeout: 15000 });
  for (const tab of ['watchlist', 'progress', 'history', 'statistics']) {
    await page.click(`.watchlist-tabs button[data-tab="${tab}"]`);
    await page.waitForTimeout(3500);
    await page.screenshot({ path: join(outDir, `watchlist-${tab}-${sizeName}.png`) });
    const html = await page.evaluate((name) => document.querySelector(`.sections.watchlist > [data-tab="${name}"]`)?.outerHTML || '', tab);
    writeFileSync(join(outDir, `watchlist-${tab}-${sizeName}.html`), html);
    console.log(`watchlist-${tab}-${sizeName}`);
  }
  await browser.close();
}
