// Hält das Spiel für unterwegs bereit. Mit Netz kommt immer die neueste Fassung.
const CACHE = 'blockademy';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const WAIT_MS = 6000;
addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const old = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request, { cache: 'no-cache' }).then(async (r) => {
      if (r.ok) await cache.put(request, r.clone());
      return r;
    });
    e.waitUntil(fresh.catch(() => undefined));
    if (!old) return fresh;
    // Langsames oder kein Netz: gespeicherte Fassung.
    const late = new Promise((resolve) => setTimeout(() => resolve(old), WAIT_MS));
    return Promise.race([fresh.then((r) => (r.ok ? r : old)).catch(() => old), late]);
  })());
});
