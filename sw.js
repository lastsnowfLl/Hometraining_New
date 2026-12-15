// HT2 오프라인 캐시 (담당: Claude)
// 앱 파일을 고친 뒤 배포할 때는 VERSION을 올린다. 그래야 휴대폰에 새 버전이 반영된다.
// 원칙(기존 v21과 같음):
//  - 캐시 이름은 PREFIX + 버전 + '@' + 이 앱 경로. 지울 때도 이 앱 경로의 캐시만 지운다.
//    (예전 v21 보관본 legacy/는 2026-12-12 사용자 요청으로 삭제. 그 경로의 옛 캐시도 이 앱 것으로 보고 지운다)
//  - 이 앱 경로 밖의 요청, 다른 출처 요청은 손대지 않는다.
//  - 정상(200, 같은 출처) 응답만 저장한다.
const VERSION = 'ht2-21';
const PREFIX = 'hometraining-';
const SCOPE = new URL(self.registration.scope).pathname;        // 예: /Hometraining_New/
const CACHE = PREFIX + VERSION + '@' + SCOPE;
const MEDIA = PREFIX + 'gifs-13@' + SCOPE;                        // GIF는 버전이 바뀌어도 유지(처음 본 것만 저장)
const INDEX = new URL('./index.html', self.registration.scope).href;

// 설치 때 받아 두는 앱 뼈대. GIF는 용량이 커서 여기 넣지 않는다.
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/style.css',
  './css/screens/home.css',
  './css/screens/run.css',
  './css/screens/done.css',
  './css/screens/history.css',
  './css/screens/progress.css',
  './css/screens/plan.css',
  './js/app.js',
  './js/pwa.js',
  './js/ui/views.js',
  './js/ui/common.js',
  './js/ui/home.js',
  './js/ui/run.js',
  './js/ui/done.js',
  './js/ui/history.js',
  './js/ui/calendar.js',
  './js/ui/components.js',
  './js/ui/library.js',
  './js/ui/goals.js',
  './js/ui/plan.js',
  './js/ui/insights.js',
  './js/core/index.js',
  './js/core/data.js',
  './js/core/timer.js',
  './js/core/session.js',
  './js/core/storage.js',
  './js/core/stats.js',
  './js/core/program.js',
  './data/exercises.json',
  './data/routines.json',
  './assets/fonts/archivo-black-latin.woff',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

const isGif = (url) => url.pathname.startsWith(SCOPE + 'assets/gifs/');
const isData = (url) => url.pathname.startsWith(SCOPE + 'data/') && url.pathname.endsWith('.json');
const isAppDoc = (url) => url.pathname === SCOPE || url.pathname === SCOPE + 'index.html';
const okToStore = (res) => res && res.ok && res.status === 200 && res.type === 'basic';

// 지워도 되는 캐시인지: 이 앱 경로가 붙은 이름이거나, 경로 없는 아주 옛날 이름이면서 안의 항목이 전부 이 앱 경로 안일 때만
async function isOwnCache(k) {
  if (!k.startsWith(PREFIX)) return false;
  if (k.includes('@')) return k.endsWith('@' + SCOPE) || k.endsWith('@' + SCOPE + 'legacy/');
  const reqs = await (await caches.open(k)).keys();
  const base = self.location.origin + SCOPE;
  return reqs.length > 0 && reqs.every((r) => r.url.startsWith(base));
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 하나가 실패해도 나머지는 저장(배포 직후 일부 파일 지연 대비)
    // cache: 'reload' — 브라우저 HTTP 캐시(GitHub Pages 10분)를 건너뛰고 서버에서 새로 받는다.
    // (2026-12-13: 연속 배포 때 옛 views.js가 새 캐시에 들어가 새 기능이 안 보인 문제)
    await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // v21(hometraining-v21@…)을 포함해 이 앱 경로의 이전 캐시를 정리. GIF 캐시는 유지
    for (const k of await caches.keys()) {
      if (k !== CACHE && k !== MEDIA && await isOwnCache(k)) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;

  // 앱 화면: 인터넷이 되면 최신본, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        const finalUrl = new URL(res.url || req.url);
        const isHtml = (res.headers.get('content-type') || '').includes('text/html');
        if (isAppDoc(url) && isAppDoc(finalUrl) && isHtml && okToStore(res)) {
          await (await caches.open(CACHE)).put(INDEX, res.clone());
        }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(INDEX)) || Response.error();
      }
    })());
    return;
  }

  // 운동 데이터: 인터넷이 되면 최신본을 받아 저장, 안 되면 저장본
  if (isData(url)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (okToStore(res)) await c.put(req, res.clone());
        return res;
      } catch (err) {
        return (await c.match(req)) || Response.error();
      }
    })());
    return;
  }

  // GIF·첫 장면: 한 번 본 것만 따로 저장
  if (isGif(url)) {
    e.respondWith((async () => {
      const c = await caches.open(MEDIA);
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (okToStore(res)) await c.put(req, res.clone());
      return res;
    })());
    return;
  }

  // 나머지 앱 파일: 저장본 먼저, 없으면 받아서 저장
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    const res = await fetch(req, { cache: 'reload' });
    if (okToStore(res)) await c.put(req, res.clone());
    return res;
  })());
});
