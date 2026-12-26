// Download-Zähler der Webseite. Fällt er aus, fehlt nur die Zahl, alles andere geht weiter.
import config from './stats.config.js';

const PLATFORMS = ['exe', 'apk', 'web'];
const NAMES = { exe: 'Windows', apk: 'Android', web: 'Web' };
const headers = { apikey: config.key, 'Content-Type': 'application/json' };
// Alte Schlüssel sind Tokens und gehören zusätzlich in diese Zeile, neue (sb_publishable_…) nicht.
if (config.key.startsWith('ey')) headers.Authorization = `Bearer ${config.key}`;
const online = config.url !== '' && config.key !== '';

async function json(url, options = {}) {
  const answer = await fetch(url, { ...options, signal: AbortSignal.timeout(6000) });
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.json();
}

async function load() {
  if (online) {
    try {
      const rows = await json(`${config.url}/rest/v1/app_stats?select=platform,count`, { headers });
      return Object.fromEntries(rows.map((r) => [r.platform, r.count]));
    } catch {
      // Weiter mit der Ersatzdatei.
    }
  }
  return config.file ? json(config.file, { cache: 'no-cache' }) : null;
}

/** Zählt einmal je Besuch und Gerät. Der Klick wartet nicht, keepalive bringt die Anfrage auch nach dem Seitenwechsel ans Ziel. */
function count(platform) {
  if (!online) return null;
  const seen = `gezaehlt-${platform}`;
  try {
    if (sessionStorage.getItem(seen)) return null;
    sessionStorage.setItem(seen, '1');
  } catch {
    // Ohne Speicher zählt jeder Klick.
  }
  return fetch(`${config.url}/rest/v1/rpc/increment_download`, { method: 'POST', headers, body: JSON.stringify({ p_platform: platform }), keepalive: true }).catch(() => undefined);
}

async function show() {
  const stats = await load();
  const box = document.getElementById('stats');
  if (!box || !stats) return;
  const numbers = PLATFORMS.map((p) => [p, Number(stats[p] ?? 0)]).filter(([, n]) => Number.isFinite(n) && n > 0);
  const text = (n) => n.toLocaleString('de-DE');
  const strong = document.createElement('b');
  strong.textContent = `${text(numbers.reduce((sum, [, n]) => sum + n, 0))}-mal geholt`;
  const parts = document.createElement('span');
  parts.textContent = numbers.map(([p, n]) => `${NAMES[p]} ${text(n)}`).join(', ');
  box.replaceChildren(strong, parts);
  box.hidden = false;
}

const refresh = () => show().catch(() => undefined);
// Nach dem Klick kommt die neue Zahl gleich mit. Fehler lassen die Zeile einfach, wie sie ist.
for (const link of document.querySelectorAll('[data-count]')) link.addEventListener('click', () => void count(link.dataset.count)?.then(refresh));
refresh();
