// Önce internetten al; bağlantı yoksa ya da 4 saniyede gelmezse son kaydı göster.
const AD = 'pist-4',
  ILK = [
    './',
    'stil.css',
    'merkezler.js',
    'uygulama.js',
    'kurulum.js',
    'kayis3d.js',
    'three.js',
    'manifest.webmanifest',
    'icon-192.png',
    'durum.json',
    'durum-palandoken.json',
    'durum-yildiztepe.json',
  ];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(AD)
      .then((c) => c.addAll(ILK))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((x) => x != AD).map((x) => caches.delete(x))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  if (e.request.method != 'GET') return;
  e.respondWith(
    (async () => {
      const c = await caches.open(AD),
        eski =
          (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode == 'navigate' ? await c.match('./') : undefined);
      const yeni = fetch(e.request).then((r) => {
        if (r.ok || r.type == 'opaque') c.put(e.request, r.clone());
        return r;
      });
      e.waitUntil(yeni.catch(() => {}));
      if (!eski) return yeni;
      return Promise.race([
        yeni.then((r) => (r.ok || r.type == 'opaque' ? r : eski)).catch(() => eski),
        new Promise((r) => setTimeout(() => r(eski), 4000)),
      ]);
    })(),
  );
});
