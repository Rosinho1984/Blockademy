// Woher die Zahlen kommen. scripts/publish.mjs trägt url und key aus der .env ein.
// Der anon-Schlüssel ist öffentlich gedacht: Er darf nur lesen und um eins weiterzählen.
export default {
  url: '',
  key: '',
  // Ersatz, wenn Supabase fehlt oder nicht antwortet, zum Beispiel 'stats.json': {"exe": 12, "apk": 30, "web": 8}
  file: '',
};
