/* Feder4Web service worker. Generated at build time from sw/sw.template.js.
 *
 * - The app shell is cached cache-first under a versioned name.
 * - Only caches whose name starts with "feder4web-" belong to this app. Other apps on the
 *   same domain share Cache Storage, so we never touch theirs.
 * - User data lives in IndexedDB and is never cached here. Requests that are not part of the
 *   app shell go straight to the network.
 * - A new version waits until the page asks it to take over (update toast), so open
 *   documents are saved before the reload.
 */
const VERSION = '__VERSION__';
const PREFIX = 'feder4web-';
// Scope-specific so two Feder4Web copies in different folders do not delete each other's cache.
const CACHE = `${PREFIX}${new URL(self.registration.scope).pathname}-${VERSION}`;
const SCOPE_TAG = `${PREFIX}${new URL(self.registration.scope).pathname}-`;
const SHELL = __PRECACHE__.map((path) => new URL(path, self.registration.scope).href);
const INDEX = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith(SCOPE_TAG) && name !== CACHE).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_VERSION') event.ports[0]?.postMessage(VERSION);
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Every navigation inside the scope opens the app shell, online or offline.
    event.respondWith(
      caches.open(CACHE).then(async (cache) => (await cache.match(INDEX)) || fetch(request)),
    );
    return;
  }

  const href = url.origin + url.pathname;
  if (!SHELL.includes(href)) return; // not ours to cache: network as usual
  event.respondWith(
    caches.open(CACHE).then(async (cache) => (await cache.match(href)) || fetch(request)),
  );
});
