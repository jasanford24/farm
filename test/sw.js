/* Lets the game open without the internet. With a connection it always uses the newest files. */
const NAME = 'marigold-test-farm', FONTS = /fonts\.(googleapis|gstatic)\.com$/, LETTERS = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&display=swap';
const FILES = ['./', 'farm.bin', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

// The letters are kept from the first visit on. If they cannot be had, the game does without them.
const letters = c => fetch(LETTERS).then(r => { if (!r.ok) return null; const copy = r.clone(); return r.text().then(t => Promise.all([c.put(LETTERS, copy)].concat([...new Set(t.match(/https:\/\/fonts\.gstatic\.com[^)'"]+/g) || [])].map(u => fetch(u).then(f => f.ok && c.put(u, f)))))); }).catch(() => { });
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES).then(() => letters(c)))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || (url.origin !== location.origin && !FONTS.test(url.hostname))) return;
  const kept = () => caches.match(e.request, { ignoreSearch: url.origin === location.origin, ignoreVary: true });
  const fetched = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, copy))); } return r; });
  // Fonts never change, so the kept copy comes first. For everything else, wait a few seconds for the newest one.
  if (FONTS.test(url.hostname)) return e.respondWith(kept().then(k => k || fetched()));
  e.respondWith(new Promise((yes, no) => {
    let done = false; const end = r => { if (r && !done) { done = true; yes(r); } }, fall = () => kept().then(end); const t = setTimeout(fall, 4000);
    fetched().then(r => { clearTimeout(t); end(r); }, err => { clearTimeout(t); kept().then(k => { if (k) end(k); else if (!done) no(err); }); });
  }));
});
