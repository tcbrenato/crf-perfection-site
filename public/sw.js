/* Service du portail CRF Perfection (application installable).
   Aucune donnée n'est mise en cache : seule la page d'accueil du portail est gardée pour un affichage hors connexion. */
const CACHE = 'crf-portail-v1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.add('/espace/')).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then((rep) => { if (rep.ok && new URL(r.url).pathname === '/espace/') caches.open(CACHE).then((c) => c.put('/espace/', rep.clone())); return rep; })
    .catch(() => caches.match('/espace/').then((m) => m || Response.error())));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/espace/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const w = l.find((c) => new URL(c.url).pathname.startsWith('/espace'));
    if (w) { w.navigate(url).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
