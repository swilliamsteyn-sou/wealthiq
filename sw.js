/* Service worker WEALTHIQ: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu
 * dengan cadangan offline. Permintaan ke Google Apps Script / Google TIDAK PERNAH di-cache. */
const VERSI = 'wealthiq-1.2.0';
const ASET = ['./', './index.html', './manifest.json', './css/style.css?v=1.2.0', './css/hp.css?v=1.2.0', './js/config.js?v=1.2.0', './js/ikon.js?v=1.2.0', './js/inti.js?v=1.2.0', './js/grafik.js?v=1.2.0', './js/router.js?v=1.2.0', './js/ekspor.js?v=1.2.0', './js/emiten.js?v=1.2.0', './js/hal-utama.js?v=1.2.0', './js/hal-saham.js?v=1.2.0', './js/hal-aktivitas.js?v=1.2.0', './js/hal-pengaturan.js?v=1.2.0', './js/app.js?v=1.2.0', './ikon/icon-192.png', './ikon/icon-512.png', './ikon/favicon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // GAS, Google, CDN: langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const k = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', k)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const jaringan = fetch(req).then((r) => { if (r.ok) { const k = r.clone(); caches.open(VERSI).then((c) => c.put(req, k)); } return r; }).catch(() => hit);
    return hit || jaringan;
  }));
});
