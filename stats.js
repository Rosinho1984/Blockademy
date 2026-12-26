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
  if (!online) return;
  const seen = `gezaehlt-${platform}`;
  try {
    if (sessionStorage.getItem(seen)) return;
    sessionStorage.setItem(seen, '1');
  } catch {
    // Ohne Speicher zählt jeder Klick.
  }
  fetch(`${config.url}/rest/v1/rpc/increment_download`, { method: 'POST', headers, body: JSON.stringify({ p_platform: platform }), keepalive: true }).catch(() => undefined);
}

for (const link of document.querySelectorAll('[data-count]')) link.addEventListener('click', () => count(link.dataset.count));

load().then((stats) => {
  const box = document.getElementById('stats');
  const numbers = PLATFORMS.map((p) => [p, Number(stats?.[p] ?? 0)]).filter(([, n]) => Number.isFinite(n) && n > 0);
  const total = numbers.reduce((sum, [, n]) => sum + n, 0);
  if (!box || total === 0) return;
  const show = (n) => n.toLocaleString('de-DE');
  const strong = document.createElement('b');
  strong.textContent = `${show(total)}-mal geholt`;
  const parts = document.createElement('span');
  parts.textContent = numbers.map(([p, n]) => `${NAMES[p]} ${show(n)}`).join(', ');
  box.replaceChildren(strong, parts);
  box.hidden = false;
}).catch(() => undefined);
