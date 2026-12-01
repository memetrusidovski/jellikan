// Take screenshots of the live server with the test login, for visual checks.
// Usage: npm run shots [-- name-filter]
// Needs JELLIKAN_URL, JELLIKAN_TEST_USER and JELLIKAN_TEST_PASS (local/deploy.env).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { api, login, openPage, visit } from './session.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'shots');
const filter = process.argv[2] || '';

/**
 * Get the ID of the first item of one type, or null when there is none.
 * @param {object} auth The login reply.
 * @param {string} type Jellyfin item type, for example "Movie".
 * @returns {Promise<string|null>} The item ID.
 */
async function firstItem(auth, type) {
  const query = `IncludeItemTypes=${type}&Recursive=true&Limit=1&SortBy=DateCreated&SortOrder=Descending`;
  const result = await api(`/Users/${auth.User.Id}/Items?${query}`, auth.AccessToken);
  return result.Items[0]?.Id ?? null;
}

const auth = await login();
const movie = await firstItem(auth, 'Movie');
const series = await firstItem(auth, 'Series');
const season = await firstItem(auth, 'Season');
const episode = await firstItem(auth, 'Episode');
const person = await firstItem(auth, 'Person');
const boxset = await firstItem(auth, 'BoxSet');

const pages = [
  ['home', '#/home'],
  ['search', '#/search?query=dumb'],
  movie && ['details-movie', `#/details?id=${movie}&serverId=${auth.ServerId}`],
  series && ['details-series', `#/details?id=${series}&serverId=${auth.ServerId}`],
  season && ['details-season', `#/details?id=${season}&serverId=${auth.ServerId}`],
  episode && ['details-episode', `#/details?id=${episode}&serverId=${auth.ServerId}`],
  person && ['details-person', `#/details?id=${person}&serverId=${auth.ServerId}`],
  boxset && ['details-boxset', `#/details?id=${boxset}&serverId=${auth.ServerId}`],
].filter(Boolean).filter(([name]) => name.includes(filter));

const sizes = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1024, height: 768 },
  mobile: { width: 390, height: 844 },
};

mkdirSync(outDir, { recursive: true });
for (const [sizeName, viewport] of Object.entries(sizes)) {
  const { browser, page } = await openPage(auth, viewport, sizeName === 'mobile');
  for (const [name, hash] of pages) {
    await visit(page, hash);
    await page.screenshot({ path: join(outDir, `${name}-${sizeName}.png`) });
    // Save the markup. Selectors are written from this, not from guesses.
    for (const [part, selector] of [['header', 'header.MuiAppBar-root'], ['page', '.page:not(.hide)']]) {
      const html = await page.locator(selector).first().evaluate((el) => el.outerHTML).catch(() => '');
      writeFileSync(join(outDir, `${name}-${sizeName}.${part}.html`), html);
    }
    console.log(`${name}-${sizeName}`);
  }
  await browser.close();
}
