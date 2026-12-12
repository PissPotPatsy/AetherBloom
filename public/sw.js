// Aetherbloom's offline keeper: the page itself is fetched fresh when there is a network (so a new
// version is never stuck behind an old one), and everything else is kept once seen, so the game
// still opens on a phone with no signal.
const CACHE = 'aetherbloom-v1';
const HOME = new URL('./', location.href).pathname;
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      const res = await fetch('./', { cache: 'no-cache' });
      if (!res.ok) return;
      const html = await res.clone().text();
      await c.put('./', res);
      // Everything the page itself names (the bundle, the stylesheet, the manifest, the icons), so the game
      // opens offline after one visit, not two.
      const urls = [...new Set([...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]))];
      await Promise.all(['./manifest.webmanifest', './icons/icon-192.png', ...urls].map((u) => c.add(u).catch(() => undefined)));
    })().catch(() => undefined),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  // Lists that change between versions (the sound manifest) are fetched fresh too, and kept for offline.
  if (req.url.endsWith('.json') && same) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          // Only the game's own page, and only a good answer, is kept as the start page.
          if (res.ok && (url.pathname === HOME || url.pathname === HOME + 'index.html')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./', copy));
          }
          return res;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }
  // Built files carry a hash in their name and never change; when a new one is kept, the old ones go.
  // Everything else (recorded sound, icons) is served from the cache and quietly checked for a newer copy.
  const hashed = url.pathname.includes('/assets/');
  const refresh = () =>
    fetch(req).then((res) => {
      if (res.ok && same) {
        const copy = res.clone();
        caches.open(CACHE).then(async (c) => {
          await c.put(req, copy);
          if (!hashed) return;
          const ext = url.pathname.slice(url.pathname.lastIndexOf('.'));
          for (const k of await c.keys()) {
            const p = new URL(k.url).pathname;
            if (p.includes('/assets/') && p.endsWith(ext) && p !== url.pathname) await c.delete(k);
          }
        });
      }
      return res;
    });
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit && same && !hashed) e.waitUntil(refresh().catch(() => undefined));
      return hit || refresh();
    }),
  );
});
