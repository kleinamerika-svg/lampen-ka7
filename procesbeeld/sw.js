// Procesbeeld KA7 - alleen de pagina zelf; gegevens komen altijd live van Homey (nooit uit de cache).
// Opstarten: netwerk krijgt max 2,5 s, anders direct de bewaarde pagina (de nieuwe wordt op de achtergrond bewaard).
const CACHE = 'procesbeeld-web-v23';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(f => c.add(f).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('procesbeeld-web') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = fetch(e.request, {cache: 'no-store'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; });
  e.waitUntil(net.catch(() => {}));
  const oud = caches.match(e.request, {ignoreSearch: true}).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.respondWith(new Promise(res => { let klaar = false; const geef = r => { if (!klaar && r) { klaar = true; res(r); } };
    net.then(geef).catch(() => oud.then(r => { if (r) geef(r); else if (!klaar) { klaar = true; res(Response.error()); } }));
    setTimeout(() => oud.then(geef), 2500); }));
});
