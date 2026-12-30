// Garde une copie du logiciel sur l'appareil, pour l'ouvrir sans Internet. Les notes ne passent jamais par ici.
const PREFIXE = 'carnet-l-iphone-', CACHE = PREFIXE + '38afb13777';
const FICHIERS = ['./', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png'];
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', ev => ev.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', ev => ev.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

/** La version en ligne d'abord, pour recevoir les nouvelles versions. Sans réponse après 4 secondes, la copie. */
async function page(ev) {
  const cache = await caches.open(CACHE), copie = await cache.match(PAGE);
  const enLigne = fetch(PAGE, { cache: 'no-cache' }).then(async r => { if (r.ok) await cache.put(PAGE, r.clone()); return r; });
  if (!copie) return enLigne;
  ev.waitUntil(enLigne.catch(() => {}));
  return Promise.race([enLigne.then(r => (r.ok ? r : copie), () => copie), new Promise(ok => setTimeout(ok, 4000, copie))]);
}
self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (ev.request.mode === 'navigate') { if (u.href.split(/[?#]/)[0].replace(/index\.html$/, '') === PAGE) ev.respondWith(page(ev)); return; }
  ev.respondWith(caches.open(CACHE).then(c => c.match(ev.request)).then(r => r || fetch(ev.request)));
});
