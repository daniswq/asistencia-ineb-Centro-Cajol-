// Caché de la app para ahorrar datos móviles.
// - Archivos propios (página, logos, manifest): se revisa si hay versión nueva; si no cambió,
//   el servidor responde "sin cambios" (unos pocos bytes) y se usa la copia guardada.
// - Herramientas externas (estilos, íconos, Firebase, reconocimiento facial): se descargan una vez
//   y se usan desde el celular.
const APP_CACHE = 'ineb-cajola-app-v2';
const CDN_CACHE = 'ineb-cajola-cdn-v1';
const KEEP = [APP_CACHE, CDN_CACHE];

const CDN_RULES = [
  (u) => u.hostname === 'cdn.tailwindcss.com',
  (u) => u.hostname === 'unpkg.com',
  (u) => u.hostname === 'cdn.jsdelivr.net',
  (u) => u.hostname === 'fonts.googleapis.com',
  (u) => u.hostname === 'fonts.gstatic.com',
  (u) => u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'),
  (u) => u.hostname === 'raw.githubusercontent.com' && u.pathname.includes('/face-api/')
];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (CDN_RULES.some((rule) => rule(url))) {
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
  }
});
