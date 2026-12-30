// Bewaart alleen de lege site op het toestel, zodat hij ook zonder internet opent. Reisplannen, de code en antwoorden gaan hier nooit doorheen.
// V wordt bij het publiceren ingevuld. Noodknop: zet NOOD op true, dan ruimt dit zichzelf op.
const V = "512b003c", NOOD = false, NAAM = "uitjes-" + V, Q = V === "dev" ? "" : "?v=" + V;
const DELEN = ["./", ...["stijl.css", "config.js", "beelden.js", "tijdlijn.js", "app.js"].map(f => f + Q), "beginscherm.js", "leaflet.js", "leaflet.css", "letter.woff2", "letter-ext.woff2", "icoon-180.png", "icoon-192.png"];
self.addEventListener("install", e => { self.skipWaiting(); if (!NOOD) e.waitUntil(caches.open(NAAM).then(c => c.addAll(DELEN.map(u => new Request(u, {cache: "no-cache"}))))); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("uitjes-") && (NOOD || k !== NAAM)) await caches.delete(k);
  if (NOOD) await self.registration.unregister(); else await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (NOOD || r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate") {
    // Eerst het net, zodat een nieuwe versie meteen te zien is. Na 3 seconden wachten de bewaarde pagina.
    const net = fetch(r), oud = () => caches.match("./", {cacheName: NAAM});
    e.respondWith(Promise.race([net, new Promise((ja, nee) => setTimeout(nee, 3000))]).catch(async () => await oud() || net));
  } else e.respondWith(caches.match(r, {cacheName: NAAM}).then(h => h || fetch(r)));
});
