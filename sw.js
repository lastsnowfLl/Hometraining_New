// 홈트 앱 오프라인 캐시. 앱을 고친 뒤에는 VERSION 숫자를 올려야 휴대폰에 새 버전이 반영돼요.
const VERSION = 'hometraining-v4';
const EX_IMG = ['bench-dip', 'lying-ez-triceps-extension', 'cable-pushdown', 'assisted-dip'];
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  // 운동 라이브러리 이미지(오프라인에서도 보이도록 미리 저장)
  ...EX_IMG.map((id) => './assets/exercises/thumbs/' + id + '.webp'),
  ...EX_IMG.map((id) => './assets/exercises/' + id + '.webp')
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 앱 화면: 인터넷이 되면 최신본, 안 되면 저장해 둔 화면
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 앱 파일만 저장(외부 주소는 손대지 않음): 저장본을 먼저 쓰고, 없으면 받아서 저장
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
