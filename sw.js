// 홈트 앱 오프라인 캐시. 앱을 고친 뒤에는 VERSION 숫자를 올려야 휴대폰에 새 버전이 반영돼요.
// 같은 주소(github.io)의 다른 프로젝트와 섞이지 않도록:
//  - 캐시 이름은 PREFIX + 이 앱의 경로(scope)로 만들고, 지울 때도 이 앱 것만 지움
//  - 이 앱 경로(scope) 밖의 요청은 손대지 않음
//  - 정상(200, 같은 출처) 응답만 저장, 앱 화면(index)은 앱 주소로 연 경우만 저장
const VERSION = 'v14';
const PREFIX = 'hometraining-';
const SCOPE = new URL(self.registration.scope).pathname;          // 예: /Hometraining_New/
const CACHE = PREFIX + VERSION + '@' + SCOPE;
const INDEX = new URL('./index.html', self.registration.scope).href;
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './assets/exercises/manifest.json'
];
// 운동 이미지 목록은 assets/exercises/manifest.json 하나로 관리(여기에 따로 적지 않음)
async function exerciseFiles() {
  try {
    const res = await fetch('./assets/exercises/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    const list = await res.json();
    return list.flatMap((x) => [x.path, x.thumb]).filter((p) => typeof p === 'string' && /^assets\/exercises\/[\w\-/]+\.webp$/.test(p)).map((p) => './' + p);
  } catch (e) { return []; }
}

// 지워도 되는 캐시인지: 이 앱 경로가 붙은 이름이거나, 경로 없는 구버전 이름(hometraining-v3 등)이면서
// 안의 항목이 전부 이 앱 경로 안일 때만. (같은 github.io의 다른 홈트 프로젝트 캐시는 보존)
async function isOwnCache(k) {
  if (!k.startsWith(PREFIX)) return false;
  if (k.includes('@')) return k.endsWith('@' + SCOPE);
  const reqs = await (await caches.open(k)).keys();
  const base = self.location.origin + SCOPE;
  return reqs.length > 0 && reqs.every((r) => r.url.startsWith(base));
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    const imgs = await exerciseFiles();
    await Promise.all(imgs.map((u) => c.add(u).catch(() => {})));   // 이미지 하나가 없어도 설치는 계속
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== CACHE && await isOwnCache(k)) await caches.delete(k);
      await self.clients.claim();
    })()
  );
});

const okToStore = (res) => res && res.ok && res.status === 200 && res.type === 'basic';
const isAppDoc = (url) => url.pathname === SCOPE || url.pathname === SCOPE + 'index.html';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return; // 다른 앱·외부 주소는 손대지 않음

  // 앱 화면: 인터넷이 되면 최신본, 안 되면 저장해 둔 화면
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        // 리다이렉트된 경우 최종 주소도 이 앱 문서여야 하고, HTML이어야 저장
        const finalUrl = new URL(res.url || req.url);
        const isHtml = (res.headers.get('content-type') || '').includes('text/html');
        if (isAppDoc(url) && isAppDoc(finalUrl) && finalUrl.origin === self.location.origin && isHtml && okToStore(res)) { const c = await caches.open(CACHE); await c.put(INDEX, res.clone()); }
        return res;                                                    // 404/500은 저장하지 않고 그대로 보여줌
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(isAppDoc(url) ? INDEX : req)) || (await c.match(INDEX)) || Response.error();
      }
    })());
    return;
  }

  // 앱 파일: 저장본을 먼저 쓰고, 없으면 받아서 정상 응답만 저장
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (okToStore(res)) await c.put(req, res.clone());
    return res;
  })());
});
