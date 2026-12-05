// End-to-end test: legacy data → upgrade → library/PWA → rollback
// + PR #1 검수(REVIEW.md R01–R08) 회귀 테스트
const { chromium } = require('playwright');
const fs = require('fs');
// 사용법: tests/README.md 참고
//   WORK=<작업폴더>  (WORK/old = main 체크아웃, WORK/srv = 정적 서버 루트, WORK/shots = 캡처)
const path = require('path');
const S = process.env.WORK || '/tmp/ht-e2e';
const NEW = process.env.NEW_DIR || path.resolve(__dirname, '..');
fs.mkdirSync(S + '/shots', { recursive: true }); fs.mkdirSync(S + '/srv', { recursive: true });
const URL = 'http://127.0.0.1:8765/app/';
const results = [];
const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info: String(info) }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + info : '')); };
const link = (target) => { fs.rmSync(S + '/srv/app', { force: true }); fs.symlinkSync(target, S + '/srv/app'); };
const KEY = 'ht-plan-v1';
const CACHE = 'hometraining-v5@/app/';
const MANIFEST = JSON.parse(fs.readFileSync(path.join(NEW, 'assets/exercises/manifest.json'), 'utf8'));
const noMine = async (pg) => { if (await pg.$('#libMine.on')) await pg.click('#libMine'); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] });
  const errors = [];
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  // ---------- 1. 구버전(main)으로 실제 사용자 데이터 생성 ----------
  link(S + '/old');
  await page.goto(URL + 'index.html#today');
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== undefined);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.click('#routinePick button:nth-child(1)'); // 루틴 A
  await page.click('.set[data-ex="a1"][data-set="0"]');
  await page.click('.set[data-ex="a1"][data-set="1"]');
  await page.selectOption('select[data-w="a1"]', '1');
  await page.click('#finish'); await page.evaluate(() => hideModal());
  // 진행 중 세션(미완료): 오늘 예정된 루틴의 첫 운동 1세트 체크 (구버전은 다른 루틴으로 열리면 세션을 새로 만듦 — 기존 동작)
  const sched = await page.evaluate(() => SCHED[new Date().getDay()]);
  const firstEx = await page.evaluate(k => (R[k].ex[0] || {}).id || null, sched);
  await page.click(`#routinePick button:nth-child(${['A','B','C','R'].indexOf(sched)+1})`);
  if (firstEx) await page.click(`.set[data-ex="${firstEx}"][data-set="0"]`);
  await page.click('#tabs button[data-v="body"]');
  await page.fill('#ib-date', '2026-11-01'); await page.fill('#ib-w', '72.4'); await page.fill('#ib-m', '31.2'); await page.fill('#ib-f', '24.5'); await page.fill('#ib-r', '0.92'); await page.fill('#ib-l', '2');
  await page.click('#ib-add');
  await page.click('#tabs button[data-v="week"]');
  await page.fill('#startDate', '2026-10-05'); await page.dispatchEvent('#startDate', 'change');
  const legacyRaw = await page.evaluate(k => localStorage.getItem(k), KEY);
  const legacy = JSON.parse(legacyRaw);
  ok('구버전에서 기록 생성', legacy.log.length === 1 && legacy.inbody.length === 1 && legacy.weights.a1 === 1 && legacy.start === '2026-10-05', `log=${legacy.log.length} inbody=${legacy.inbody.length}`);
  const oldCaches = await page.evaluate(() => caches.keys());
  ok('구버전 서비스워커 캐시 v3 설치', oldCaches.includes('hometraining-v3'), oldCaches.join(','));
  // R02 준비: 같은 origin의 다른 앱 캐시(이름이 비슷한 다른 홈트 프로젝트 포함)
  await page.evaluate(async () => {
    await (await caches.open('other-app-v1')).put('/other/index.html', new Response('other'));
    await (await caches.open('hometraining-v2')).put('/hometraining/index.html', new Response('old project'));
  });

  // ---------- 2. 같은 주소에서 새 버전으로 업데이트 ----------
  link(NEW);
  await page.reload(); // navigate = network-first → 새 index.html
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await page.evaluate(async () => { for (let i = 0; i < 100; i++) { const k = await caches.keys(); if (k.includes('hometraining-v5@/app/') && !k.includes('hometraining-v3')) return; await new Promise(r => setTimeout(r, 150)); } });
  await page.reload();
  const keys = await page.evaluate(() => caches.keys());
  ok('SW 업데이트: v5 활성화, 이 앱의 v3 캐시 삭제', keys.includes(CACHE) && !keys.includes('hometraining-v3'), keys.join(','));
  ok('R02: 같은 origin 다른 앱 캐시(other-app-v1, /hometraining/의 hometraining-v2) 보존', keys.includes('other-app-v1') && keys.includes('hometraining-v2'), keys.join(','));
  const cached = await page.evaluate(async (C) => (await (await caches.open(C)).keys()).map(r => new URL(r.url).pathname), CACHE);
  ok('SW 프리캐시에 운동 이미지 8개(썸네일+원본)', cached.filter(p => p.includes('/assets/exercises/') && p.endsWith('.webp')).length === 8, cached.filter(p => p.endsWith('.webp')).length);
  ok('새 버전 UI 로드(라이브러리 탭 존재)', await page.$('#tabs button[data-v="lib"]'));

  const after = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('기존 운동 기록 보존', JSON.stringify(after.log) === JSON.stringify(legacy.log));
  ok('기존 인바디 보존', JSON.stringify(after.inbody) === JSON.stringify(legacy.inbody));
  ok('기존 무게 선택·시작일 보존', JSON.stringify(after.weights) === JSON.stringify(legacy.weights) && after.start === legacy.start);
  ok('진행 중 세션(세트 체크) 보존', JSON.stringify(after.session) === JSON.stringify(legacy.session), JSON.stringify(after.session && after.session.sets));
  const memFav = await page.evaluate(() => JSON.stringify(mem.favorites));
  ok('favorites 필드는 메모리에 추가만 됨(저장값은 사용 전까지 그대로)', memFav === '[]' && after.favorites === undefined, memFav);
  const bk = await page.evaluate(() => localStorage.getItem('ht-plan-v1-backup-pre-lyfta'));
  ok('업그레이드 전 원본 자동 백업(롤백용)', bk === legacyRaw);

  // 기존 화면 동작
  await page.click('#tabs button[data-v="week"]');
  ok('주간 탭: 기존 기록 표시', (await page.textContent('#history')).includes('루틴 A'));
  await page.click('#tabs button[data-v="body"]');
  ok('인바디 탭: 기존 측정값 표시', (await page.textContent('#ibTable')).includes('72.4'));
  await page.screenshot({ path: S + '/shots/412-inbody.png' });
  await page.click('#tabs button[data-v="today"]');
  ok(`오늘 탭: 진행 중 세트 체크 복원(${firstEx} 1세트)`, !firstEx || await page.$(`.set.done[data-ex="${firstEx}"][data-set="0"]`));
  await page.click('#routinePick button:nth-child(1)');
  // 세트 입력 + 타이머
  await page.click('.set[data-ex="a3"][data-set="0"]');
  const tShown = await page.$eval('#timer', e => e.classList.contains('show'));
  const t1 = await page.textContent('#timerT');
  await page.waitForTimeout(2100);
  const t2 = await page.textContent('#timerT');
  ok('세트 완료 → 휴식 타이머 시작/감소', tShown && t1 === '1:00' && t2 !== t1, `${t1} → ${t2}`);
  await page.click('#tPlus'); ok('타이머 +15초', (await page.textContent('#timerT')).startsWith('1:1'), await page.textContent('#timerT'));
  await page.screenshot({ path: S + '/shots/412-today-timer.png' });
  await page.click('#tStop');
  ok('타이머 종료', !(await page.$eval('#timer', e => e.classList.contains('show'))));

  // ---------- 3. 라이브러리 ----------
  await page.click('#tabs button[data-v="lib"]');
  const defCount = (await page.$$('#libGrid .lcard')).length;
  ok('R06: 기본 "내 장비로 가능" 필터 켜짐 → 20개(헬스장 2종 제외, EZ바 보유)', defCount === 20 && await page.$('#libMine.on'), defCount);
  const firstIds = await page.$$eval('#libGrid .lcard', a => a.map(c => c.dataset.card));
  ok('R06: 추천순 1순위 = 내 루틴(루틴 순서), 이미지 운동은 후순위', firstIds[0] === 'a1' && firstIds.slice(0, 18).every(id => /^[abc]\d$/.test(id)), firstIds.slice(0, 3).join(',') + '…' + firstIds.slice(-1));
  await noMine(page);
  ok('라이브러리: 전체 22개', (await page.$$('#libGrid .lcard')).length === 22);
  const allIds = await page.$$eval('#libGrid .lcard', a => a.map(c => c.dataset.card));
  ok('R06: 필터 해제 시에도 헬스장 운동은 홈트 루틴 뒤', allIds.indexOf('cable-pushdown') > allIds.indexOf('c1') && allIds.indexOf('assisted-dip') > allIds.indexOf('c1'));
  await page.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0));
  const imgs = await page.$$eval('#libGrid img', a => a.map(i => ({ src: i.getAttribute('src'), w: i.naturalWidth })));
  ok('라이브러리: 실제 이미지 4개 로드', imgs.length === 4 && imgs.every(i => i.w === 480), imgs.map(i => i.src).join(' '));
  ok('이미지 없는 운동 "이미지 준비 중" 18개', (await page.$$('#libGrid .prep')).length === 18);
  await page.screenshot({ path: S + '/shots/412-library-all.png' });
  await page.click('#libMuscle .chip[data-m="arm"]');
  ok('부위 필터(팔) → 4개', (await page.$$('#libGrid .lcard')).length === 4, await page.textContent('#libTitle'));
  await page.screenshot({ path: S + '/shots/412-library-arm.png' });
  await page.click('#libEquip .chip[data-eq="gym"]');
  ok('장비 필터(헬스장) → 2개', (await page.$$('#libGrid .lcard')).length === 2);
  await page.click('#libEquip .chip[data-eq="all"]'); await page.click('#libMuscle .chip[data-m="all"]');
  await page.fill('#libQ', '삼두');
  const sCount = (await page.$$('#libGrid .lcard')).length;
  ok('검색 "삼두"', sCount >= 4, sCount);
  await page.fill('#libQ', '힙 쓰러스트');
  ok('검색 "힙 쓰러스트" → 1개', (await page.$$('#libGrid .lcard')).length === 1);
  await page.fill('#libQ', '없는운동xyz'); await page.dispatchEvent('#libQ', 'input');
  ok('검색 결과 없음 안내', (await page.textContent('#libGrid')).includes('없어요'));
  await page.fill('#libQ', ''); await page.dispatchEvent('#libQ', 'input');
  // 즐겨찾기
  await page.click('.favbtn[data-fav="bench-dip"]');
  await page.click('.favbtn[data-fav="a1"]');
  await page.click('#libFav');
  ok('즐겨찾기 필터 → 2개', (await page.$$('#libGrid .lcard')).length === 2);
  await page.reload(); await page.waitForSelector('#libGrid');
  await page.click('#libFav');
  ok('즐겨찾기 새로고침 후 유지', (await page.$$('#libGrid .lcard')).length === 2);
  await page.click('#libFav'); await noMine(page);
  // 상세
  await page.click('#libMuscle .chip[data-m="arm"]');
  await page.click('.lopen[data-lib="bench-dip"]');
  await page.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.complete && i.naturalWidth === 1122; });
  const fit = await page.evaluate(() => { const i = document.querySelector('#modalCard .hero img').getBoundingClientRect(), c = document.querySelector('#modalCard').getBoundingClientRect(); return i.width <= c.width && i.height <= window.innerHeight * 0.55 && i.left >= c.left; });
  ok('상세: 이미지가 시트 안에 맞게 표시(잘림 없음)', fit);
  ok('상세: 원본 이미지 + 주의 문구', (await page.textContent('#modalCard')).includes('어깨 찝힘'));
  await page.screenshot({ path: S + '/shots/412-detail-bench-dip.png' });
  await page.evaluate(() => hideModal());
  await page.click('#libMuscle .chip[data-m="legs"]');
  await page.click('.lopen[data-lib="a1"]');
  ok('상세(루틴 운동): 이미지 준비 중 + 루틴 정보', (await page.textContent('#modalCard')).includes('이미지 준비 중') && (await page.textContent('#modalCard')).includes('루틴 A'));
  await page.screenshot({ path: S + '/shots/412-detail-a1.png' });
  await page.click('#dGo');
  ok('상세 → 루틴 A로 이동', (await page.textContent('#hdrTitle')).includes('루틴 A'));

  // ---------- 4. 백업/복원 ----------
  await page.click('#tabs button[data-v="guide"]');
  await page.click('#copyData');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const cj = JSON.parse(clip);
  ok('기록 복사(백업)에 log/inbody/favorites/equipment 포함', cj.log.length === 1 && cj.inbody.length === 1 && cj.favorites.length === 2 && 'equipment' in cj);
  await page.click('#resetData'); await page.click('#doReset');
  let m = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('초기화: 기록 삭제, 즐겨찾기 유지', m.log.length === 0 && m.inbody.length === 0 && m.favorites.length === 2);
  await page.evaluate(k => { const x = JSON.parse(localStorage.getItem(k)); x.favorites = []; localStorage.setItem(k, JSON.stringify(x)); }, KEY);
  await page.reload();
  await page.click('#tabs button[data-v="guide"]');
  await page.click('#importData'); await page.fill('#impText', clip); await page.click('#doImport');
  m = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('기록 가져오기(복원): log/inbody/favorites 복원', m.log.length === 1 && m.inbody.length === 1 && m.inbody[0].w === 72.4 && m.favorites.length === 2);
  // 구버전 백업 형식(favorites 없음)도 가져오기
  await page.click('#importData'); await page.fill('#impText', JSON.stringify({ log: legacy.log, inbody: legacy.inbody })); await page.click('#doImport');
  ok('구버전 형식 백업 가져오기 호환', (await page.textContent('#dataMsg')).includes('가져왔어요'));

  // ---------- 5. 오프라인 ----------
  await ctx.setOffline(true);
  await page.goto(URL + 'index.html#lib');
  await page.waitForSelector('#libGrid .lcard'); await noMine(page);
  await page.click('#libMuscle .chip[data-m="arm"]');
  await page.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 5000 });
  ok('오프라인: 앱 열림 + 운동 이미지 표시', (await page.$$('#libGrid img')).length === 4);
  await page.screenshot({ path: S + '/shots/412-offline-library.png' });
  await ctx.setOffline(false);

  // ---------- 6. 롤백(구버전으로 되돌려도 데이터 사용 가능) ----------
  const beforeRollback = await page.evaluate(k => localStorage.getItem(k), KEY);
  const rb = await browser.newContext({ viewport: { width: 412, height: 915 } });
  const rp = await rb.newPage(); const rbErr = [];
  rp.on('pageerror', e => rbErr.push(e.message));
  await rp.addInitScript(([k, v]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('seeded', '1'); } }, [KEY, beforeRollback]);
  await rp.route('**/sw.js', r => r.abort());
  await rp.goto('file://' + S + '/old/index.html#body');
  ok('롤백: 구버전이 새 데이터(favorites 포함)로 정상 동작', rbErr.length === 0 && (await rp.textContent('#ibTable')).includes('72.4'), rbErr.join(';'));
  await rb.close();

  // ---------- 7. 360px 화면 ----------
  for (const [w, h] of [[360, 780]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage(); p.on('pageerror', e => errors.push('360 ' + e.message));
    await p.goto(URL + 'index.html#lib');
    await p.waitForSelector('#libGrid .lcard');
    await p.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`${w}px: 가로 스크롤 없음`, overflow <= 0, overflow);
    const navOk = await p.$$eval('#tabs button', bs => bs.every(b => b.scrollWidth <= b.clientWidth + 1));
    ok(`${w}px: 하단 탭 5개 텍스트 잘림 없음`, navOk);
    await p.screenshot({ path: S + `/shots/${w}-library-all.png` });
    await noMine(p); await p.click('#libMuscle .chip[data-m="arm"]');
    await p.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0));
    await p.screenshot({ path: S + `/shots/${w}-library-arm.png` });
    await p.click('.lopen[data-lib="lying-ez-triceps-extension"]');
    await p.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.complete && i.naturalWidth > 0; });
    await p.screenshot({ path: S + `/shots/${w}-detail-ez.png` });
    await p.evaluate(() => hideModal());
    await p.goto(URL + 'index.html#today'); await p.waitForSelector('#todayBody .card');
    await p.screenshot({ path: S + `/shots/${w}-today.png` });
    await c.close();
  }

  // ================= PR #1 검수 회귀 테스트 =================
  const rc = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const q = await rc.newPage();
  q.on('pageerror', e => errors.push('regress ' + e.message));
  let expectHttpErr = false; // R02에서 일부러 만든 404/500만 제외
  q.on('console', m => { if (m.type() === 'error' && !(expectHttpErr && /status of (404|500)/.test(m.text()))) errors.push('regress ' + m.text()); });
  await q.goto(URL + 'index.html#today'); await q.waitForSelector('#todayBody .card');
  await q.evaluate(() => navigator.serviceWorker.ready);

  // ---- R01: 진행 중 세션 보존 ----
  const sch = await q.evaluate(() => SCHED[new Date().getDay()]);
  const X = sch === 'A' ? 'B' : 'A', Y = X === 'A' ? 'B' : 'A';
  const xi = ['A', 'B', 'C', 'R'].indexOf(X) + 1, yi = ['A', 'B', 'C', 'R'].indexOf(Y) + 1;
  const xEx = X === 'A' ? 'a1' : 'b1', yEx = Y === 'A' ? 'a1' : 'b1';
  await q.click(`#routinePick button:nth-child(${xi})`);
  await q.click(`.set[data-ex="${xEx}"][data-set="0"]`); await q.click(`.set[data-ex="${xEx}"][data-set="1"]`);
  await q.click('#tStop').catch(() => {});
  await q.reload(); await q.waitForSelector('#todayBody .card');
  ok(`R01: 예정 외 루틴(${X}) 진행 중 새로고침 → 같은 루틴·세트로 복원`, (await q.textContent('#hdrTitle')).includes('루틴 ' + X) && await q.$(`.set.done[data-ex="${xEx}"][data-set="1"]`), await q.textContent('#hdrTitle'));
  await q.click(`#routinePick button:nth-child(${yi})`);
  await q.click(`.set[data-ex="${yEx}"][data-set="0"]`); await q.click('#tStop').catch(() => {});
  await q.click(`#routinePick button:nth-child(${xi})`);
  const xBack = (await q.$$(`.set.done[data-ex="${xEx}"]`)).length;
  await q.click(`#routinePick button:nth-child(${yi})`);
  const yBack = (await q.$$(`.set.done[data-ex="${yEx}"]`)).length;
  ok('R01: 루틴 전환 후 되돌아와도 양쪽 세트 체크 유지', xBack === 2 && yBack === 1, `X=${xBack} Y=${yBack}`);
  await q.reload(); await q.waitForSelector('#todayBody .card');
  await q.click(`#routinePick button:nth-child(${xi})`);
  ok('R01: 새로고침 후에도 전환해 둔 루틴 세트 유지', (await q.$$(`.set.done[data-ex="${xEx}"]`)).length === 2);
  // 자정 넘김: 어제 날짜의 미완료 세션
  const seedYesterday = async () => q.evaluate((k) => {
    const d = new Date(); d.setDate(d.getDate() - 1);
    const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const x = JSON.parse(localStorage.getItem(k)); x.session = { date: y, key: 'A', warm: [0], cool: [], sets: { a1: [0, 1, 2] } }; x.parked = {}; delete x.pending;
    x.log = x.log.filter(l => l.date !== y); localStorage.setItem(k, JSON.stringify(x)); return y;
  }, KEY);
  const yday = await seedYesterday();
  await q.reload(); await q.waitForSelector('#todayBody .card');
  ok('R01: 어제 미완료 세션 → 저장/버리기 안내 표시', (await q.textContent('#pendingCard')).includes('3/') , (await q.textContent('#pendingCard')).replace(/\s+/g, ' '));
  await q.screenshot({ path: S + '/shots/412-r01-pending.png' });
  await q.click('#pendSave');
  let mm = await q.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('R01: "그날 기록으로 저장" → 어제 날짜 기록 생성, 안내 사라짐', mm.log.some(l => l.date === yday && l.key === 'A' && l.done === 3) && !mm.pending && !(await q.$('#pendingCard')));
  await seedYesterday(); await q.reload(); await q.waitForSelector('#pendingCard');
  await q.click('#pendDrop'); await q.click('#pendDropOk');
  mm = await q.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('R01: "버리기" 확인 후 삭제', !mm.pending && !mm.log.some(l => l.date === yday) && !(await q.$('#pendingCard')));
  // 구버전 롤백 호환(새 필드 parked/pending/equipment 포함)
  const rawNew = await q.evaluate(k => localStorage.getItem(k), KEY);
  const rb2 = await browser.newContext(); const rp2 = await rb2.newPage(); const e2 = [];
  rp2.on('pageerror', e => e2.push(e.message));
  await rp2.addInitScript(([k, v]) => { if (!sessionStorage.getItem('s')) { localStorage.setItem(k, v); sessionStorage.setItem('s', '1'); } }, [KEY, rawNew]);
  await rp2.route('**/sw.js', r => r.abort());
  await rp2.goto('file://' + S + '/old/index.html#week');
  ok('R01: 새 세션 필드가 있어도 구버전 정상 동작(롤백)', e2.length === 0 && (await rp2.textContent('#weekText')).includes('주차'), e2.join(';'));
  await rb2.close();

  // ---- R02: 서비스워커 응답 저장 규칙 ----
  const idxOk = async () => q.evaluate(async (C) => { const c = await caches.open(C); const r = await c.match(new URL('index.html', location.href).href); return r ? (await r.text()).includes('운동 라이브러리') : false; }, CACHE);
  expectHttpErr = true;
  const r404 = await q.goto(URL + 'nope.html');
  ok('R02: 404 화면은 앱 캐시를 덮어쓰지 않음', r404.status() === 404 && await idxOk(), r404.status());
  fs.writeFileSync(S + '/srv/FAIL_INDEX', '1');
  const r500 = await q.goto(URL + 'index.html');
  fs.rmSync(S + '/srv/FAIL_INDEX'); expectHttpErr = false;
  ok('R02: index.html 500 응답은 캐시하지 않음', r500.status() === 500 && await idxOk(), r500.status());
  await q.goto(URL + 'robots.txt');
  ok('R02: 앱 문서가 아닌 페이지는 index로 저장하지 않음', await idxOk());
  await rc.setOffline(true);
  await q.goto(URL); await q.waitForSelector('#tabs');
  ok('R02: 실패 응답 이후에도 오프라인 앱 정상', (await q.textContent('#hdrTitle')).length > 0);
  await rc.setOffline(false);
  const scopeOnly = await q.evaluate(async (C) => (await (await caches.open(C)).keys()).every(r => new URL(r.url).pathname.startsWith('/app/')), CACHE);
  ok('R02: 앱 캐시에는 이 앱 경로(scope) 항목만 저장', scopeOnly);

  // ---- R03: manifest · 파일 · LIB · SW 일치 ----
  const libImgs = await q.evaluate(() => ({ img: LIB.filter(x => x.img).map(x => ({ id: x.id, img: x.img })), remake: IMG_REMAKE }));
  const manIds = MANIFEST.map(x => x.id).sort();
  ok('R03: manifest의 원본·썸네일 파일 모두 존재', MANIFEST.every(x => fs.existsSync(path.join(NEW, x.path)) && x.thumb && fs.existsSync(path.join(NEW, x.thumb))));
  ok('R03: LIB 이미지 = manifest 목록(app_id 일치), 없는 이미지 참조 없음', JSON.stringify(libImgs.img.map(x => x.img).sort()) === JSON.stringify(manIds) && libImgs.img.every(x => MANIFEST.find(m => m.id === x.img).app_id === x.id));
  ok('R03: 재제작 요청 표시 = manifest remake_requested', JSON.stringify([...libImgs.remake].sort()) === JSON.stringify(MANIFEST.filter(x => x.remake_requested).map(x => x.id).sort()));
  const swHas = await q.evaluate(async (C) => (await (await caches.open(C)).keys()).map(r => new URL(r.url).pathname), CACHE);
  ok('R03: SW가 manifest의 모든 이미지를 자동 프리캐시', MANIFEST.every(x => swHas.includes('/app/' + x.path) && swHas.includes('/app/' + x.thumb)));
  const prepN = await q.evaluate(() => LIB.filter(x => !x.img).length);
  ok('R03: 이미지 미확보 18종은 준비 중 유지', prepN === 18, prepN);

  // ---- R04: 안전 안내 ----
  const warns = await q.evaluate(() => Object.fromEntries(LIB.filter(x => x.warn).map(x => [x.id, x.warn])));
  ok('R04: 어시스트 딥스 — 통증·찝힘 시 즉시 중단 + 전문가 평가', /바로 멈추/.test(warns['assisted-dip']) && /전문가/.test(warns['assisted-dip']) && !/깊게 내려가지/.test(warns['assisted-dip']));
  ok('R04: 케이블·EZ바 — 손가락/손목 통증 시 중단', /손가락/.test(warns['cable-pushdown']) && /멈추/.test(warns['cable-pushdown']) && /손가락/.test(warns['lying-ez-triceps-extension']) && /멈추/.test(warns['lying-ez-triceps-extension']));
  ok('R04: 벤치 딥스 — 통증 시 중단, 기본 루틴 제외', /멈추/.test(warns['bench-dip']) && /기본 루틴에는 넣지/.test(warns['bench-dip']));
  const inRoutine = await q.evaluate(() => LIB.filter(x => x.img).some(x => x.rt));
  ok('R04: 이미지 4종(딥스·EZ바·헬스장) 모두 기본 루틴 미포함', !inRoutine);

  // ---- R05/R07: 장비·근육 메타데이터 ----
  await q.goto(URL + 'index.html#lib'); await q.waitForSelector('#libGrid .lcard'); await noMine(q);
  const ids = async () => q.$$eval('#libGrid .lcard', a => a.map(c => c.dataset.card).sort());
  await q.click('#libEquip .chip[data-eq="bench"]'); const benchIds = await ids();
  ok('R05: 벤치 필터에 덤벨+벤치 운동(a1·a7·b1) 포함', ['a1', 'a7', 'b1', 'b4', 'bench-dip'].every(i => benchIds.includes(i)), benchIds.join(','));
  await q.click('#libEquip .chip[data-eq="db"]'); const dbIds = await ids();
  ok('R05: 덤벨 필터에도 a1·a7·b1 포함(복수 장비)', ['a1', 'a7', 'b1'].every(i => dbIds.includes(i)));
  await q.click('#libEquip .chip[data-eq="bar"]'); const barIds = await ids();
  await q.click('#libEquip .chip[data-eq="bike"]'); const bikeIds = await ids();
  ok('R05: 철봉·슬링=a8, 실내자전거=c1 (소도구 묶음 해제)', JSON.stringify(barIds) === '["a8"]' && JSON.stringify(bikeIds) === '["c1"]', barIds + ' / ' + bikeIds);
  await q.click('#libEquip .chip[data-eq="all"]');
  const meta = await q.evaluate(() => { const g = id => LIB.find(x => x.id === id); return { a6: g('a6'), a8: g('a8'), b7: g('b7'), c1: g('c1') }; });
  ok('R07: 복직근(하부 강조) 표기', meta.a8.p[0] === '복직근(하부 강조)' && meta.b7.p[0] === '복직근(하부 강조)');
  ok('R07: SLR 주동근=고관절 굴곡근, 대퇴사두=무릎 편 채 유지, 목적 분리', meta.a6.p[0].startsWith('고관절 굴곡근') && meta.a6.s[0].startsWith('대퇴사두') && /대퇴사두/.test(meta.a6.goal));
  ok('R07: 실내자전거 "심폐"는 근육이 아닌 목적·효과 필드', !meta.c1.p.concat(meta.c1.s).some(m => /심폐/.test(m)) && /심폐/.test(meta.c1.goal));
  await q.click('.lopen[data-lib="a6"]');
  ok('R07: 상세에 목적·효과 표시', (await q.textContent('#modalCard')).includes('목적·효과'));
  await q.evaluate(() => hideModal());
  // 보유 장비 설정
  if (!(await q.$('#libMine.on'))) await q.click('#libMine');
  await q.click('#libMuscle .chip[data-m="arm"]');
  const armBefore = (await q.$$('#libGrid .lcard')).length;
  await q.click('#libEqSet'); await q.uncheck('#eq-ezbar'); await q.click('#eqSave');
  const armAfter = (await q.$$('#libGrid .lcard')).length;
  await q.reload(); await q.waitForSelector('#libGrid .lcard'); await q.click('#libMuscle .chip[data-m="arm"]');
  const armReload = (await q.$$('#libGrid .lcard')).length;
  ok('R05: 기본 EZ바 보유(팔 2개) → 설정에서 EZ바 해제 시 1개, 새로고침 후 유지', armBefore === 2 && armAfter === 1 && armReload === 1, `${armBefore}→${armAfter}→${armReload}`);
  await q.screenshot({ path: S + '/shots/412-r05-arm-mine.png' });
  await q.click('#libEqSet'); await q.click('#eqReset'); await q.screenshot({ path: S + '/shots/412-r05-equip-settings.png' }); await q.click('#eqSave');
  await q.click('#libMuscle .chip[data-m="arm"]');
  ok('R05: 장비 "기본값" 복원 → EZ바 포함, 팔 2개', (await q.$$('#libGrid .lcard')).length === 2 && (await q.evaluate(() => owned().includes('ezbar'))));

  // ---- R08: 접근성 / 키보드 ----
  await q.click('#libMuscle .chip[data-m="all"]');
  const nested = await q.evaluate(() => document.querySelectorAll('#libGrid button button, #libGrid [role=button], .lopen .favbtn').length);
  ok('R08: 카드 안에 중첩된 버튼·role=button 없음', nested === 0);
  await q.focus('.favbtn[data-fav="b3"]'); await q.keyboard.press('Enter');
  const favK = await q.evaluate(() => ({ fav: mem.favorites.includes('b3'), modal: document.querySelector('#modal').classList.contains('show'), focus: document.activeElement && document.activeElement.dataset.fav }));
  ok('R08: 즐겨찾기 버튼 Enter → 즐겨찾기만 토글, 상세 안 열림, 포커스 유지', favK.fav && !favK.modal && favK.focus === 'b3', JSON.stringify(favK));
  await q.keyboard.press('Space');
  const favK2 = await q.evaluate(() => ({ fav: mem.favorites.includes('b3'), modal: document.querySelector('#modal').classList.contains('show') }));
  ok('R08: 즐겨찾기 버튼 Space → 해제, 상세 안 열림', !favK2.fav && !favK2.modal);
  await q.focus('.lopen[data-lib="b3"]'); await q.keyboard.press('Enter');
  ok('R08: 카드 열기 버튼 Enter → 상세 열림', await q.evaluate(() => document.querySelector('#modal').classList.contains('show') && document.querySelector('#modalCard').textContent.includes('무릎 푸시업')));
  await q.evaluate(() => hideModal());
  const labels = await q.$$eval('#libGrid .lopen, #libGrid .favbtn', a => a.every(b => (b.getAttribute('aria-label') || '').length > 0));
  ok('R08: 카드 열기·즐겨찾기 버튼에 접근성 이름 있음', labels);
  await rc.close();


  const csp = errors.filter(e => /Content Security Policy|Refused/i.test(e));
  ok('CSP 위반 없음', csp.length === 0, csp.join(' | '));
  ok('콘솔/페이지 오류 없음', errors.length === 0, errors.join(' | '));
  await browser.close();
  fs.writeFileSync(S + '/results.json', JSON.stringify(results, null, 1));
  const f = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
