// List the icons that the web client draws, so the Phosphor map can cover them.
// Usage: npm run icons:scan
// Prints MUI icon IDs (data-testid) and Material font icon names, with counts.
import { api, login, openPage, visit } from './session.mjs';

const auth = await login();
const views = await api(`/Users/${auth.User.Id}/Views`, auth.AccessToken);
const pick = async (type) => {
  const query = `IncludeItemTypes=${type}&Recursive=true&Limit=1`;
  const result = await api(`/Users/${auth.User.Id}/Items?${query}`, auth.AccessToken);
  return result.Items[0]?.Id;
};
const server = `&serverId=${auth.ServerId}`;
const routes = [
  '#/home',
  '#/home?tab=1',
  '#/search',
  '#/mypreferencesmenu',
  '#/mypreferencesdisplay',
  '#/mypreferenceshome',
  '#/mypreferencesplayback',
  '#/userprofile',
  '#/queue',
  ...views.Items.map((view) => {
    const route = { movies: 'movies', tvshows: 'tv', music: 'music', books: 'books' }[view.CollectionType] || 'list';
    return `#/${route}?topParentId=${view.Id}&parentId=${view.Id}&collectionType=${view.CollectionType}`;
  }),
  ...(await Promise.all(['Movie', 'Series', 'Season', 'Episode', 'Person', 'BoxSet'].map(pick)))
    .filter(Boolean).map((id) => `#/details?id=${id}${server}`),
];

const mui = new Map();
const font = new Map();
for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const { browser, page } = await openPage(auth, viewport, viewport.width < 600);
  for (const route of routes) {
    await visit(page, route);
    const found = await page.evaluate(() => ({
      mui: [...document.querySelectorAll('svg[data-testid$="Icon"]')].map((el) => el.dataset.testid),
      // The icon name is a second class, or (for some plugins) the text.
      font: [...document.querySelectorAll('.material-icons')].map((el) =>
        [...el.classList].filter((name) => /^[a-z0-9_]+$/.test(name) && name !== 'material-icons'
          && getComputedStyle(el, '::before').content !== 'none').join(' ') || `text:${el.textContent.trim()}`),
    }));
    for (const id of found.mui) mui.set(id, (mui.get(id) || 0) + 1);
    for (const name of found.font) font.set(name, (font.get(name) || 0) + 1);
  }
  await browser.close();
}
const sorted = (map) => [...map].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${count}`).join('\n');
console.log(`# MUI\n${sorted(mui)}\n# FONT\n${sorted(font)}`);
