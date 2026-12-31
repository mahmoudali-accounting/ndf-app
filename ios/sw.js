/* NDF production app — خدمة الأوفلاين.
   - ملفات التطبيق: من الكاش على طول (سريع)، وبتتحدّث في الخلفية.
   - ملف البيانات المشفّر: من الشبكة الأول (عشان أرقام النهاردة)، ولو مفيش نت من الكاش. */
const CACHE = 'ndf-ios-443d82ae';
const FEED = /app\.enc\.json|feed\.enc\.json/;
const ASSETS = [
  "./css/app.css",
  "./css/reminders.css",
  "./css/web.css",
  "./css/wells.css",
  "./fonts/NotoSansArabic-Bold.ttf",
  "./fonts/NotoSansArabic-Medium.ttf",
  "./fonts/NotoSansArabic-Regular.ttf",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./img/splash.jpg",
  "./index.html",
  "./js/activate-ui.js",
  "./js/activate.js",
  "./js/actkey.js",
  "./js/amask.js",
  "./js/amindex.js",
  "./js/app.js",
  "./js/askx.js",
  "./js/chartexp.js",
  "./js/chat.js",
  "./js/decrypt.js",
  "./js/engine.js",
  "./js/export.js",
  "./js/feed.js",
  "./js/gate-net.js",
  "./js/i18n.js",
  "./js/noros.js",
  "./js/remind-nlu.js",
  "./js/reminders.js",
  "./js/secure.js",
  "./js/shrink.js",
  "./js/store.js",
  "./js/trend.js",
  "./js/util.js",
  "./js/vendor/jsQR.js",
  "./js/vendor/qrcode.js",
  "./js/version.js",
  "./js/webgate.js",
  "./js/xlsx.js",
  "./manifest.webmanifest",
  "./tracking/app.css",
  "./tracking/app.js",
  "./tracking/icons/icon-192.png",
  "./tracking/icons/icon-512.png",
  "./tracking/icons/maskable-512.png",
  "./tracking/index.html",
  "./tracking/manifest.webmanifest",
  "./tracking/spec/block-geometry.js",
  "./tracking/spec/block-geometry.json"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* البوابة والمواقع التانية: من غير أي تدخّل */
  if (url.origin !== location.origin) {
    if (FEED.test(url.pathname)) return e.respondWith(netFirst(req));
    return;
  }
  if (FEED.test(url.pathname)) return e.respondWith(netFirst(req));
  if (req.mode === 'navigate') return e.respondWith(netFirst(req, './index.html'));
  e.respondWith(cacheFirst(req));
});

function cacheFirst(req) {
  return caches.match(req, { ignoreSearch: true }).then((hit) => {
    if (hit) {
      fetch(req).then((r) => { if (r && r.ok) caches.open(CACHE).then((c) => c.put(req, r.clone())); }).catch(() => {});
      return hit;
    }
    return fetch(req).then((r) => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
      return r;
    });
  });
}

function netFirst(req, fallback) {
  return fetch(req, { cache: 'no-store' }).then((r) => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (fallback ? caches.match(fallback) : null) || Response.error()));
}
