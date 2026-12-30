/** PWA：安裝時存下整個 3D 館，離線也能開啟。地圖圖磚不快取，離線時地圖無法使用。 */
const VERSION = 'endemic-02-v1';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/styles.css', 'js/main.js', 'js/data/content.js',
  'js/scene/world.js', 'js/scene/terrain.js', 'js/scene/flora.js', 'js/scene/kit.js', 'js/scene/people.js', 'js/scene/sites.js', 'js/scene/lab.js',
  'js/audio/narrator.js', 'js/audio/soundscape.js', 'js/ui/ui.js', 'js/ui/charts.js', 'js/ui/map.js',
  'vendor/three.module.min.js', 'vendor/three-addons.min.js', 'vendor/gsap.min.js', 'vendor/Tone.js', 'vendor/rapier.mjs',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png'
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

const save = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; };
self.addEventListener('fetch', (e) => {
  const { request: r } = e; if (r.method !== 'GET') return;
  const u = new URL(r.url), own = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !font) return;
  // 函式庫與字型：快取優先；網站本身：網路優先，更新可立即生效
  if (font || u.pathname.includes('/vendor/')) e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => save(r, res))));
  else e.respondWith(fetch(r).then((res) => save(r, res)).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
