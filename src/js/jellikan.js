/* Jellikan companion script (optional).
 *
 * The theme works without this file. With it:
 *   - The icon tray in the top bar opens and closes on a click, and stays
 *     open until the next click.
 *   - The details page shows a backdrop as a hero image in the cases where
 *     Jellyfin does not supply one: in the phone layout, and for seasons and
 *     episodes (they get the backdrop of their series). CSS cannot load an
 *     image without the item ID.
 *
 * Load it with a plugin that adds scripts to the web client, for example
 * JavaScript Injector:
 *   import('https://YOUR-SERVER/jellikan/jellikan.js');
 */
(() => {
  const root = document.documentElement;
  if (root.dataset.jkTray) return; // The script is loaded already.
  root.dataset.jkTray = 'closed';

  const TRAY = 'header.MuiAppBar-root > .MuiToolbar-root > .MuiBox-root:not(:has(.MuiAvatar-root))';

  /**
   * Open or close the tray.
   * @param {boolean} open The new state.
   */
  function setOpen(open) {
    root.dataset.jkTray = open ? 'open' : 'closed';
  }

  document.addEventListener('click', (event) => {
    const tray = event.target.closest?.(TRAY);
    // The "more" button is a pseudo-element of the tray box. A click on it
    // has the box itself as its target.
    if (tray && event.target === tray) {
      setOpen(root.dataset.jkTray !== 'open');
    } else if (!tray) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  /**
   * Make the URL of the backdrop image of one item.
   * @param {string} id Item ID.
   * @returns {string} Image URL.
   */
  function backdropUrl(id) {
    return `${location.origin}/Items/${id}/Images/Backdrop/0?maxWidth=1920&quality=80`;
  }

  /**
   * Load an image and report if it exists.
   * @param {string} url Image URL.
   * @returns {Promise<boolean>} True when the image loads.
   */
  function imageExists(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = url;
    });
  }

  /**
   * Find the backdrop for an item: its own image, or the image of its
   * parent (a season or an episode uses the backdrop of its series).
   * @param {string} id Item ID.
   * @returns {Promise<string>} Image URL, or an empty string.
   */
  async function findBackdrop(id) {
    const own = backdropUrl(id);
    if (await imageExists(own)) return own;
    try {
      const client = window.ApiClient;
      const item = await client.getItem(client.getCurrentUserId(), id);
      const parent = item.ParentBackdropItemId || item.SeriesId;
      if (parent && await imageExists(backdropUrl(parent))) return backdropUrl(parent);
    } catch {
      // The web client is not ready, or the item is gone: no backdrop.
    }
    return '';
  }

  /**
   * Publish the backdrop of the item in the address bar to the theme.
   * Sets --jk-item-backdrop and data-jk-backdrop on html when an image
   * exists, and removes them on other pages.
   */
  async function updateBackdrop() {
    const match = location.hash.match(/^#\/details\?(?:.*&)?id=([0-9a-f]{32})/i);
    const id = match ? match[1] : '';
    if (id === root.dataset.jkBackdropItem) return;
    root.dataset.jkBackdropItem = id;
    delete root.dataset.jkBackdrop;
    root.style.removeProperty('--jk-item-backdrop');
    if (!id) return;
    const url = await findBackdrop(id);
    if (!url || root.dataset.jkBackdropItem !== id) return; // None, or the user moved on.
    root.style.setProperty('--jk-item-backdrop', `url("${url}")`);
    root.dataset.jkBackdrop = '';
  }

  window.addEventListener('hashchange', updateBackdrop);
  updateBackdrop();
})();
