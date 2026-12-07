// Guarda uma copia da redebrunooffline.html pra ela abrir sem internet.
const COFRE = 'rede-bruno-offline-v1', PAGINA = 'redebrunooffline.html';
self.addEventListener('install', e => e.waitUntil(caches.open(COFRE).then(c => c.add(PAGINA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !new URL(e.request.url).pathname.endsWith(PAGINA)) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(COFRE).then(k => k.put(PAGINA, c)); return r; })
    .catch(() => caches.match(PAGINA)));
});