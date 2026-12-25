// ポモドーロタイマーService Worker
// アプリを更新したら CACHE_VERSION の数字を上げると、確実に新しいキャッシュへ切り替わります。
const CACHE_VERSION = 'v6';
const CACHE_NAME = `pomodoro-${CACHE_VERSION}`;
const PRECACHE = [
  './',
  './index.html',
  './dotfont.js',
  './manifest.webmanifest',
  './logo-intro.js',
  './logo-sprites.js',
  './logo-arrival.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('pomodoro-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // ページ本体:ネット優先(最新の時間割を表示)、圏外ならキャッシュ
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // エラーページ(404・5xx)で、圏外用の控えを上書きしない
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() =>
          caches.match('./index.html').then((res) => res || caches.match('./'))
        )
    );
    return;
  }

  // アイコンなどの静的ファイル:キャッシュ優先
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
