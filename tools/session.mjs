// Shared login for the screenshot tools. Reads the test login from the
// environment (see local/deploy.env).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

export const origin = new URL(process.env.JELLIKAN_URL).origin;
const clientHeader =
  'MediaBrowser Client="Jellikan Shots", Device="shots", DeviceId="jellikan-shots", Version="0.1.0"';

/**
 * Call the Jellyfin API.
 * @param {string} path API path, with the query string.
 * @param {string} [token] Access token. Omit it for the login call.
 * @param {object} [body] JSON body. When present, the call is a POST.
 * @returns {Promise<object>} The parsed JSON reply.
 */
export async function api(path, token, body) {
  const response = await fetch(origin + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: clientHeader + (token ? `, Token="${token}"` : ''),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`${path} -> ${response.status}`);
  return response.json();
}

/**
 * Log in with the test account.
 * @returns {Promise<object>} The login reply (AccessToken, User, ServerId).
 */
export function login() {
  return api('/Users/AuthenticateByName', undefined, {
    Username: process.env.JELLIKAN_TEST_USER,
    Pw: process.env.JELLIKAN_TEST_PASS,
  });
}

/**
 * Open a browser page that is already logged in to the web client.
 * @param {object} auth The login reply.
 * @param {{width: number, height: number}} viewport Window size.
 * @param {boolean} [isMobile] Emulate a touch device.
 * @returns {Promise<{browser: object, page: object}>} Close the browser when done.
 */
export async function openPage(auth, viewport, isMobile = false) {
  // The web client reads its saved login from this localStorage key.
  const credentials = JSON.stringify({
    Servers: [{
      Id: auth.ServerId,
      Name: 'shots',
      ManualAddress: origin,
      LastConnectionMode: 2,
      DateLastAccessed: Date.now(),
      AccessToken: auth.AccessToken,
      UserId: auth.User.Id,
    }],
  });
  const browser = await chromium.launch();
  // Without a locale, the details page throws a RangeError and stops loading.
  // Jellyfin selects its phone layout (.layout-mobile) from the user agent,
  // not from the window width.
  const phone = isMobile ? {
    hasTouch: true,
    deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  } : {};
  const context = await browser.newContext({ viewport, isMobile, locale: 'en-US', ...phone });
  await context.addInitScript((value) => {
    localStorage.setItem('jellyfin_credentials', value);
  }, credentials);
  if (process.env.JELLIKAN_LOCAL) {
    // Preview mode: serve the theme from the local dist/ folder, so a change
    // can be checked before it is deployed to all users.
    await context.route('**/jellikan/*.css', (route) => {
      const name = new URL(route.request().url()).pathname.split('/').pop();
      // JELLIKAN_EXTRA names add-on files to load with the theme, split by commas.
      const extras = name === 'jellikan.css' ? (process.env.JELLIKAN_EXTRA || '').split(',').filter(Boolean) : [];
      const body = [name, ...extras].map((file) => readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8')).join('\n');
      route.fulfill({ contentType: 'text/css', body });
    });
  }
  if (process.env.JELLIKAN_JS) {
    // Load the optional companion script, as a script plugin does.
    // A plugin runs it after the page exists, so wait for the DOM here too.
    const script = readFileSync(new URL('../dist/jellikan.js', import.meta.url), 'utf8');
    await context.addInitScript(`document.addEventListener('DOMContentLoaded', () => {${script}});`);
  }
  return { browser, page: await context.newPage() };
}

/**
 * Go to a web client route and wait until it is drawn.
 * @param {object} page The browser page.
 * @param {string} hash Route, for example "#/home".
 */
export async function visit(page, hash) {
  // Start from a blank page. A change of the hash alone can leave the
  // backdrop of the last item on screen, which a real user does not see.
  await page.goto('about:blank');
  await page.goto(`${origin}/web/index.html${hash}`);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2500);
}
