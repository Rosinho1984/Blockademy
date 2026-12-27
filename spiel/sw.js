// Hält das Spiel für unterwegs bereit. Beim Öffnen fragt es zuerst nach der neuesten Nummer.
// Gibt es eine neuere Fassung, kommt kurz eine Ladeseite, sonst startet das gespeicherte Spiel sofort.
const CACHE = 'blockademy';
const FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const ASK_MS = 4000;

const newest = async () => {
  const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(ASK_MS) });
  return r.ok ? String((await r.json()).version) : null;
};

addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil((async () => {
  await clients.claim();
  const cache = await caches.open(CACHE);
  // Spiele aus der Zeit vor dieser Datei wissen nichts von Fassungen. Sie laden einmal neu.
  if (!(await cache.match('version')) && (await cache.match('./'))) {
    // Nicht abwarten: Die neue Seite kommt erst, wenn das hier fertig ist.
    for (const client of await clients.matchAll({ type: 'window' })) void client.navigate(client.url).catch(() => undefined);
  }
})()));

async function open(url) {
  const cache = await caches.open(CACHE);
  const game = await cache.match('./');
  const mine = await cache.match('version').then((r) => r?.text());
  // „alt“ heißt: Das Laden hat nicht geklappt, also mit der gespeicherten Fassung spielen.
  if (game && url.searchParams.has('alt')) return game;
  const latest = await newest().catch(() => null);
  if (game && (latest === null || latest === mine)) return game;
  if (latest === null) return fetch('./');
  return new Response(loader(latest, Boolean(game)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !request.url.startsWith(registration.scope)) return;
  if (request.mode === 'navigate') e.respondWith(open(url));
  else if (FILES.some((f) => url.pathname.endsWith(`/${f}`))) e.respondWith(caches.match(request, { ignoreSearch: true }).then((r) => r ?? fetch(request)));
});

/** Lädt die neue Fassung mit Balken, legt sie ab und startet sie. */
function loader(version, hasOld) {
  return `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>School Paradise</title>
<style>body{margin:0;height:100dvh;display:grid;place-content:center;justify-items:center;gap:16px;background:#bfe0f2;color:#1b2233;font:600 17px system-ui,sans-serif;text-align:center}img{width:96px}progress{width:240px;height:14px;accent-color:#2f6fde}a{min-height:48px;display:none;align-items:center;padding:0 22px;border-radius:8px;background:#2f6fde;color:#fff;text-decoration:none}</style>
<img src="icon-192.png" alt=""><div id="text">Version ${version.replace(/[^\w.-]/g, '')} wird geladen</div><progress id="bar" max="100" value="0"></progress><a id="again" href="./">Nochmal versuchen</a><a id="old" href="./?alt">Alte Version spielen</a>
<script type="module">
const version = ${JSON.stringify(version).replace(/</g, '\\u003c')};
try {
  const r = await fetch('index.html?v=' + encodeURIComponent(version), { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  const parts = [];
  let got = 0;
  for (const reader = r.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    bar.value = Math.min(97, got / 6394309 * 100);
  }
  const page = new Blob(parts, { type: 'text/html; charset=utf-8' });
  // Kommt noch die alte Seite an, wird sie nicht unter der neuen Nummer abgelegt.
  if (!(await page.text()).includes('name="game-version" content="' + version + '"')) throw new Error('alt');
  const cache = await caches.open('${CACHE}');
  await cache.put('./', new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  await cache.put('version', new Response(version));
  bar.value = 100;
  location.replace('./');
} catch {
  text.textContent = 'Laden hat nicht geklappt';
  bar.hidden = true;
  again.style.display = 'flex';
  if (${hasOld}) old.style.display = 'flex';
}
</script></html>`;
}
