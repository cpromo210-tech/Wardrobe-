/* Wardrobe service worker: makes the app open with no signal.
   The page is fetched fresh when online (so a new version shows on the next open)
   and served from the cache when offline or when the network takes too long.
   Bump CACHE when the list of core files changes. */
const CACHE = 'wardrobe-v1';
const FONTS = 'wardrobe-fonts-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function pageFirst(req) {
  const net = fetch(req).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
    return r;
  });
  const slow = new Promise(res => setTimeout(res, 4000)).then(() => caches.match('./index.html'));
  return Promise.race([net.catch(() => caches.match('./index.html')), slow.then(r => r || net)])
    .then(r => r || net);
}

function cacheFirst(req, name) {
  return caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(name).then(c => c.put(req, copy)); }
    return r;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') { e.respondWith(cacheFirst(req, FONTS)); return; }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) { e.respondWith(pageFirst(req)); return; }
  e.respondWith(cacheFirst(req, CACHE));
});
