/* AUXBOT service worker: caches the app shell so it opens instantly and can be installed.
   Music, login and API requests always go to the network. */
const CACHE = 'auxbot-shell-v2';
const SHELL = ['./', 'index.html', 'config.js', 'catalog.js', 'privacy.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // never touch music/API/login traffic
  // Network first so updates show up; fall back to the cached shell when offline.
  e.respondWith(
    fetch(req)
      .then(res => {
        const rel = url.pathname.slice(new URL(self.registration.scope).pathname.length) || './';
        if (res.ok && SHELL.includes(rel)) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
