const CACHE = 'weathergen-lite-4';
const ASSETS = ['./', './manifest.json', './lite.js', './tz.js', './cities.txt', './zips.txt', './peerjs.min.js', './icon-192.png', './fonts/DMMono-Regular.ttf', './fonts/DMMono-Medium.ttf', './fonts/InstrumentSerif-Regular.ttf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith('weathergen-') && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // The page: the network first, so a new version always shows; the saved copy only when offline
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' }).then(r => {
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy)));
        }
        return r;
      }).catch(() => caches.match('./'))
    );
    return;
  }
  // Its script goes with it: the network first too, so an old script never runs under a new page
  if (url.origin === location.origin && url.pathname.endsWith('/lite.js')) {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' }).then(r => {
        if (r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
        }
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // The app's own files. Weather and everything else goes straight to the network, never saved
  if (url.origin === location.origin) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});
