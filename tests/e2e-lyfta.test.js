// End-to-end test: legacy data → upgrade → library/PWA → rollback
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

  // ---------- 2. 같은 주소에서 새 버전으로 업데이트 ----------
  link(NEW);
  await page.reload(); // navigate = network-first → 새 index.html
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  await page.evaluate(async () => { for (let i = 0; i < 100; i++) { const k = await caches.keys(); if (k.includes('hometraining-v4') && !k.includes('hometraining-v3')) return; await new Promise(r => setTimeout(r, 150)); } });
  await page.reload();
  const keys = await page.evaluate(() => caches.keys());
  ok('SW 업데이트: v4 활성화, v3 캐시 삭제', keys.includes('hometraining-v4') && !keys.includes('hometraining-v3'), keys.join(','));
  const cached = await page.evaluate(async () => (await (await caches.open('hometraining-v4')).keys()).map(r => new URL(r.url).pathname));
  ok('SW 프리캐시에 운동 이미지 8개(썸네일+원본)', cached.filter(p => p.includes('/assets/exercises/')).length === 8, cached.filter(p => p.includes('assets')).length);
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
  ok('라이브러리: 전체 22개', (await page.$$('#libGrid .lcard')).length === 22);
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
  await page.click('#libFav');
  // 상세
  await page.click('#libMuscle .chip[data-m="arm"]');
  await page.click('.lcard[data-lib="bench-dip"]');
  await page.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.complete && i.naturalWidth === 1122; });
  const fit = await page.evaluate(() => { const i = document.querySelector('#modalCard .hero img').getBoundingClientRect(), c = document.querySelector('#modalCard').getBoundingClientRect(); return i.width <= c.width && i.height <= window.innerHeight * 0.55 && i.left >= c.left; });
  ok('상세: 이미지가 시트 안에 맞게 표시(잘림 없음)', fit);
  ok('상세: 원본 이미지 + 주의 문구', (await page.textContent('#modalCard')).includes('어깨 찝힘'));
  await page.screenshot({ path: S + '/shots/412-detail-bench-dip.png' });
  await page.evaluate(() => hideModal());
  await page.click('#libMuscle .chip[data-m="legs"]');
  await page.click('.lcard[data-lib="a1"]');
  ok('상세(루틴 운동): 이미지 준비 중 + 루틴 정보', (await page.textContent('#modalCard')).includes('이미지 준비 중') && (await page.textContent('#modalCard')).includes('루틴 A'));
  await page.screenshot({ path: S + '/shots/412-detail-a1.png' });
  await page.click('#dGo');
  ok('상세 → 루틴 A로 이동', (await page.textContent('#hdrTitle')).includes('루틴 A'));

  // ---------- 4. 백업/복원 ----------
  await page.click('#tabs button[data-v="guide"]');
  await page.click('#copyData');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const cj = JSON.parse(clip);
  ok('기록 복사(백업)에 log/inbody/favorites 포함', cj.log.length === 1 && cj.inbody.length === 1 && cj.favorites.length === 2);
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
  await page.waitForSelector('#libGrid .lcard');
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
    await p.click('#libMuscle .chip[data-m="arm"]');
    await p.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0));
    await p.screenshot({ path: S + `/shots/${w}-library-arm.png` });
    await p.click('.lcard[data-lib="lying-ez-triceps-extension"]');
    await p.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.complete && i.naturalWidth > 0; });
    await p.screenshot({ path: S + `/shots/${w}-detail-ez.png` });
    await p.evaluate(() => hideModal());
    await p.goto(URL + 'index.html#today'); await p.waitForSelector('#todayBody .card');
    await p.screenshot({ path: S + `/shots/${w}-today.png` });
    await c.close();
  }

  const csp = errors.filter(e => /Content Security Policy|Refused/i.test(e));
  ok('CSP 위반 없음', csp.length === 0, csp.join(' | '));
  ok('콘솔/페이지 오류 없음', errors.length === 0, errors.join(' | '));
  await browser.close();
  fs.writeFileSync(S + '/results.json', JSON.stringify(results, null, 1));
  const f = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
