// Network first, so an update shows at once; the cached copy is used only without signal.
// APIs (Spotify, iTunes, Open-Meteo) are other origins and always go to the network.
const CACHE = 'car-panel-v4';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'fonts/Barlow-400.woff2', 'fonts/Barlow-600.woff2', 'fonts/Barlow-800.woff2', 'fonts/BarlowCondensed-300.woff2', 'fonts/BarlowCondensed-700.woff2',
  'car3d.js', 'tsuru.glb', 'vendor/three/build/three.module.min.js', 'vendor/three/examples/jsm/loaders/GLTFLoader.js',
  'vendor/three/examples/jsm/controls/OrbitControls.js', 'vendor/three/examples/jsm/utils/BufferGeometryUtils.js', 'vendor/three/examples/jsm/environments/RoomEnvironment.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  const key = url.pathname.endsWith('/') ? './' : e.request; // ignore ?code=… on the login return
  e.respondWith(caches.open(CACHE).then((c) =>
    // no-cache: revalidate instead of using GitHub Pages' 10-minute HTTP cache
    fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(key, r.clone()); return r; })
      .catch(() => c.match(key, { ignoreSearch: true }))));
});
