// Woher die Zahlen kommen. scripts/publish.mjs trägt url und key aus der .env ein.
// Der anon-Schlüssel ist öffentlich gedacht: Er darf nur lesen und um eins weiterzählen.
export default {
  url: "https://ubmikingxxyxjogmenjl.supabase.co",
  key: "sb_publishable_0gXfnmRQgz_bDTW-RxjW2Q_wgIJWsoA",
  // Ersatz, wenn Supabase fehlt oder nicht antwortet, zum Beispiel 'stats.json': {"exe": 12, "apk": 30, "web": 8}
  file: '',
};
