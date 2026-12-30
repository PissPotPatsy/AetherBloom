// Aetherbloom's offline keeper. The page is asked for fresh whenever there is a network, so a new version is never
// stuck behind an old one. Everything else is kept under its name and a fingerprint of what is in it, so a file is
// fetched once and again only when it has changed, and one version's page is never put with another's files.

// Every file of this version and its fingerprint. Filled in when the game is built (vite.config.ts).
const FILES = {};
const CACHE = 'aetherbloom-v2';
/** The keeper before this one kept files by name alone. */
const OLD = 'aetherbloom-v1';
/** How long a page waits on a poor signal before the kept one is opened. */
const PATIENCE = 5000;
const HOME = new URL('./', location.href).pathname;
const PAGE = `${HOME}?v=${FILES['index.html']}`;
const key = (path) => `${HOME}${path}?v=${FILES[path]}`;
/** What the game cannot open without: everything but the recordings. */
const SHELL = Object.keys(FILES).filter((p) => p !== 'index.html' && !p.endsWith('.ogg'));

/** The page being shown is newer than this keeper (its own is on the way): nothing kept here is right for it. */
let ahead = false;
const newer = (html) => [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].some((m) => !FILES[m[1]]);

async function get(path) {
  const res = await fetch(HOME + path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res;
}

/** Put by only if it came whole and is this version's: half a file, or an old copy from somewhere on the way, is not. */
async function keep(c, path, res) {
  const body = await res.arrayBuffer();
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
  const print = [...sum.subarray(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (print !== FILES[path]) return false;
  await c.put(key(path), new Response(body, { headers: { 'content-type': res.headers.get('content-type') ?? '' } }));
  return true;
}

// All of the new version's page or none of it: if any part fails, the old keeper stays with its own, and this is tried
// again at the next visit.
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      const page = await get('');
      if (newer(await page.clone().text())) throw new Error('the page has moved on');
      await Promise.all(
        SHELL.map(async (p) => {
          if (!(await c.match(key(p))) && !(await keep(c, p, await get(p)))) throw new Error(`${p}: not this version's`);
        }),
      );
      await c.put(PAGE, page);
    })(),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function page(req) {
  const kept = await caches.match(PAGE);
  const own = [kept, false];
  // (A server having a bad minute is no better than no network.)
  const fresh = fetch(req, { cache: 'no-cache' }).then(async (res) => (kept && !res.ok ? own : [res, res.ok && newer(await res.clone().text())]));
  // Whichever is first: the page as it stands now, no network at all, or patience running out.
  const out = new Promise((done) => setTimeout(() => done(own), PATIENCE));
  const [shown, isNewer] = await (kept ? Promise.race([fresh.catch(() => own), out]) : fresh);
  ahead = isNewer;
  return shown;
}

/** What the game is waiting for now. */
const coming = new Set();
async function file(e, path) {
  const c = await caches.open(CACHE);
  const hit = await c.match(key(path));
  if (hit) return hit;
  coming.add(path);
  const res = fetch(e.request, { cache: 'no-cache' });
  e.waitUntil(
    res
      .then((r) => (r.ok ? keep(c, path, r.clone()) : false))
      .catch(() => undefined)
      .then(() => coming.delete(path)),
  );
  return res;
}

/** Once each time the keeper wakes: throw out what other versions left, then have the rest of the sound by for a day with no signal. */
let tidied;
async function tidy() {
  const c = await caches.open(CACHE);
  const mine = new Set([PAGE, ...Object.keys(FILES).map(key)]);
  for (const r of await c.keys()) {
    const u = new URL(r.url);
    if (!mine.has(u.pathname + u.search)) await c.delete(r);
  }
  if (await caches.has(OLD)) {
    const old = await caches.open(OLD);
    for (const r of await old.keys()) {
      const p = new URL(r.url).pathname.slice(HOME.length);
      if (p.endsWith('.ogg') && FILES[p] && !(await c.match(key(p)))) await keep(c, p, await old.match(r));
    }
    await caches.delete(OLD);
  }
  // Not on a phone's own data: there, only what is played is kept.
  const link = navigator.connection;
  if (link?.saveData || link?.type === 'cellular') return;
  for (const p of Object.keys(FILES)) {
    if (!p.endsWith('.ogg')) continue;
    // One at a time, and never while the game is waiting for something itself.
    await new Promise((done) => setTimeout(done, 50));
    while (coming.size) await new Promise((done) => setTimeout(done, 500));
    if (ahead) return;
    if (!(await c.match(key(p)))) await keep(c, p, await get(p));
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(HOME)) return;
  const path = url.pathname.slice(HOME.length);
  if (req.mode === 'navigate') {
    if (path === '' || path === 'index.html') e.respondWith(page(req));
    return;
  }
  if (ahead || !FILES[path] || path === 'index.html') return;
  e.respondWith(file(e, path));
  e.waitUntil((tidied ??= tidy().catch(() => undefined)));
});
