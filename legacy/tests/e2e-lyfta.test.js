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
// R18: 실패 증거 — 열린 컨텍스트의 페이지 캡처 + c3 trace (실패 시에만 저장)
const OPEN = []; let R18FAIL = false;
async function saveFailEvidence(tag) {
  fs.mkdirSync(S + '/fail', { recursive: true });
  for (const [name, cx] of OPEN) {
    let i = 0;
    for (const pg of cx.pages()) { await pg.screenshot({ path: `${S}/fail/${tag}-${name}-${i++}.png`, fullPage: false }).catch(() => {}); }
    await cx.tracing.stop({ path: `${S}/fail/${tag}-${name}-trace.zip` }).catch(() => {});
  }
  console.error('실패 증거 저장:', S + '/fail');
}
const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info: String(info) }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (info ? ' — ' + info : '')); };
const link = (target) => { fs.rmSync(S + '/srv/app', { force: true }); fs.symlinkSync(target, S + '/srv/app'); };
const KEY = 'ht-plan-v1';
const CACHE = 'hometraining-v21@/app/';
const MANIFEST = JSON.parse(fs.readFileSync(path.join(NEW, 'assets/exercises/manifest.json'), 'utf8'));
// R15 최종 게이트(HT-024 v4): 앱 index.html 의 imgFinal 과 같은 규칙(review·final_review 모두 approved + 승인 해시 기록) — 테스트가 manifest 에서 기대값을 따로 계산
// 오늘 탭 표시 규칙(2026-12-06 사용자 결정 '라이브러리와 똑같이'): manifest 등록 + 재제작 요청 아님
const TODAY_OK = m => !!m && m.remake_requested !== true;
const R_A_FINAL = () => ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].filter(id => TODAY_OK(MANIFEST.find(m => m.app_id === id && !m.variant))).length;
const SHA = f => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const HEX64 = /^[0-9a-f]{64}$/;
const FINAL_OK = m => !!m && m.review === 'approved' && m.final_review === 'approved' && m.remake_requested === false && HEX64.test(m.sha256 || '') && HEX64.test(m.approved_sha256 || '') && m.sha256 === m.approved_sha256;
const APPROVALS = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-035_approvals.json'), 'utf8'));   // ChatGPT 최종 승인 JSON(HT-035)
const APPROVED_IDS = APPROVALS.map(a => a.id);
const QA30 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-030_IMAGE_QA.json'), 'utf8'));   // HT-030 보정 후보 QA(+Claude 반영 결과)
const QA45 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-045_IMAGE_QA.json'), 'utf8'));   // HT-045 수정본 15종
const VQA45 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-045_VIDEO_QA.json'), 'utf8'));
const QA41 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-041_IMAGE_QA.json'), 'utf8'));   // HT-041 준비·마무리 12 + 암 슬링 재제작
const HT30_ADOPT = QA30.filter(q => q.claude_ht030.decision === 'adopted').map(q => q.id);
const QA4 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-024_IMAGE_QA.json'), 'utf8'));   // v4 인계 QA(+Claude 반영 결과)
const noMine = async (pg) => { if (await pg.$('#libMine.on')) await pg.click('#libMine'); };
// R11: 캡처 전 화면의 이미지 로드·decode 완료(로딩 표시 없음)까지 기다리고, 페이드 전환은 끝난 상태로 캡처
const shot = async (pg, file, opts = {}) => {
  await pg.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; }));   // 화면 밖 lazy 이미지도 로드한 뒤 캡처(카드가 길어져도 대기 시간 초과 없게)
  await pg.waitForFunction(() => !document.querySelector('.prep.loading') && [...document.querySelectorAll('img')].every(i => i.classList.contains('ok') || !i.dataset.fallback), null, { timeout: 20000 });
  await pg.evaluate(() => Promise.all([...document.querySelectorAll('img')].map(i => i.decode().catch(() => {}))));
  await pg.screenshot({ path: file, animations: 'disabled', ...opts });
};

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
  ok('SW 업데이트: v21 활성화, 이 앱의 v3 캐시 삭제', keys.includes(CACHE) && !keys.includes('hometraining-v3'), keys.join(','));
  ok('R02: 같은 origin 다른 앱 캐시(other-app-v1, /hometraining/의 hometraining-v2) 보존', keys.includes('other-app-v1') && keys.includes('hometraining-v2'), keys.join(','));
  const cached = await page.evaluate(async (C) => (await (await caches.open(C)).keys()).map(r => new URL(r.url).pathname), CACHE);
  ok(`SW 프리캐시에 운동 이미지 ${MANIFEST.length * 2}개(manifest ${MANIFEST.length}종 썸네일+원본)`, cached.filter(p => p.includes('/assets/exercises/') && p.endsWith('.webp')).length === MANIFEST.length * 2, cached.filter(p => p.endsWith('.webp')).length);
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
  await shot(page, S + '/shots/412-inbody.png');
  await page.click('#tabs button[data-v="today"]');
  { // 구버전에서 저장된 세트 체크 그대로 화면에 복원(루틴 A 예정일엔 완료 후 같은 루틴의 1세트를 다시 눌러 해제되므로 [1] — 구버전 저장값 기준으로 비교)
    const want = ((legacy.session && legacy.session.key === sched && legacy.session.sets) || {})[firstEx] || [];
    const got = firstEx ? await page.evaluate(id => [...document.querySelectorAll(`.set.done[data-ex="${id}"]`)].map(e => +e.dataset.set).sort(), firstEx) : [];
    ok(`오늘 탭: 진행 중 세트 체크 복원(${firstEx} = 구버전 저장값 ${JSON.stringify(want)})`, !firstEx || (want.length > 0 && JSON.stringify(got) === JSON.stringify([...want].sort())), JSON.stringify({ want, got }));
  }
  await page.click('#routinePick button:nth-child(1)');
  // 세트 입력 + 타이머
  await page.click('.set[data-ex="a3"][data-set="0"]');
  const tShown = await page.$eval('#timer', e => e.classList.contains('show'));
  const t1 = await page.textContent('#timerT');
  await page.waitForTimeout(2100);
  const t2 = await page.textContent('#timerT');
  ok('세트 완료 → 휴식 타이머 시작/감소', tShown && t1 === '1:00' && t2 !== t1, `${t1} → ${t2}`);
  await page.click('#tPlus'); ok('타이머 +15초', (await page.textContent('#timerT')).startsWith('1:1'), await page.textContent('#timerT'));
  await shot(page, S + '/shots/412-today-timer.png');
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
  await page.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0 && i.classList.contains('ok')));
  const imgs = await page.$$eval('#libGrid img', a => a.map(i => ({ src: i.getAttribute('src'), w: i.naturalWidth })));
  ok('HT-015: 라이브러리 22개 카드 모두 실제 이미지(썸네일 480px) 로드', imgs.length === 22 && imgs.every(i => i.w === 480 && i.src.includes('/thumbs/')), imgs.length);
  ok('HT-015: "이미지 준비 중" 카드 0개(18종 반영), 로딩·실패 표시 없음', (await page.$$('#libGrid .prep:not(.loading):not(.failed)')).length === 0 && (await page.$$('#libGrid .prep.loading, #libGrid .prep.failed')).length === 0);
  await shot(page, S + '/shots/412-library-all.png');
  await page.click('#libMuscle .chip[data-m="arm"]');
  ok('부위 필터(팔) → 4개', (await page.$$('#libGrid .lcard')).length === 4, await page.textContent('#libTitle'));
  await shot(page, S + '/shots/412-library-arm.png');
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
  await shot(page, S + '/shots/412-detail-bench-dip.png');
  await page.evaluate(() => hideModal());
  await page.click('#libMuscle .chip[data-m="legs"]');
  await page.click('.lopen[data-lib="a1"]');
  await page.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.classList.contains('ok') && i.naturalWidth === 1122; });
  ok('HT-035: 상세(루틴 운동) 승인 이미지 + "최종 검수 완료" 표시(조건부·검수 대기·재제작 문구 없음) + 루틴 정보', (await page.getAttribute('#modalCard .hero img', 'src')).endsWith('dumbbell-hip-thrust.webp') && (await page.textContent('#modalCard')).includes('최종 검수 완료') && !(await page.textContent('#modalCard')).includes('최종 검수 대기') && !(await page.textContent('#modalCard')).includes('조건부') && !(await page.textContent('#modalCard')).includes('재제작 요청됨') && (await page.textContent('#modalCard')).includes('루틴 A'));
  await shot(page, S + '/shots/412-detail-a1.png');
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

  { // HT-016 준비: 앱 버전 표시 = sw.js VERSION, 오프라인 저장 상태
    const swv = (fs.readFileSync(path.join(NEW, 'sw.js'), 'utf8').match(/const VERSION = '([^']+)'/) || [])[1];
    await page.goto(URL + 'index.html#guide'); await page.waitForFunction(() => /오프라인 저장/.test((document.querySelector('#appVer') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
    const ver = await page.textContent('#appVer');
    ok('HT-016 준비: 가이드 탭에 앱 버전(= sw.js VERSION) + 오프라인 저장 완료 표시', ver.includes('앱 버전 ' + swv) && ver.includes('오프라인 저장 완료') && CACHE.startsWith('hometraining-' + swv + '@'), ver);
  }
  // ---------- 5. 오프라인 ----------
  await ctx.setOffline(true);
  await page.goto(URL + 'index.html#lib');
  await page.waitForSelector('#libGrid .lcard'); await noMine(page);
  await page.click('#libMuscle .chip[data-m="arm"]');
  await page.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0 && i.classList.contains('ok')), null, { timeout: 5000 });
  ok('오프라인: 앱 열림 + 운동 이미지 표시', (await page.$$('#libGrid img')).length === 4);
  await shot(page, S + '/shots/412-offline-library.png');
  await page.goto(URL + 'index.html#today'); await page.waitForSelector('#todayBody .card');
  await page.evaluate(() => { curKey = 'A'; renderToday(); });
  const offExp = R_A_FINAL();
  await page.evaluate(async () => { for (const e of document.querySelectorAll('#todayBody .ex .exPic[data-img]')) { e.scrollIntoView({ block: 'center' }); for (let t = 0; t < 40; t++) { const i = e.querySelector('img'); if (!i || i.classList.contains('ok') || e.querySelector('.failed')) break; await new Promise(z => setTimeout(z, 100)); } } window.scrollTo(0, 0); });   // loading=lazy: 카드마다 화면에 보이게 해서 로드
  await page.waitForFunction((n) => document.querySelectorAll('#todayBody .ex .exPic img.ok').length >= n, offExp, { timeout: 8000 }).catch(() => {});
  const offGot = await page.evaluate(() => ({ meta: !!IMG_META && Object.keys(IMG_META).length, ok: document.querySelectorAll('#todayBody .ex .exPic img.ok').length }));
  const offAnim = await page.evaluate(() => [...document.querySelectorAll('#todayBody [data-anim]')].filter(el => /^a\d$/.test(el.dataset.anim)).length);
  ok('오프라인: manifest 를 캐시에서 읽고, 오늘 탭 이미지 = 등록·재제작 아님 수(라이브러리와 동일) · 나머지는 개념도', offGot.meta > 0 && offGot.ok === offExp && offAnim === 9 - offExp, JSON.stringify({ ...offGot, expected: offExp, anim: offAnim }));
  await page.evaluate(() => { const i = document.querySelector('#todayBody .ex .exPic img.ok'); if (i) i.closest('.ex').scrollIntoView({ block: 'start' }); });
  await shot(page, S + '/shots/412-offline-today.png');
  { // R15(HT-027): 오프라인에서도 같은 승인 조건(가상 승인 정보를 화면 메모리에만 넣고 확인 후 원복)
    const GMo = 'dumbbell-good-morning-hug', WSo = 'wall-squat';
    const shaOf = id => SHA(path.join(NEW, MANIFEST.find(m => m.id === id).path));
    const off = await page.evaluate(async ({ gm, ws, hg, hw }) => {
      const orig = IMG_META, out = {};
      const run = async (label, mut) => {
        const m = JSON.parse(JSON.stringify(orig));
        for (const [id, h] of [[gm, hg], [ws, hw]]) Object.assign(m[id], { review: 'approved', final_review: 'approved', remake_requested: false, sha256: h, approved_sha256: h });
        mut(m); IMG_META = m; curKey = 'A'; renderToday();
        const sel = id => document.querySelector('#todayBody .ex .exPic[data-img="' + id + '"]');
        let loaded = null;
        if (sel(gm)) { for (let t = 0; t < 50 && loaded === null; t++) { const i = sel(gm).querySelector('img'); if (i && i.classList.contains('ok')) loaded = true; else if (sel(gm).querySelector('.failed')) loaded = false; else await new Promise(r => setTimeout(r, 100)); } }
        out[label] = { gm: !!sel(gm), ws: !!sel(ws), loaded };
      };
      await run('ok', () => {});
      await run('mismatch', m => { m[gm].approved_sha256 = '0'.repeat(64); });
      await run('badfmt', m => { m[gm].sha256 = m[gm].approved_sha256 = m[gm].sha256.toUpperCase(); });
      await run('nosha', m => { delete m[gm].sha256; });
      await run('noremake', m => { delete m[gm].remake_requested; });
      await run('remake', m => { m[gm].remake_requested = true; });
      IMG_META = orig; renderToday(); return out;
    }, { gm: GMo, ws: WSo, hg: shaOf(GMo), hw: shaOf(WSo) });
    ok('오프라인: 오늘 탭 표시는 승인 해시 상태와 무관(라이브러리와 동일) — 캐시 이미지 로드, remake_requested true 면만 미표시(온라인과 같은 규칙)', off.ok.gm && off.ok.loaded === true && off.ok.ws && ['mismatch', 'badfmt', 'nosha', 'noremake'].every(k => off[k].gm && off[k].ws) && !off.remake.gm && off.remake.ws, JSON.stringify(off));
  }
  { // HT-035/오프라인: 실제 manifest(SW 캐시)로 승인 6종 표시·캐시 로드
    const offReal = await page.evaluate(async () => {
      const w0 = JSON.stringify(mem.weights), k0 = curKey, got = {};
      for (const [key, wts] of [['A', { a3: 1, a7: 1, a8: 2 }], ['A', {}], ['B', {}], ['C', {}]]) {
        curKey = key; mem.weights = wts; renderToday();
        for (const e of document.querySelectorAll('#todayBody .ex .exPic[data-img]')) { e.scrollIntoView({ block: 'center' }); for (let t = 0; t < 40; t++) { const i = e.querySelector('img'); if (!i || i.classList.contains('ok') || e.querySelector('.failed')) break; await new Promise(z => setTimeout(z, 100)); } }
        document.querySelectorAll('#todayBody .ex .exPic[data-img]').forEach(e => { got[e.dataset.img] = !!(e.querySelector('img') || {}).classList?.contains('ok'); });
      }
      mem.weights = JSON.parse(w0); curKey = k0; renderToday(); return { got, approved: Object.values(IMG_META).filter(m => m.final_review === 'approved').length };
    });
    ok('HT-035(실제 manifest)/오프라인: 캐시된 manifest(승인 6종 기록) 사용, 오늘 탭 그림 모두 SW 캐시에서 로드(승인 6종 포함), 재제작 요청 그림 표시 0', offReal.approved === 6 && APPROVED_IDS.every(id => offReal.got[id] === true) && Object.values(offReal.got).every(v => v === true) && Object.keys(offReal.got).every(id => TODAY_OK(MANIFEST.find(m => m.id === id))) && Object.keys(offReal.got).length >= 15, JSON.stringify(offReal));
  }
  { // HT-034/오프라인: (가상) 승인 6종을 화면 메모리에만 넣고 캐시(SW)에서 이미지 로드 확인 후 원복
    const six = ['towel-hamstring-curl', 'reverse-crunch', 'band-side-lying-leg-raise', 'stationary-bike', 'box-squat-bench', 'dumbbell-hip-thrust'];
    const offSix = await page.evaluate(async (six) => {
      const orig = IMG_META, w0 = JSON.stringify(mem.weights), k0 = curKey;
      const m = JSON.parse(JSON.stringify(orig)); six.forEach(id => Object.assign(m[id], { review: 'approved', final_review: 'approved', remake_requested: false, approved_sha256: m[id].sha256 })); IMG_META = m;
      const got = {};
      for (const [key, wts] of [['A', { a3: 1, a7: 1, a8: 2 }], ['B', {}], ['C', {}]]) {
        curKey = key; mem.weights = wts; renderToday();
        for (const e of document.querySelectorAll('#todayBody .ex .exPic[data-img]')) { e.scrollIntoView({ block: 'center' }); for (let t = 0; t < 40; t++) { const i = e.querySelector('img'); if (!i || i.classList.contains('ok') || e.querySelector('.failed')) break; await new Promise(z => setTimeout(z, 100)); } }   // loading=lazy
        document.querySelectorAll('#todayBody .ex .exPic[data-img]').forEach(e => { got[e.dataset.img] = !!(e.querySelector('img') || {}).classList?.contains('ok'); });
      }
      IMG_META = orig; mem.weights = JSON.parse(w0); curKey = k0; renderToday(); return got;
    }, six);
    ok('HT-034(가상 승인 6종)/오프라인: 승인 6종 모두 SW 캐시에서 로드, 재제작(암 슬링) 표시 0', six.every(id => offSix[id] === true) && Object.keys(offSix).every(id => TODAY_OK(MANIFEST.find(m => m.id === id))), JSON.stringify(offSix));
  }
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
    await p.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0 && i.classList.contains('ok')));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`${w}px: 가로 스크롤 없음`, overflow <= 0, overflow);
    const navOk = await p.$$eval('#tabs button', bs => bs.every(b => b.scrollWidth <= b.clientWidth + 1));
    ok(`${w}px: 하단 탭 5개 텍스트 잘림 없음`, navOk);
    await shot(p, S + `/shots/${w}-library-all.png`);
    await noMine(p); await p.click('#libMuscle .chip[data-m="arm"]');
    await p.waitForFunction(() => [...document.querySelectorAll('#libGrid img')].every(i => i.complete && i.naturalWidth > 0 && i.classList.contains('ok')));
    await shot(p, S + `/shots/${w}-library-arm.png`);
    await p.click('.lopen[data-lib="lying-ez-triceps-extension"]');
    await p.waitForFunction(() => { const i = document.querySelector('#modalCard .hero img'); return i && i.complete && i.naturalWidth > 0; });
    await shot(p, S + `/shots/${w}-detail-ez.png`);
    await p.evaluate(() => hideModal());
    await p.goto(URL + 'index.html#today'); await p.waitForSelector('#todayBody .card');
    await shot(p, S + `/shots/${w}-today.png`);
    await c.close();
  }

  // ================= PR #1 검수 회귀 테스트 =================
  const rc = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const q = await rc.newPage();
  q.on('pageerror', e => errors.push('regress ' + e.message));
  let expectHttpErr = false; // R02에서 일부러 만든 404/500만 제외
  q.on('console', m => { if (m.type() === 'error' && !(expectHttpErr && /status of (404|500)/.test(m.text()))) errors.push('regress ' + m.text() + ' @ ' + ((m.location() || {}).url || '')); });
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
    const x = JSON.parse(localStorage.getItem(k)); x.session = { date: y, key: 'A', warm: [0], cool: [], sets: { a1: [0, 1, 2] } }; x.parked = {}; delete x.pending; x.pendings = {};
    x.log = x.log.filter(l => l.date !== y); localStorage.setItem(k, JSON.stringify(x)); return y;
  }, KEY);
  const yday = await seedYesterday();
  await q.reload(); await q.waitForSelector('#todayBody .card');
  ok('R01: 어제 미완료 세션 → 저장/버리기 안내 표시', (await q.textContent('#pendingCard')).includes('3/') , (await q.textContent('#pendingCard')).replace(/\s+/g, ' '));
  await shot(q, S + '/shots/412-r01-pending.png');
  await q.click('[data-psave]');
  let mm = await q.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('R01: "그날 기록으로 저장" → 어제 날짜 기록 생성, 안내 사라짐', mm.log.some(l => l.date === yday && l.key === 'A' && l.done === 3) && Object.keys(mm.pendings || {}).length === 0 && !(await q.$('#pendingCard')));
  await seedYesterday(); await q.reload(); await q.waitForSelector('#pendingCard');
  await q.click('[data-pdrop]'); await q.click('#pendDropOk');
  mm = await q.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  ok('R01: "버리기" 확인 후 삭제', Object.keys(mm.pendings || {}).length === 0 && !mm.log.some(l => l.date === yday) && !(await q.$('#pendingCard')));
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
  await q.waitForFunction(() => IMG_META !== null);
  const libImgs = await q.evaluate(() => ({ img: LIB.filter(x => x.img).map(x => ({ id: x.id, img: x.img })), metaIds: Object.keys(IMG_META).sort(), status: Object.fromEntries(LIB.filter(x => x.img).map(x => [x.img, imgStatus(x.img)])),
    vars: LIB.flatMap(x => (x.variants || []).map(v => ({ owner: x.id, rt: x.rt, n: v.n, img: v.img || null, p: v.p, s: v.s, c: v.c, yt: v.yt, note: v.note }))), c1: LIB.find(x => x.id === 'c1'), warm: [...WARMUP, WARMUP_B, ...COOLDOWN].filter(x => x.img).map(x => ({ id: x.id, img: x.img })) }));
  const manIds = MANIFEST.map(x => x.id).sort();
  const dims = await q.evaluate(async (paths) => Promise.all(paths.map(p => new Promise(r => { const i = new Image(); i.onload = () => r([p, i.naturalWidth, i.naturalHeight]); i.onerror = () => r([p, 0, 0]); i.src = p; }))), MANIFEST.map(x => x.path));
  ok('HT-015: manifest 원본은 모두 납품 규격 1122×1402 (RGBA·투명은 tools/make-thumbs.py가 검사)', dims.every(([, w, h]) => w === 1122 && h === 1402), JSON.stringify(dims.filter(([, w, h]) => w !== 1122 || h !== 1402)));
  const reqIds = [...fs.readFileSync(path.join(NEW, 'ai_workspace/IMAGE_REQUEST.md'), 'utf8').matchAll(/\| ([\w-]+)\.webp \|/g)].map(m => m[1]);
  ok('HT-015: 요청 목록 중 실제 파일이 없는 이미지는 manifest에 등록되지 않음', reqIds.every(id => { const m = MANIFEST.find(z => z.id === id); return !m || fs.existsSync(path.join(NEW, m.path)); }) && reqIds.length >= 18, reqIds.length);
  ok('R03: manifest의 원본·썸네일 파일 모두 존재', MANIFEST.every(x => fs.existsSync(path.join(NEW, x.path)) && x.thumb && fs.existsSync(path.join(NEW, x.thumb))));
  const usedIds = [...new Set([...libImgs.img.map(x => x.img), ...libImgs.vars.filter(v => v.img).map(v => v.img), ...libImgs.warm.map(x => x.img)])].sort();
  ok('HT-041: 준비운동 5·마무리 7 그림 = manifest(app_id = 항목 id, asset_type warmup/cooldown)', libImgs.warm.length === 12 && libImgs.warm.every(x => { const m = MANIFEST.find(z => z.id === x.img); return m && m.app_id === x.id && /^(warmup|cooldown)$/.test(m.asset_type); }), JSON.stringify(libImgs.warm));
  ok('HT-041: 납품 13종 파일 SHA-256 = 인계 QA = manifest sha256(HT-045 로 교체된 항목은 이전 해시 기록 확인), 승인 해시 없음(승인 JSON 미수령)', QA41.length === 13 && QA41.every(q => { const m = MANIFEST.find(z => z.id === q.id); if (m && m.ht045) return m.app_id === q.app_id && m.ht045.previous.sha256 === q.sha256 && SHA(path.join(NEW, m.path)) === m.sha256; return m && m.app_id === q.app_id && SHA(path.join(NEW, m.path)) === q.sha256 && m.sha256 === q.sha256 && !('approved_sha256' in m) && m.final_review === 'pending_chatgpt'; }));
  ok('R03: LIB·대체 동작·준비/마무리 이미지 = manifest 목록, 없는 이미지 참조 없음', JSON.stringify(usedIds) === JSON.stringify(manIds), usedIds.join(','));
  ok('R03: 운동 이미지의 app_id = LIB 운동', libImgs.img.every(x => MANIFEST.find(m => m.id === x.img).app_id === x.id));
  const varOk = libImgs.vars.filter(v => v.img).every(v => { const m = MANIFEST.find(z => z.id === v.img); return (m.app_id === v.owner && m.variant === v.n) || (m.shared_with || []).some(w => w.app_id === v.owner && w.variant === v.n); });
  ok('R16: 대체 동작 이미지는 manifest에 그 대체 동작으로 등록(variant) 또는 공유(shared_with) 명시', varOk && libImgs.vars.filter(v => v.img).length === 5, JSON.stringify(libImgs.vars.map(v => v.n + ':' + v.img)));
  ok('R16: 모든 대체 동작에 자세 설명·주동근·영상 검색어·안전 메모', libImgs.vars.length === 5 && libImgs.vars.every(v => v.c && v.c.length > 20 && v.p.length && v.yt && v.note), JSON.stringify(libImgs.vars.map(v => v.n)));
  const shared = libImgs.vars.find(v => v.img === 'reverse-crunch'), b7 = MANIFEST.find(m => m.id === 'reverse-crunch');
  ok('R16: 이미지 공유 대체 동작(a8 바닥 리버스 크런치)의 근육 = 원 운동(b7) 근육', JSON.stringify(shared.p) === JSON.stringify(b7.muscles.primary) && JSON.stringify(shared.s) === JSON.stringify(b7.muscles.secondary));
  ok('R16/HT-021: manifest 근육 정보 = LIB(대체 동작은 variant) 주동근·보조근', MANIFEST.every(m => { const v = m.variant ? libImgs.vars.find(z => z.owner === m.app_id && z.n === m.variant) : null; return m.muscles && Array.isArray(m.muscles.primary) && (v ? JSON.stringify(v.p) === JSON.stringify(m.muscles.primary) : true); }));
  ok('R15: 앱이 읽은 승인 정보 = manifest 전체 항목', JSON.stringify(libImgs.metaIds) === JSON.stringify(manIds));
  ok('R03/R15: 상태 표시 = manifest (최종 검수 완료/대기·조건부·임시·재제작 요청)', Object.entries(libImgs.status).every(([id, t]) => { const m = MANIFEST.find(z => z.id === id); const fin = FINAL_OK({ ...m, remake_requested: false }); return t.includes('재제작 요청됨') === !!m.remake_requested && t.includes('최종 검수 완료') === fin && t.includes('최종 검수 대기') === !fin && t.includes('임시 이미지') === (m.review === 'provisional') && t.includes('조건부') === (m.review === 'conditional' || m.final_review === 'conditional'); }) && libImgs.status['bench-dip'].includes('조건부'), JSON.stringify(libImgs.status['bench-dip']));
  const V4_ADOPT = QA4.filter(q => q.claude_v4 && q.claude_v4.decision === 'adopted').map(q => q.id), V4_KEEP = QA4.filter(q => q.claude_v4 && q.claude_v4.decision === 'not_adopted').map(q => q.id);
  ok('HT-024 v4: QA 12종 = 반영 9 + 미채택 3, 임시(provisional) 0개, 재제작 요청 0(암 슬링은 HT-041 재제작본 반영)', QA4.length === 12 && V4_ADOPT.length === 9 && V4_KEEP.length === 3 && !MANIFEST.some(m => m.review === 'provisional') && MANIFEST.filter(m => m.remake_requested).length === 0, JSON.stringify({ adopt: V4_ADOPT, keep: V4_KEEP, remake: MANIFEST.filter(m => m.remake_requested).map(m => m.id) }));
  const HT41_REPL = MANIFEST.filter(m => m.ht041 && m.ht041.previous_sha256).map(m => m.id);
  const V4_NOW = V4_ADOPT.filter(id => !HT30_ADOPT.includes(id) && !HT41_REPL.includes(id));
  ok('HT-024 v4: 반영 9종 중 HT-030·HT-041로 교체되지 않은 5종 파일 SHA-256 = v4 QA 해시 = manifest sha256', V4_NOW.length === 5 && V4_NOW.every(id => { const m = MANIFEST.find(z => z.id === id), q = QA4.find(z => z.id === id); return SHA(path.join(NEW, m.path)) === q.sha256 && m.sha256 === q.sha256; }), V4_NOW.filter(id => SHA(path.join(NEW, MANIFEST.find(z => z.id === id).path)) !== QA4.find(z => z.id === id).sha256).join(','));
  const R6 = { pose: ['towel-hamstring-curl', 'reverse-crunch', 'band-side-lying-leg-raise', 'stationary-bike', 'box-squat-bench'], cond: ['dumbbell-floor-press', 'bench-dip'], rev: [] };
  ok('HT-024 v4: v4 그대로인 5종 = v4 출처·비교 메모 + review pending 또는 HT-035 최종 승인, HT-030 교체 3종은 v4 기록을 v4_history 로 보존', V4_NOW.every(id => { const m = MANIFEST.find(z => z.id === id); return (m.review === 'pending' || FINAL_OK(m)) && /v4/.test(m.source) && m.v4_note && m.claude_compare_v4; }) && HT30_ADOPT.every(id => { const h = MANIFEST.find(z => z.id === id).v4_history; return h && h.v4_note && h.claude_compare_v4; }));
  { // HT-034: 승인 대상 6종의 앱 매핑(기본 동작 img / 대체 동작 variants[].img) 확인
    const html = fs.readFileSync(path.join(NEW, 'index.html'), 'utf8');
    const lib = id => (html.match(new RegExp("\\{id:'" + id + "',m:'[^\\n]*")) || [''])[0];   // LIB 항목(m: 부위 키가 바로 뒤)
    const base = (id, img) => new RegExp("\\{id:'" + id + "'[^\\n]*?,img:'" + img + "'").test(lib(id).replace(/variants:\[.*$/, ''));
    const vari = (id, n, img) => lib(id).includes("{n:'" + n + "',img:'" + img + "'");
    const MAP = { a1: base('a1', 'dumbbell-hip-thrust'), a3v: vari('a3', '벤치 박스 스쿼트', 'box-squat-bench'), a5: base('a5', 'band-side-lying-leg-raise'), a7v: vari('a7', '수건 햄스트링 컬', 'towel-hamstring-curl'), a8v: vari('a8', '바닥 리버스 크런치', 'reverse-crunch'), b7: base('b7', 'reverse-crunch'), c1: base('c1', 'stationary-bike') };
    ok('HT-034: 승인 대상 6종 매핑 — a1·a5·b7·c1 기본 동작, a3(벤치 박스 스쿼트)·a7(수건 햄스트링 컬)·a8(바닥 리버스 크런치) 대체 동작', Object.values(MAP).every(Boolean), JSON.stringify(MAP));
  }
  ok('HT-030: 후보 4종 = 반영 3(floor-press·bench-dip·hip-thrust) + 미채택 1(암 슬링)', QA30.length === 4 && JSON.stringify(HT30_ADOPT.sort()) === JSON.stringify(['bench-dip', 'dumbbell-floor-press', 'dumbbell-hip-thrust']), JSON.stringify(HT30_ADOPT));
  ok('HT-030: 반영 3종 파일 SHA-256 = 인계 QA 해시 = manifest sha256, 이전 해시 기록', HT30_ADOPT.every(id => { const m = MANIFEST.find(z => z.id === id), q = QA30.find(z => z.id === id); return SHA(path.join(NEW, m.path)) === q.sha256 && m.sha256 === q.sha256 && m.ht030.decision === 'adopted' && /^[0-9a-f]{64}$/.test(m.ht030.previous_sha256) && m.ht030.previous_sha256 !== q.sha256; }));
  ok('HT-030/035: 반영 3종 — floor-press·bench-dip 은 conditional(승인 해시 없음), hip-thrust 는 HT-035 최종 승인', HT30_ADOPT.every(id => { const m = MANIFEST.find(z => z.id === id); return /HT-030/.test(m.source) && m.remake_requested === false && (APPROVED_IDS.includes(id) ? FINAL_OK(m) : m.review === 'pending' && m.final_review === 'conditional' && !('approved_sha256' in m)); }) && APPROVED_IDS.includes('dumbbell-hip-thrust'));
  ok('HT-030/041/045: 암 슬링 니레이즈 — HT-030 후보 미채택 기록·HT-041 교체 기록 유지, HT-045 수정본 → 지금은 HT-050 사선 시안(remake 해제, 최종 승인 대기)', (() => { const m = MANIFEST.find(z => z.id === 'hanging-knee-raise-arm-sling'), q41 = QA41.find(z => z.id === m.id), q45 = QA45.find(z => z.id === m.id); return m.ht051 && m.ht051.previous.sha256 === q45.sha256 && SHA(path.join(NEW, m.path)) === m.sha256 && /-ht050\.webp$/.test(m.path) && m.ht030.decision === 'not_adopted' && m.ht041.decision === 'adopted' && m.ht045.previous.sha256 === q41.sha256 && m.remake_requested === false && m.final_review === 'pending_chatgpt' && !('approved_sha256' in m); })());
  ok('HT-027 6차 판정 반영: 자세 통과 5종(→ HT-035 최종 승인) · 조건부 2종 conditional · 보정 필요였던 2종은 HT-030(힙 쓰러스트)·HT-041(암 슬링)로 교체', R6.pose.every(id => { const m = MANIFEST.find(z => z.id === id); return FINAL_OK(m) && m.chatgpt_6th.verdict === 'pose_passed_pending_original'; }) && R6.cond.every(id => { const m = MANIFEST.find(z => z.id === id); return m.final_review === 'conditional' && m.remake_requested === false && m.chatgpt_6th.verdict === 'conditional'; }) && R6.rev.every(id => { const m = MANIFEST.find(z => z.id === id); return m.final_review === 'revision_required' && m.remake_requested === true && m.chatgpt_6th.verdict === 'revision_required'; }));
  ok('HT-027: 미채택 3종 기존 유지 동의 · band-clamshell 보정 검토 기록 · 6차 시점 approved_sha256 미발급 기록 · 승인 해시는 HT-035 승인 6종에만', V4_KEEP.every(id => MANIFEST.find(z => z.id === id).chatgpt_6th.verdict === 'keep_existing') && MANIFEST.find(z => z.id === 'band-clamshell').chatgpt_6th.verdict === 'correction_review' && MANIFEST.filter(m => 'approved_sha256' in m).every(m => APPROVED_IDS.includes(m.id)) && MANIFEST.filter(m => m.chatgpt_6th).every(m => m.chatgpt_6th.approved_sha256_issued === false));
  ok('HT-024 v4: 미채택 3종은 기존 파일 유지(해시가 v4와 다름) + 사유 기록', V4_KEEP.every(id => { const m = MANIFEST.find(z => z.id === id), q = QA4.find(z => z.id === id); return m.v4_candidate && m.v4_candidate.decision === 'not_adopted' && m.v4_candidate.reason && SHA(path.join(NEW, m.path)) !== q.sha256 && m.v4_candidate.sha256 === q.sha256; }), V4_KEEP.join(','));
  ok('HT-024 v4: manifest 모든 항목 sha256 = 실제 파일 해시', MANIFEST.every(m => m.sha256 === SHA(path.join(NEW, m.path))));
  ok('HT-035: final_review approved = ChatGPT 승인 JSON 6종과 정확히 같음(나머지 미승인), 모든 항목에 final_review 명시', MANIFEST.every(m => m.final_review) && JSON.stringify(MANIFEST.filter(m => m.final_review === 'approved').map(m => m.id).sort()) === JSON.stringify([...APPROVED_IDS].sort()) && APPROVED_IDS.length === 6, JSON.stringify(MANIFEST.filter(m => m.final_review === 'approved').map(m => m.id)));
  ok('HT-035: 승인 6종 approved_sha256 = 승인 JSON 값 = manifest sha256 = 실제 파일 해시, approval 기록(chatgpt), 앱 게이트 통과', APPROVALS.every(a => { const m = MANIFEST.find(z => z.id === a.id); return m.approved_sha256 === a.approved_sha256 && m.sha256 === a.approved_sha256 && SHA(path.join(NEW, m.path)) === a.approved_sha256 && m.approval && m.approval.by === 'chatgpt' && FINAL_OK(m); }));
  const vfy = require('child_process').spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--verify-approvals'], { encoding: 'utf8' });
  ok('R15: 승인 무결성 검사(--verify-approvals) 통과 — 현재 문제 0건', vfy.status === 0 && /문제 0건/.test(vfy.stdout), vfy.stdout.trim());
  { // R15(HT-027): 실제 파일 해시 = manifest sha256 = approved_sha256, 형식·remake_requested 검사(가상 저장소)
    const cp = require('child_process');
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ht-approve-')); fs.mkdirSync(path.join(tmp, 'assets/exercises'), { recursive: true });
    const one = MANIFEST.find(m => m.id === 'wall-squat'); fs.copyFileSync(path.join(NEW, one.path), path.join(tmp, one.path));
    const H = SHA(path.join(NEW, one.path)), MF = path.join(tmp, 'assets/exercises/manifest.json');
    const okItem = () => ({ ...one, review: 'approved', final_review: 'approved', remake_requested: false, sha256: H, approved_sha256: H });
    const run = (mut) => { const x = okItem(); mut(x); fs.writeFileSync(MF, JSON.stringify([x])); return cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--verify-approvals', MF], { encoding: 'utf8' }); };
    const V = {
      good: run(() => {}),
      mismatch: run(x => { x.approved_sha256 = '0'.repeat(64); }),
      none: run(x => { x.approved_sha256 = ''; }),
      upper: run(x => { x.sha256 = x.approved_sha256 = H.toUpperCase(); }),
      short: run(x => { x.sha256 = x.approved_sha256 = H.slice(0, 40); }),
      nosha: run(x => { delete x.sha256; }),
      stale: run(x => { x.sha256 = x.approved_sha256 = 'f'.repeat(64); }),
      noremake: run(x => { delete x.remake_requested; }),
      remake: run(x => { x.remake_requested = true; }),
      review: run(x => { x.review = 'pending'; }),
    };
    const sum = Object.entries(V).map(([k, r]) => k + ':' + r.status).join(' ');
    ok('R15(HT-027): --verify-approvals 정상 승인 해시(파일=sha256=approved) 통과', V.good.status === 0 && /문제 0건/.test(V.good.stdout), sum);
    ok('R15(HT-027): --verify-approvals 승인 해시 불일치·승인 해시 없음 → 실패', V.mismatch.status === 1 && /승인 해시 불일치/.test(V.mismatch.stdout) && V.none.status === 1 && /approved_sha256 없음/.test(V.none.stdout), sum);
    ok('R15(HT-027): --verify-approvals 해시 형식 오류(대문자·길이)·sha256 누락 → 실패', V.upper.status === 1 && /형식 오류/.test(V.upper.stdout) && V.short.status === 1 && /형식 오류/.test(V.short.stdout) && V.nosha.status === 1 && /sha256 없음/.test(V.nosha.stdout), sum);
    ok('R15(HT-027): --verify-approvals 실제 파일 ≠ manifest sha256(=approved)이면 실패', V.stale.status === 1 && /파일 해시 변경/.test(V.stale.stdout), V.stale.stdout.trim());
    ok('R15(HT-027): --verify-approvals remake_requested 누락·true, review 미승인 → 실패', V.noremake.status === 1 && /remake_requested 누락/.test(V.noremake.stdout) && V.remake.status === 1 && V.review.status === 1, sum);
    // 변경 파일 승인 초기화: 승인 후 파일을 바꾸고 make-thumbs.py 일반 실행 → 승인 해제
    fs.writeFileSync(MF, JSON.stringify([okItem()]));
    const other = MANIFEST.find(m => m.id === 'crunch'); fs.copyFileSync(path.join(NEW, other.path), path.join(tmp, one.path));
    const gen = cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py')], { encoding: 'utf8', env: { ...process.env, HT_ROOT: tmp } });
    const after = JSON.parse(fs.readFileSync(MF, 'utf8'))[0];
    const vAfter = cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--verify-approvals', MF], { encoding: 'utf8' });
    ok('R15(HT-027): 승인 후 파일이 바뀌면 make-thumbs.py 가 승인 초기화(final_review pending_chatgpt, approved_sha256 삭제, sha256 갱신) → 무결성 통과', gen.status === 0 && /승인 초기화/.test(gen.stdout) && after.final_review === 'pending_chatgpt' && after.review === 'pending' && !('approved_sha256' in after) && after.sha256 === SHA(path.join(NEW, other.path)) && after.approval_reset && vAfter.status === 0, JSON.stringify({ st: gen.status, out: gen.stdout.trim().split('\n').slice(-2), fr: after.final_review, reset: after.approval_reset }));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  { // HT-033/034: 승인 JSON 반영 도구(tools/apply-approvals.py) — 가상 저장소에서만 시험(실제 manifest 에는 ChatGPT 승인 JSON 없이 쓰지 않음)
    const cp = require('child_process');
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ht-apply-')); fs.mkdirSync(path.join(tmp, 'assets/exercises'), { recursive: true });
    const two = ['wall-squat', 'crunch'].map(id => JSON.parse(JSON.stringify(MANIFEST.find(m => m.id === id))));
    two.forEach(m => { fs.copyFileSync(path.join(NEW, m.path), path.join(tmp, m.path)); delete m.approved_sha256; m.review = 'pending'; m.final_review = 'pending_chatgpt'; });
    const MF = path.join(tmp, 'assets/exercises/manifest.json'), AJ = path.join(tmp, 'approval.json');
    const reset = () => fs.writeFileSync(MF, JSON.stringify(two, null, 2));
    const H = id => SHA(path.join(NEW, MANIFEST.find(m => m.id === id).path));
    const run = (list, expect, apply) => { reset(); fs.writeFileSync(AJ, JSON.stringify(list)); const r = cp.spawnSync('python3', [path.join(NEW, 'tools/apply-approvals.py'), AJ, '--expect', expect, ...(apply ? ['--apply'] : [])], { encoding: 'utf8', env: { ...process.env, HT_ROOT: tmp } }); return { ...r, man: JSON.parse(fs.readFileSync(MF, 'utf8')) }; };
    const good = [{ id: 'wall-squat', approved_sha256: H('wall-squat') }, { id: 'crunch', approved_sha256: H('crunch') }];
    const untouched = r => r.man.every(m => m.final_review === 'pending_chatgpt' && !('approved_sha256' in m));
    const dry = run(good, 'wall-squat,crunch', false);
    ok('HT-034: 승인 JSON 검사(쓰기 없음) — 해시 일치하면 통과, manifest 그대로', dry.status === 0 && /모두 통과/.test(dry.stdout) && untouched(dry), dry.stdout.trim().split('\n').pop());
    const app = run(good, 'wall-squat,crunch', true);
    fs.writeFileSync(MF, JSON.stringify(app.man));
    const vf = cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--verify-approvals', MF], { encoding: 'utf8' });
    ok('HT-034: 승인 JSON 반영(--apply) → review·final_review approved, remake_requested false, approved_sha256 = 파일 해시, 무결성 통과, 앱 게이트 통과', app.status === 0 && app.man.every(m => FINAL_OK(m) && m.approved_sha256 === H(m.id) && m.approval && m.approval.by === 'chatgpt') && vf.status === 0, app.stdout.trim().split('\n').pop());
    const bad = {
      mismatch: run([{ id: 'wall-squat', approved_sha256: H('crunch') }, good[1]], 'wall-squat,crunch', true),
      upper: run([{ id: 'wall-squat', approved_sha256: H('wall-squat').toUpperCase() }, good[1]], 'wall-squat,crunch', true),
      missing: run([good[0]], 'wall-squat,crunch', true),
      extra: run(good, 'wall-squat', true),
      dup: run([good[0], good[0], good[1]], 'wall-squat,crunch', true),
      notApproved: run([{ ...good[0], final_review: 'conditional' }, good[1]], 'wall-squat,crunch', true),
      unknown: run([...good, { id: 'no-such-image', approved_sha256: '0'.repeat(64) }], 'wall-squat,crunch,no-such-image', true),
    };
    ok('HT-034: 해시 불일치·형식 오류·목록 누락/초과·중복·승인 아닌 상태·없는 id → 전부 거부, 일부도 반영하지 않음(manifest 그대로)', Object.values(bad).every(r => r.status === 1 && /변경 없음/.test(r.stdout) && untouched(r)), Object.entries(bad).map(([k, r]) => k + ':' + r.status).join(' '));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const chk = require('child_process').spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--check', ...MANIFEST.map(m => path.join(NEW, m.path))], { encoding: 'utf8' });
  const fixed6 = ['cable-pushdown', 'assisted-dip'];   // HT-025 여백 보정본(v4 미채택으로 유지)
  const chkLines = chk.stdout.trim().split('\n');
  ok('HT-024: 이미지 규격 검사 전체 합격(경고는 기록) + 여백 보정 2종은 흰 외곽·여백 경고 없음', chk.status === 0 && chkLines.length === MANIFEST.length && chkLines.every(l => l.startsWith('합격')) && fixed6.every(id => { const l = chkLines.find(x => x.includes('/' + id + '.webp')); return l && !/흰 외곽|여백/.test(l); }), chkLines.filter(l => /경고|불합격/.test(l)).map(l => l.replace(/^.*exercises\//, '')).join(' | '));
  const bike = MANIFEST.find(m => m.id === 'stationary-bike');
  ok('R17: 실내자전거 주동근 = 대퇴사두·둔근, 심폐 지구력은 목적 필드', bike.primary_muscle === 'quadriceps_glutes' && bike.purpose === 'cardio_endurance' && JSON.stringify(libImgs.c1.p) === '["대퇴사두","둔근"]' && /심폐/.test(libImgs.c1.goal) && !libImgs.c1.p.some(t => /심폐/.test(t)));
  const swHas = await q.evaluate(async (C) => (await (await caches.open(C)).keys()).map(r => new URL(r.url).pathname), CACHE);
  ok('R03: SW가 manifest의 모든 이미지를 자동 프리캐시', MANIFEST.every(x => swHas.includes('/app/' + x.path) && swHas.includes('/app/' + x.thumb)));
  const prepN = await q.evaluate(() => LIB.filter(x => !x.img).length);
  ok('HT-015: 이미지 없는 라이브러리 운동 0종', prepN === 0, prepN);

  // ---- R04: 안전 안내 ----
  const warns = await q.evaluate(() => Object.fromEntries(LIB.filter(x => x.warn).map(x => [x.id, x.warn])));
  ok('R04: 어시스트 딥스 — 통증·찝힘 시 즉시 중단 + 전문가 평가', /바로 멈추/.test(warns['assisted-dip']) && /전문가/.test(warns['assisted-dip']) && !/깊게 내려가지/.test(warns['assisted-dip']));
  ok('R04: 케이블·EZ바 — 손가락/손목 통증 시 중단', /손가락/.test(warns['cable-pushdown']) && /멈추/.test(warns['cable-pushdown']) && /손가락/.test(warns['lying-ez-triceps-extension']) && /멈추/.test(warns['lying-ez-triceps-extension']));
  ok('R04: 벤치 딥스 — 통증 시 중단, 기본 루틴 제외', /멈추/.test(warns['bench-dip']) && /기본 루틴에는 넣지/.test(warns['bench-dip']));
  const inRoutine = await q.evaluate(() => LIB.filter(x => x.warn).map(x => x.id + ':' + !!x.rt));
  ok('R04: 주의 운동 4종(딥스·EZ바·헬스장) 모두 기본 루틴 미포함', inRoutine.length === 4 && inRoutine.every(t => t.endsWith(':false')), inRoutine.join(','));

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
  ok('R07: 복직근(하부 강조) 표기(a8은 2차 검수에 따라 고관절 굴곡근 다음)', meta.a8.p.includes('복직근(하부 강조)') && meta.b7.p[0] === '복직근(하부 강조)');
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
  await shot(q, S + '/shots/412-r05-arm-mine.png');
  await q.click('#libEqSet'); await q.click('#eqReset'); await shot(q, S + '/shots/412-r05-equip-settings.png'); await q.click('#eqSave');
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

  // ================= PR #1 2차 검수 회귀 테스트 =================
  const isoOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoOf(d); };
  const sess = (date, key, sets, w) => ({ date, key, warm: [], cool: [], sets, ...(w ? { w } : {}) });
  const c3 = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  await c3.tracing.start({ screenshots: true, snapshots: true });  // R18: 실패 시에만 trace 저장
  OPEN.push(['c3', c3]);
  const u = await c3.newPage();
  u.on('pageerror', e => errors.push('r2 ' + e.message));
  u.on('console', m => { if (m.type() === 'error') errors.push('r2 ' + m.text()); });
  await u.goto(URL + 'index.html#today'); await u.waitForSelector('#todayBody .card');
  const seed = async (fn, arg) => { await u.evaluate(([k, f, a]) => { const x = JSON.parse(localStorage.getItem(k) || '{}'); new Function('x', 'a', f)(x, a); localStorage.setItem(k, JSON.stringify(x)); }, [KEY, fn, arg]); await u.reload(); await u.waitForSelector('#todayBody .card'); };
  const store = () => u.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

  // ---- R01-A: 여러 미완료 세션 ----
  const y1 = dayAgo(1), y2 = dayAgo(2), y3 = dayAgo(3);
  await seed(`x.log=[];x.pendings={};delete x.pending;x.session=a.B;x.parked={A:a.A};`, { B: sess(y1, 'B', { b1: [0] }), A: sess(y1, 'A', { a1: [0, 1] }) });
  let pk = await u.$$eval('[data-pk]', a => a.map(e => e.dataset.pk));
  ok('R01-A: 전날 A(보관)·B(활성) 둘 다 미완료 → 각각 따로 보관·표시', pk.includes(y1 + '|A') && pk.includes(y1 + '|B') && pk.length === 2, pk.join(','));
  await shot(u, S + '/shots/412-r01a-multi-pending.png', { fullPage: false });
  await seed(`x.log=[];x.pendings={};x.parked={};x.session=null;x.pending=a;`, sess(y2, 'A', { a2: [0] }));
  let st = await store();
  ok('R01-A: 이전 단일 pending → pendings 컬렉션으로 이전', st.pending === undefined && st.pendings[y2 + '|A'] && st.pendings[y2 + '|A'].sets.a2[0] === 0);
  await seed(`x.log=[];x.parked={};x.session=null;delete x.pending;x.pendings=a;`, { [y3 + '|A']: sess(y3, 'A', { a1: [0] }), [y2 + '|B']: sess(y2, 'B', { b2: [0, 1] }), [y1 + '|C']: sess(y1, 'C', { c1: [0] }) });
  pk = await u.$$eval('[data-pk]', a => a.map(e => e.dataset.pk));
  ok('R01-A: 연속 3일(A·B·C) 미완료 → 3건, 최근 날짜순', JSON.stringify(pk) === JSON.stringify([y1 + '|C', y2 + '|B', y3 + '|A']), pk.join(','));
  await u.click(`[data-psave="${y2}|B"]`);
  st = await store();
  ok('R01-A: 한 건 저장 → 그 날짜 기록만 생성, 나머지 2건 유지', st.log.length === 1 && st.log[0].date === y2 && st.log[0].key === 'B' && st.log[0].done === 2 && Object.keys(st.pendings).length === 2);
  await u.click(`[data-pdrop="${y3}|A"]`); await u.click('#pendDropNo');
  ok('R01-A: 버리기 → 취소하면 그대로', (await store()).pendings[y3 + '|A'] !== undefined);
  await u.click(`[data-pdrop="${y3}|A"]`); await u.click('#pendDropOk');
  st = await store();
  ok('R01-A: 버리기 확인 → 그 건만 삭제', !st.pendings[y3 + '|A'] && st.pendings[y1 + '|C'] && !st.log.some(l => l.date === y3));
  await u.reload(); await u.waitForSelector('#todayBody .card');
  pk = await u.$$eval('[data-pk]', a => a.map(e => e.dataset.pk));
  ok('R01-A: 재접속 후에도 남은 건 보존', JSON.stringify(pk) === JSON.stringify([y1 + '|C']), pk.join(','));
  await u.click(`[data-pdrop="${y1}|C"]`); await u.click('#pendDropOk');

  // ---- R01-A (3차): 일부 저장 후 추가 체크한 진행분 보존 ----
  const finish = async (pg) => { await pg.click('#finish'); await pg.evaluate(() => hideModal()); };
  const tap = async (pg, ex, i) => { await pg.click(`.set[data-ex="${ex}"][data-set="${i}"]`); await pg.click('#tStop').catch(() => {}); };
  await seed(`x.log=[];x.pendings={};x.parked={};x.session=null;x.weights={a1:0};`, null);
  await u.click('#routinePick button:nth-child(1)');
  await tap(u, 'a1', 0); await tap(u, 'a1', 1); await finish(u);
  st = await store();
  ok('R01-A3: 완료 기록 시 저장 시점 서명(savedSig) 보관, 오늘 탭 "저장됨" 표시', st.log.length === 1 && st.log[0].done === 2 && typeof st.session.savedSig === 'string' && (await u.textContent('#todayBody')).includes('오늘 기록 저장됨'));
  await tap(u, 'a1', 2);
  ok('R01-A3: 저장 후 추가 체크 → "다시 저장" 안내', (await u.textContent('#todayBody')).includes('추가로 체크한 내용') && (await u.textContent('#finish')).includes('다시 저장'));
  // 다음 날 접속(세션·기록 날짜를 하루 전으로 옮겨 재현)
  await seed(`const d=a;x.session.date=d;x.log.forEach(l=>l.date=d);`, y1);
  st = await store();
  pk = await u.$$eval('[data-pk]', a => a.map(e => e.dataset.pk));
  ok('R01-A3: 일부 저장 후 추가 진행분이 있으면 다음 날 pendings로 보존', JSON.stringify(pk) === JSON.stringify([y1 + '|A']) && st.pendings[y1 + '|A'].sets.a1.length === 3, pk.join(','));
  ok('R01-A3: 카드에 "이미 저장한 기록(2세트)" 안내', (await u.textContent(`[data-pk="${y1}|A"]`)).includes('이미 저장한 기록(2세트)'));
  await u.reload(); await u.waitForSelector('#todayBody .card');
  ok('R01-A3: 재접속 후에도 추가 진행분 유지', (await u.$(`[data-pk="${y1}|A"]`)) !== null);
  await u.click(`[data-pdrop="${y1}|A"]`); await u.click('#pendDropOk');
  st = await store();
  ok('R01-A3: 추가 진행분을 버려도 이미 저장한 기록(2세트)은 유지', st.log.length === 1 && st.log[0].done === 2 && !st.pendings[y1 + '|A']);
  await seed(`x.log=[{date:a,key:'A',done:2,tot:28,detail:[]}];x.pendings={};x.parked={};x.session={date:a,key:'A',warm:[],cool:[],sets:{a1:[0,1,2]}};`, y1);
  await u.click(`[data-psave="${y1}|A"]`);
  st = await store();
  ok('R01-A3: 이전 버전 세션(savedSig 없음)도 기록보다 세트가 많으면 보존 → 저장 시 그날 기록 1건을 3세트로 갱신', st.log.filter(l => l.date === y1 && l.key === 'A').length === 1 && st.log[0].done === 3);
  await seed(`x.log=[{date:a,key:'A',done:3,tot:28,detail:[]}];x.pendings={};x.parked={};x.session={date:a,key:'A',warm:[],cool:[],sets:{a1:[0,1,2]}};`, y1);
  ok('R01-A3: 저장 후 변경 없는 세션은 다음 날 미완료로 띄우지 않음', !(await u.$('#pendingCard')) && Object.keys((await store()).pendings).length === 0);
  // 자정 경과(가상 시계): 23:50 저장 → 23:55 추가 체크 → 자정 후 화면 복귀 → 재접속
  {
    const cc = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ko-KR' });
    const v = await cc.newPage(); v.on('pageerror', e => errors.push('r01a3 ' + e.message));
    const d0 = new Date(); d0.setDate(d0.getDate() + 20); d0.setHours(23, 50, 0, 0);
    await v.clock.install({ time: d0 });
    await v.goto(URL + 'index.html#today'); await v.waitForSelector('#todayBody .card');
    await v.click('#routinePick button:nth-child(2)');
    await tap(v, 'b1', 0); await finish(v); await tap(v, 'b1', 1);
    const d1 = new Date(d0); d1.setDate(d1.getDate() + 1); d1.setHours(0, 5, 0, 0);
    await v.clock.setSystemTime(d1);
    await v.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await v.reload(); await v.waitForSelector('#todayBody .card');
    const sv = await v.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), k1 = isoOf(d0) + '|B';
    ok('R01-A3: 저장 후 추가 체크 → 자정 경과 → 재접속해도 추가 진행분 보존', sv.pendings[k1] && sv.pendings[k1].sets.b1.length === 2 && sv.log.find(l => l.date === isoOf(d0)).done === 1 && (await v.$(`[data-pk="${k1}"]`)) !== null, JSON.stringify(Object.keys(sv.pendings)));
    await v.screenshot({ path: S + '/shots/412-r01a3-saved-then-more.png', animations: 'disabled' });
    await cc.close();
  }

  // ---- R01-C: 세션별 중량 스냅샷 ----
  await seed(`x.log=[];x.parked={};x.session=null;x.weights={a1:0,b1:0};x.pendings=a;`, { [y1 + '|A']: sess(y1, 'A', { a1: [0, 1] }, { a1: 1 }), [y2 + '|B']: sess(y2, 'B', { b1: [0] }) });
  ok('R01-C: 스냅샷 없는 지난 세션 → "당시 중량 미확인" 안내', (await u.textContent(`[data-pk="${y2}|B"]`)).includes('당시 중량 미확인'));
  await u.click(`[data-psave="${y1}|A"]`); await u.click(`[data-psave="${y2}|B"]`);
  st = await store();
  const la = st.log.find(l => l.key === 'A').detail.find(d => d.n.includes('힙')), lb = st.log.find(l => l.key === 'B').detail.find(d => d.n.includes('벤치프레스'));
  ok('R01-C: 저장 시 현재 중량(10kg×1)이 아니라 그날 스냅샷(10kg×2) 사용', la.w === '10kg×2', la.w);
  ok('R01-C: 스냅샷 없으면 현재 설정을 적용하지 않고 "당시 중량 미확인"', lb.w === '당시 중량 미확인' && lb.wUnknown === true, lb.w);
  // 오늘: 체크할 때 스냅샷, 체크 후 무게를 바꾸면 오늘 기록 정정
  await seed(`x.log=[];x.pendings={};x.parked={};x.session=null;x.weights={a1:0};`, null);
  await u.click('#routinePick button:nth-child(1)');
  await u.click('.set[data-ex="a1"][data-set="0"]'); await u.click('#tStop').catch(() => {});
  st = await store();
  const snap0 = st.session.w && st.session.w.a1;
  await u.selectOption('select[data-w="a1"]', '1');
  st = await store();
  ok('R01-C: 세트 체크 시 중량 스냅샷 저장, 오늘 무게 변경 시 오늘 기록 정정', snap0 === 0 && st.session.w.a1 === 1);
  ok('R01-C: 구버전 롤백 호환 — session 기본 필드 유지', Array.isArray(st.session.warm) && st.session.sets.a1.length === 1 && st.session.key === 'A');

  // ---- R01-B: 앱을 켜 둔 채 자정 경과 ----
  const midnightCase = async (mode) => {
    const cc = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: 'ko-KR' });
    const v = await cc.newPage(); v.on('pageerror', e => errors.push('r01b ' + e.message));
    const d0 = new Date(); d0.setDate(d0.getDate() + 10); d0.setHours(23, 58, 0, 0);   // 다른 테스트와 겹치지 않는 미래 날짜
    await v.clock.install({ time: d0 });
    await v.goto(URL + 'index.html#today'); await v.waitForSelector('#todayBody .card');
    await v.click('#routinePick button:nth-child(1)');
    await v.click('.set[data-ex="a1"][data-set="0"]'); await v.click('#tStop').catch(() => {});
    const day1 = isoOf(d0), d1 = new Date(d0); d1.setDate(d1.getDate() + 1); d1.setHours(0, 3, 0, 0); const day2 = isoOf(d1);
    let res;
    if (mode === 'click') {
      await v.clock.setSystemTime(d1);                                   // 타이머 없이 시계만 넘김
      await v.click('.set[data-ex="a1"][data-set="1"]');
      const s2 = await v.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
      res = { modal: (await v.textContent('#modalCard')).includes('날짜가 바뀌었어요'), s2, notApplied: !(s2.session && s2.session.sets && s2.session.sets.a1 && s2.session.sets.a1.includes(1)) };
    } else if (mode === 'visible') {
      await v.clock.setSystemTime(d1);
      await v.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      res = { s2: await v.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY) };
    } else {
      await v.clock.fastForward('06:00');                                // 켜 둔 채 시간 경과(1분 주기 확인)
      res = { s2: await v.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY) };
    }
    res.card = await v.$(`[data-pk="${day1}|A"]`) !== null;
    res.hdr = await v.textContent('#hdrSub');
    res.day1 = day1; res.day2 = day2;
    if (mode === 'click') await v.screenshot({ path: S + '/shots/412-r01b-midnight.png', animations: 'disabled' }); // 가짜 시계 사용 중: 이미지 없는 화면
    await cc.close(); return res;
  };
  let mres = await midnightCase('click');
  ok('R01-B: 자정 후 세트 클릭 → "날짜가 바뀌었어요" 안내, 이전 날짜 세션에 기록하지 않음', mres.modal && mres.notApplied);
  ok('R01-B: 전날 진행분은 pendings로 이동, 오늘 세션은 새 날짜', mres.s2.pendings[mres.day1 + '|A'] && mres.s2.pendings[mres.day1 + '|A'].sets.a1.length === 1 && (!mres.s2.session || mres.s2.session.date === mres.day2) && mres.card, JSON.stringify(Object.keys(mres.s2.pendings)));
  mres = await midnightCase('visible');
  ok('R01-B: 화면 복귀(visibilitychange) 시 날짜 갱신·전날 세션 보관', !!mres.s2.pendings[mres.day1 + '|A'] && mres.card && mres.hdr.startsWith(String(Number(mres.day2.slice(5, 7))) + '월'), mres.hdr);
  mres = await midnightCase('timer');
  ok('R01-B: 켜 둔 탭 자정 경과(1분 주기 확인) → 자동 갱신', !!mres.s2.pendings[mres.day1 + '|A'] && mres.card);

  // ---- R02 추가: 리다이렉트 응답 ----
  fs.writeFileSync(S + '/srv/REDIRECT_INDEX', '1');
  await u.goto(URL + 'index.html');
  fs.rmSync(S + '/srv/REDIRECT_INDEX');
  const idxStill = await u.evaluate(async (C) => { const r = await (await caches.open(C)).match(new URL('index.html', location.href).href); return r ? (await r.text()).includes('운동 라이브러리') : false; }, CACHE);
  ok('R02: index.html이 다른 문서(text/plain)로 리다이렉트되면 캐시하지 않음', idxStill);

  // ---- R04: 공통 안전 문구 ----
  await u.goto(URL + 'index.html#today'); await u.waitForSelector('#todayBody .card');
  const safeToday = await u.textContent('#todayBody .note:last-of-type');
  const safeGuide = await u.$eval('#v-guide [data-safety]', e => e.textContent);
  const okSafe = t => /바로 멈추/.test(t) && /저림/.test(t) && /찝히/.test(t) && /진료/.test(t) && t.indexOf('바로 멈추') < t.indexOf('3점');
  ok('R04: 오늘 탭·가이드 공통 문구 — 날카로운 통증·찝힘·저림·악화 시 즉시 중단이 3/10 기준보다 먼저', okSafe(safeToday) && okSafe(safeGuide), safeToday.slice(0, 40));
  await u.goto(URL + 'index.html#lib'); await u.waitForSelector('#libGrid .lcard'); await noMine(u);
  await u.click('.lopen[data-lib="assisted-dip"]');
  const detTxt = await u.textContent('#modalCard');
  const warnFirst = await u.evaluate(() => { const n = document.querySelector('#modalCard .note'), h = document.querySelector('#modalCard .hero'); return !!(n && h && (n.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok('R04/R12: 상세 — 주의·공통 안전 문구가 이미지보다 위', okSafe(detTxt) && warnFirst);
  await u.evaluate(() => hideModal());
  ok('R04: 주의 운동 카드에 "⚠ 주의" 표시(4종)', (await u.$$('#libGrid .warnTag')).length === 4);
  await u.click('#libEqSet');
  ok('R04: 장비 설정에 "장비 보유 ≠ 운동 적합성" 안내', (await u.textContent('#modalCard')).includes('부상 상태에 맞는 운동이라는 뜻은 아니에요'));
  await u.click('#eqSave');

  // ---- R05 권장: 대체 동작·고정점 ----
  await u.click('.lopen[data-lib="b1"]');
  ok('R05: 대체 동작 장비 표시(b1 플로어 프레스=덤벨만)', (await u.textContent('#modalCard')).includes('바닥 플로어 프레스 — 장비: 덤벨'));
  await u.evaluate(() => hideModal()); await u.click('.lopen[data-lib="b5"]');
  ok('R05: b5 고정점 필요 표시', (await u.textContent('#modalCard')).includes('고정점'));
  await u.evaluate(() => hideModal());
  const varIds = await u.evaluate(() => LIB.filter(x => x.variants).map(x => x.id).sort().join(','));
  ok('R05: 대체 동작 명시 a3·a7·a8·b1', varIds === 'a3,a7,a8,b1', varIds);

  // ---- R07: 근육 메타데이터 ↔ IMAGE_REQUEST.md ----
  const md = fs.readFileSync(path.join(NEW, 'ai_workspace/IMAGE_REQUEST.md'), 'utf8');
  const rows = Object.fromEntries(md.split('\n').filter(l => /^\| [abc]\d \| [\w-]+\.webp \| /.test(l) && l.split(' | ').length >= 6).map(l => { const c = l.split(' | '); return [c[0].slice(2), c[4]]; }));
  const libM = await u.evaluate(() => Object.fromEntries(LIB.filter(x => x.rt).map(x => [x.id, x.p.join('·') + ' / ' + (x.s.length ? x.s.join('·') : '—')])));
  const mism = Object.keys(libM).filter(id => rows[id] !== libM[id]);
  ok('R07: IMAGE_REQUEST.md 주동근/보조근 18행 = LIB', Object.keys(rows).length === 18 && mism.length === 0, mism.map(id => `${id}: ${rows[id]} ≠ ${libM[id]}`).join(' | '));
  const m7 = await u.evaluate(() => { const g = id => LIB.find(x => x.id === id); return { a8: g('a8'), b4: g('b4'), b5: g('b5'), b8: g('b8') }; });
  ok('R07: a8 고관절 굴곡근 강조 + 골반 후방경사 안내, b4 "예방" 단정 삭제', m7.a8.p[0] === '고관절 굴곡근' && /후방경사/.test(m7.a8.goal) && !/예방/.test(m7.b4.goal));
  ok('R07: b5 팔꿈치 굴곡근·b8 어깨 안정근 보조', m7.b5.s.some(m => /팔꿈치 굴곡근/.test(m)) && m7.b8.s.includes('어깨 안정근'));

  // ---- R08 권장: 포커스 ----
  // R18: 간헐 타임아웃 진단 — 각 클릭 전에 대상이 보이는지 기다리고, 실패 시 상태 로그·캡처를 남긴다
  const favDiag = async (step) => { const d = await u.evaluate(() => ({ hash: location.hash, tab: (document.querySelector('#tabs button.on') || {}).dataset?.v, modal: !!document.querySelector('.modal.on, dialog[open]'), favFilter: document.querySelector('#libFav')?.getAttribute('aria-pressed'), fav: (mem.favorites || []).slice(), grid: [...document.querySelectorAll('.favbtn[data-fav]')].map(b => b.dataset.fav) })).catch(e => ({ err: String(e) }));
    fs.writeFileSync(S + '/r08-diag-' + step + '.json', JSON.stringify(d, null, 1)); await u.screenshot({ path: S + '/r08-fail-' + step + '.png' }).catch(() => {}); return d; };
  for (const id of ['b3', 'b6']) {
    const sel = '.favbtn[data-fav="' + id + '"]';
    try { await u.waitForSelector(sel, { state: 'visible', timeout: 8000 }); await u.click(sel, { timeout: 8000 }); }
    catch (e) { const d = await favDiag(id); console.error('R08 진단', id, JSON.stringify(d)); R18FAIL = true; throw e; }
  }
  await u.click('#libFav');
  await u.focus('.favbtn[data-fav="b3"]'); await u.keyboard.press('Enter');
  const fb = await u.evaluate(() => ({ gone: !document.querySelector('[data-fav="b3"]'), focus: document.activeElement && (document.activeElement.dataset.fav || document.activeElement.id) }));
  ok('R08: 즐겨찾기 필터에서 해제되어 버튼이 사라지면 다음 카드로 포커스', fb.gone && fb.focus === 'b6', JSON.stringify(fb));
  await u.keyboard.press('Enter');
  const fb2 = await u.evaluate(() => document.activeElement && document.activeElement.id);
  ok('R08: 마지막 즐겨찾기 해제 → 목록 제목으로 포커스', fb2 === 'libTitle', fb2);
  await u.click('#libFav');
  await u.focus('.lopen[data-lib="b6"]'); await u.keyboard.press('Enter');
  const inModal = await u.evaluate(() => document.activeElement && document.activeElement.id);
  await u.keyboard.press('Tab'); await u.evaluate(() => hideModal());
  const back = await u.evaluate(() => document.activeElement && document.activeElement.dataset.lib);
  ok('R08: 상세 열면 포커스가 시트로, 닫으면 열었던 카드로 복원', inModal === 'modalCard' && back === 'b6', `${inModal} → ${back}`);

  // ---- R12 / HT-015: 오늘 탭 이미지(실제 매핑) ----
  await u.goto(URL + 'index.html#today'); await u.waitForSelector('#todayBody .card');
  const todayAll = {};
  for (const k of ['A', 'B', 'C']) {
    todayAll[k] = await u.evaluate((k) => { mem.weights = {}; curKey = k; renderToday(); return { ex: R[k].ex.map(e => e.id), pics: [...document.querySelectorAll('#todayBody .ex .exPic[data-img]')].map(p => p.dataset.img), anim: [...document.querySelectorAll('#todayBody [data-anim]')].filter(el => R[k].ex.some(e => e.id === el.dataset.anim)).length }; }, k);  // 준비/마무리 체크리스트 그림은 제외
    await u.waitForFunction(() => [...document.querySelectorAll('#todayBody .ex .exPic img')].every(i => i.classList.contains('ok')));
  }
  const baseImg = id => MANIFEST.find(m => m.app_id === id && !m.variant);
  const expToday = k => { const ex = todayAll[k].ex; const pics = ex.filter(id => TODAY_OK(baseImg(id))).map(id => baseImg(id).id); return { pics, anim: ex.length - pics.length }; };
  ok('오늘 탭 A·B·C — 라이브러리와 같은 그림 표시(등록·재제작 아님), 재제작·미등록은 개념도', ['A', 'B', 'C'].every(k => todayAll[k].anim === expToday(k).anim && JSON.stringify(todayAll[k].pics) === JSON.stringify(expToday(k).pics)), JSON.stringify({ got: todayAll, exp: { A: expToday('A'), B: expToday('B'), C: expToday('C') } }));
  await u.evaluate(() => { curKey = 'A'; renderToday(); });
  await u.waitForFunction(() => [...document.querySelectorAll('#todayBody .ex .exPic img')].every(i => i.classList.contains('ok')));
  { const imgsA = await u.evaluate(() => [...document.querySelectorAll('#todayBody .ex .exPic[data-img]')].map(e => e.dataset.img)); const animA = await u.evaluate(() => [...document.querySelectorAll('#todayBody [data-anim]')].filter(el => /^a\d$/.test(el.dataset.anim)).length);
    const expA = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9'].map(id => MANIFEST.find(m => m.app_id === id && !m.variant)).filter(TODAY_OK).map(m => m.id);
    ok('루틴 A 기본 동작 = 라이브러리와 같은 그림 9장(a8 암 슬링 재제작본 포함), 개념도 0', JSON.stringify(imgsA) === JSON.stringify(expA) && expA.length === 9 && animA === 0, JSON.stringify({ imgsA, animA })); }
  ok('HT-035(실제 manifest): a1 힙 쓰러스트 승인 이미지가 오늘 탭에 로드되고 개념도는 없음', !(await u.$('#todayBody [data-anim="a1"]')) && await u.evaluate(() => { const i = document.querySelector('#todayBody .ex .exPic[data-img="dumbbell-hip-thrust"] img'); return !!i && i.classList.contains('ok') && i.naturalWidth > 0; }));
  await u.evaluate(() => { mem.weights.b1 = 2; curKey = 'B'; renderToday(); }); // 플로어 프레스 선택(전용 이미지 교체됨, 최종 검수 대기)
  const vb = await u.evaluate(() => { const ex = document.querySelector('[data-ex="b1"]').closest('.ex'); return { tag: (ex.querySelector('.varTag') || {}).textContent || '', img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', anim: !!ex.querySelector('[data-anim]'), pend: /대체 동작 그림/.test(ex.textContent) }; });
  ok('R12: 대체 동작(플로어 프레스) 선택 — 그 동작 그림(dumbbell-floor-press) 표시, 원래 운동(벤치프레스) 그림·개념도 미사용', /플로어 프레스/.test(vb.tag) && vb.img === 'dumbbell-floor-press' && !vb.pend && !vb.anim, JSON.stringify(vb));
  ok('R12(3차): 대체 동작 그림이 없으면 원래 운동 개념도(SVG)도 쓰지 않음', !vb.anim);
  await u.selectOption('select[data-w="b1"]', '0');
  const back1 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="b1"]').closest('.ex'); return { tag: !!ex.querySelector('.varTag'), title: ex.querySelector('.name').textContent, img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', anim: !!ex.querySelector('[data-anim="b1"]') }; });
  const b1ok = TODAY_OK(MANIFEST.find(m => m.app_id === 'b1' && !m.variant));
  ok('R12/R16: 원래 동작으로 바꾸면 원래 운동명·원래 운동 그림 규칙(등록 그림이면 그림, 재제작·미등록이면 개념도)', !back1.tag && /벤치프레스/.test(back1.title) && (b1ok ? back1.img === 'dumbbell-neutral-grip-bench-press' : back1.anim && !back1.img), JSON.stringify(back1));
  await u.evaluate(() => { mem.weights.a3 = 1; curKey = 'A'; renderToday(); });
  const va3 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="a3"]').closest('.ex'); return { tag: (ex.querySelector('.varTag') || {}).textContent || '', anim: !!ex.querySelector('[data-anim="a3"]') }; });
  ok('R12(3차): a3 박스 스쿼트 선택 시 벽 스쿼트 그림 대신 "대체 동작" 표시', /벤치 박스 스쿼트/.test(va3.tag) && !va3.anim, JSON.stringify(va3));
  await u.evaluate(() => { mem.weights.a3 = 0; mem.weights.a8 = 2; curKey = 'A'; renderToday(); });
  const va8 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="a8"]').closest('.ex'); return { tag: (ex.querySelector('.varTag') || {}).textContent || '', img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', anim: !!ex.querySelector('[data-anim="a8"]') }; });
  const va8t = await u.evaluate(() => /대체 동작 그림 최종 검수 대기/.test(document.querySelector('[data-ex="a8"]').closest('.ex').textContent));
  const va8hang = await u.evaluate(() => !!document.querySelector('[data-ex="a8"]').closest('.ex').querySelector('.exPic[data-img="hanging-knee-raise-arm-sling"]'));
  ok('HT-035/R12: a8 대체 동작(바닥 리버스 크런치) — 승인 이미지 표시, 행잉(미승인) 이미지·개념도·대기 문구 없음', /바닥 리버스 크런치/.test(va8.tag) && va8.img === 'reverse-crunch' && !va8t && !va8.anim && !va8hang, JSON.stringify({ ...va8, va8t, va8hang }));
  await u.evaluate(() => { mem.weights.a8 = 0; mem.weights.a3 = 1; curKey = 'A'; renderToday(); });
  const va3b = await u.evaluate(() => { const ex = document.querySelector('[data-ex="a3"]').closest('.ex'); const a = ex.querySelector('a.vlink'); return { img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', pend: /대체 동작 그림 최종 검수 대기/.test(ex.textContent), wall: !!ex.querySelector('.exPic[data-img="wall-squat"]'), cue: ex.querySelector('.cue').textContent, yt: decodeURIComponent(a.getAttribute('href')) }; });
  ok('R16/HT-035: a3 박스 스쿼트 선택 → 승인 이미지(box-squat-bench) + 자세 설명·영상 검색어는 그 동작 것, 벽 스쿼트 그림 미사용', va3b.img === 'box-squat-bench' && !va3b.pend && !va3b.wall && /엉덩이를 뒤로 빼며/.test(va3b.cue) && va3b.yt.includes('벤치 박스 스쿼트'), JSON.stringify(va3b));
  await u.evaluate(() => document.querySelector('[data-ex="a3"]').closest('.ex').scrollIntoView({ block: 'start' }));
  await shot(u, S + '/shots/412-r16-boxsquat.png');
  await u.evaluate(() => { mem.weights.a3 = 0; mem.weights.a7 = 1; curKey = 'A'; renderToday(); });
  const va7 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="a7"]').closest('.ex'); return { tag: (ex.querySelector('.varTag') || {}).textContent || '', img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', prov: !!ex.querySelector('.provTag'), cue: ex.querySelector('.cue').textContent, yt: decodeURIComponent(ex.querySelector('a.vlink').getAttribute('href')), txt: ex.textContent }; });
  ok('R16/HT-035: 대체 동작(수건 햄컬) → 승인 이미지(towel-hamstring-curl) 표시 + 그 동작의 자세 설명·영상 검색어, 대기 문구 없음', va7.img === 'towel-hamstring-curl' && !va7.prov && !/대체 동작 그림 최종 검수 대기/.test(va7.txt) && /수건을 깔고/.test(va7.cue) && va7.yt.includes('수건 햄스트링 컬'), JSON.stringify({ img: va7.img, prov: va7.prov, yt: va7.yt.slice(-20) }));
  const r16 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="a7"]').closest('.ex'); return { title: ex.querySelector('.name').textContent, orig: (ex.querySelector('.orig') || {}).textContent || '', safe: (ex.querySelector('.varSafe') || {}).textContent || '' }; });
  ok('R16: 대체 동작 선택 시 주 제목 = 대체 운동명, "원래 운동" 보조 표기, 통증 시 중단·무통 범위 안내', /수건 햄스트링 컬/.test(r16.title) && !/덤벨 레그컬/.test(r16.title) && /원래 운동: .*레그컬/.test(r16.orig) && /통증이 생기면 바로 멈추/.test(r16.safe) && /통증 없는 범위/.test(r16.safe), JSON.stringify(r16));
  await u.evaluate(() => document.querySelector('[data-ex="a7"]').closest('.ex').scrollIntoView({ block: 'start' }));
  await shot(u, S + '/shots/412-r16-towel-variant.png');
  await u.evaluate(() => { mem.weights.a7 = 0; mem.weights.b1 = 2; curKey = 'B'; renderToday(); });
  const vb1 = await u.evaluate(() => { const ex = document.querySelector('[data-ex="b1"]').closest('.ex'); return { img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || '', prov: !!ex.querySelector('.provTag'), yt: decodeURIComponent(ex.querySelector('a.vlink').getAttribute('href')) }; });
  ok('R16: b1 플로어 프레스 선택 → 그 동작 그림 + 임시 표시 없음 + 그 동작 영상 검색어', vb1.img === 'dumbbell-floor-press' && !vb1.prov && vb1.yt.includes('플로어 프레스'), JSON.stringify(vb1));
  await u.evaluate(() => { mem.weights.b1 = 0; mem.weights.a7 = 1; curKey = 'A'; renderToday(); });
  await u.evaluate(() => { mem.weights.a7 = 0; curKey = 'A'; renderToday(); });
  if (results.some(r => !r.pass)) await saveFailEvidence('c3'); else await c3.tracing.stop();
  OPEN.length = 0; await c3.close();

  // ---- R15: manifest 기반 승인 — 미등록·검수 대기·재제작 요청·manifest 실패 시 오늘 탭 비활성 ----
  // 가상 manifest: 대상 a2(굿모닝)·대조 a3(벽 스쿼트)를 최종 승인 상태로 만든 뒤 바꿔 본다(실제 manifest 는 승인 0종)
  const GM = 'dumbbell-good-morning-hug';
  const approve = (m, id) => { const x = m.find(z => z.id === id); x.review = 'approved'; x.final_review = 'approved'; x.sha256 = x.approved_sha256 = SHA(path.join(NEW, x.path)); x.remake_requested = false; };
  const manCase = async (label, mutate, opts = {}) => {
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.route('**/assets/exercises/manifest.json', async rt => { if (mutate === 'fail') return rt.fulfill({ status: 503, body: 'x' }); const m = JSON.parse(JSON.stringify(MANIFEST)); approve(m, GM); approve(m, 'wall-squat'); mutate(m); return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(m) }); });
    if (opts.failThumb) await w.route('**/thumbs/' + opts.failThumb + '.webp', rt => rt.fulfill({ status: 404, body: 'x' }));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card');
    await w.waitForFunction(() => IMG_META !== null);
    if (opts.failThumb) await w.evaluate(() => { curKey = 'A'; mem.weights = {}; renderToday(); });
    if (opts.failThumb) await w.waitForFunction(() => !!document.querySelector('[data-ex="a2"]').closest('.ex').querySelector('.exPic .prep.failed, .exPic .failed'), null, { timeout: 8000 }).catch(() => {});
    const failInfo = opts.failThumb ? await w.evaluate(() => { const ex = document.querySelector('[data-ex="a2"]').closest('.ex'); return { failed: !!ex.querySelector('.exPic .failed'), otherImg: !!ex.querySelector('.exPic img'), anim: !!ex.querySelector('[data-anim]'), txt: (ex.querySelector('.exPic') || {}).textContent || '' }; }) : null;
    const res = await w.evaluate(() => { curKey = 'A'; mem.weights = { a7: 1 }; renderToday(); const a7 = document.querySelector('[data-ex="a7"]').closest('.ex'); return { a7prep: /대체 동작 그림 준비 중/.test(a7.textContent) && !a7.querySelector('.exPic img') && !a7.querySelector('[data-anim]'), a7cue: /수건을 깔고/.test(a7.querySelector('.cue').textContent), a7img: !!a7.querySelector('.exPic[data-img="towel-hamstring-curl"]'), a1pic: !!document.querySelector('.exPic[data-img="dumbbell-hip-thrust"]'), a2pic: !!document.querySelector('.exPic[data-img="dumbbell-good-morning-hug"]'), a2anim: (() => { const ex = document.querySelector('[data-ex="a2"]').closest('.ex'); return !!ex.querySelector('.exPic.noimg') && !ex.querySelector('[data-anim]'); })(),   // 대체 표시 = '운동 그림 준비 중'(HT-043: 막대그림 없음)
      stickAny: document.querySelectorAll('#todayBody [data-anim], #todayBody [data-motion]').length, a3pic: !!document.querySelector('.exPic[data-img="wall-squat"]') }; });
    await cx.close(); return { ...res, failInfo, pe };
  };
  let mc = await manCase('baseline', () => {});
  ok('R15: (가상) review·final_review approved + 승인 해시가 있으면 오늘 탭 표시 — a2·a3', mc.a2pic && mc.a3pic && !mc.a2anim && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('pending', m => { m.find(x => x.id === GM).review = 'pending_review'; });
  ok('오늘 탭(라이브러리와 동일): review 가 approved 아님(pending_review) 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('remake', m => { m.find(x => x.id === GM).remake_requested = true; });
  ok('R15: remake_requested 이미지는 오늘 탭 비활성', !mc.a2pic && mc.a2anim && mc.a3pic, JSON.stringify(mc));
  mc = await manCase('claude-only', m => { const x = m.find(z => z.id === GM); x.final_review = 'pending_chatgpt'; });
  ok('오늘 탭(라이브러리와 동일): final_review pending_chatgpt 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('final-only', m => { const x = m.find(z => z.id === GM); x.review = 'pending'; });
  ok('오늘 탭(라이브러리와 동일): review pending + final_review approved 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('conditional', m => { const x = m.find(z => z.id === GM); x.final_review = 'conditional'; });
  ok('오늘 탭(라이브러리와 동일): final_review conditional 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('provisional', m => { const x = m.find(z => z.id === GM); x.review = 'provisional'; });
  ok('오늘 탭(라이브러리와 동일): 임시 이미지(provisional) 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('no-hash', m => { delete m.find(z => z.id === GM).approved_sha256; });
  ok('오늘 탭(라이브러리와 동일): approved_sha256 없음 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('hash-mismatch', m => { m.find(z => z.id === GM).approved_sha256 = '0'.repeat(64); });
  ok('오늘 탭(라이브러리와 동일): 승인 해시 불일치 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('bad-format', m => { const x = m.find(z => z.id === GM); x.sha256 = x.approved_sha256 = x.sha256.toUpperCase(); });
  ok('오늘 탭(라이브러리와 동일): 해시 형식 오류(대문자) 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('bad-length', m => { const x = m.find(z => z.id === GM); x.sha256 = x.approved_sha256 = x.sha256.slice(0, 63); });
  ok('오늘 탭(라이브러리와 동일): 해시 형식 오류(63자리) 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('no-sha256', m => { delete m.find(z => z.id === GM).sha256; });
  ok('오늘 탭(라이브러리와 동일): manifest sha256 누락 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('no-remake-field', m => { delete m.find(z => z.id === GM).remake_requested; });
  ok('오늘 탭(라이브러리와 동일): remake_requested 필드 누락(재제작 요청 true 아님) 이어도 표시(최종 승인은 상태 문구에만 반영)', mc.a2pic && !mc.a2anim && mc.a3pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('final-approved', m => { approve(m, 'dumbbell-hip-thrust'); approve(m, 'towel-hamstring-curl'); });
  ok('R15(최종 게이트): 가상 manifest에서 승인 조건을 모두 채우면 오늘 탭 표시(기본 동작 a1·대체 동작 a7)', mc.a1pic && mc.a7img && mc.a2pic && !mc.pe.length, JSON.stringify(mc));
  mc = await manCase('load-fail', () => {}, { failThumb: GM });
  ok('R15(fail closed): 승인 이미지 로드 실패 → "불러오지 못했어요"만 표시, 다른 이미지·개념도로 대체 안 함', mc.failInfo && mc.failInfo.failed && !mc.failInfo.otherImg && !mc.failInfo.anim && /불러오지 못했/.test(mc.failInfo.txt), JSON.stringify(mc.failInfo));
  mc = await manCase('unregistered', m => { m.splice(m.findIndex(x => x.id === GM), 1); m.splice(m.findIndex(x => x.id === 'towel-hamstring-curl'), 1); });
  ok('R15: manifest에 등록되지 않은 이미지는 오늘 탭 비활성', !mc.a2pic && mc.a2anim && mc.a3pic, JSON.stringify(mc));
  ok('R12/R16: 대체 동작 이미지가 미등록이면 "대체 동작 그림 준비 중" + 그 동작 자세 설명(원래 운동 그림·개념도 미사용)', mc.a7prep && mc.a7cue, JSON.stringify(mc));
  mc = await manCase('fail', 'fail');
  ok('R15: manifest를 읽지 못하면 오늘 탭 이미지 전부 비활성(개념도), 앱 오류 없음', !mc.a2pic && mc.a2anim && !mc.a3pic && !mc.pe.length, JSON.stringify(mc));

  // ---- HT-034: (가상) 8차 승인 6종만 최종 승인했을 때 오늘 탭 표시 — 기본·대체 동작, 미승인은 계속 비활성 ----
  const HT034_OK = ['towel-hamstring-curl', 'reverse-crunch', 'band-side-lying-leg-raise', 'stationary-bike', 'box-squat-bench', 'dumbbell-hip-thrust'];
  const HT034_NO = ['dumbbell-floor-press', 'bench-dip', 'hanging-knee-raise-arm-sling', 'band-clamshell', 'lying-ez-triceps-extension', 'cable-pushdown', 'assisted-dip'];
  const todaySix = async (cx) => {
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null);
    const r = await w.evaluate(async () => {
      const shot = async (key, weights) => { curKey = key; mem.weights = weights; renderToday();
        const els = [...document.querySelectorAll('#todayBody .ex .exPic[data-img]')];
        for (const e of els) { e.scrollIntoView({ block: 'center' }); for (let t = 0; t < 40; t++) { const i = e.querySelector('img'); if (!i || i.classList.contains('ok') || e.querySelector('.failed')) break; await new Promise(z => setTimeout(z, 100)); } }   // loading=lazy: 화면에 보일 때 로드
        return els.map(e => ({ img: e.dataset.img, ok: !!(e.querySelector('img') || {}).classList?.contains('ok') })); };
      return { A: await shot('A', { a3: 1, a7: 1, a8: 2 }), Abase: await shot('A', {}), B: await shot('B', {}), C: await shot('C', {}) };
    });
    await w.close(); return { ...r, pe };
  };
  { // HT-035: 실제 manifest(승인 6종) — 가상 조작 없이 오늘 탭 A(대체 동작 선택)·A 기본·B·C 확인
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const r = await todaySix(cx); await cx.close();
    const shown = [...r.A, ...r.Abase, ...r.B, ...r.C];
    const want = { A: ['dumbbell-hip-thrust', 'box-squat-bench', 'band-side-lying-leg-raise', 'towel-hamstring-curl', 'reverse-crunch'], Abase: ['dumbbell-hip-thrust', 'band-side-lying-leg-raise'], B: ['reverse-crunch'], C: ['stationary-bike'] };
    ok('HT-035(실제 manifest): 오늘 탭 승인 6종 포함 표시·로드 — A 대체 선택 시 박스 스쿼트·수건 햄컬·바닥 리버스 크런치, A 기본 힙 쓰러스트·밴드 사이드, B 리버스 크런치, C 실내 자전거', Object.entries(want).every(([k, ids]) => ids.every(id => r[k].some(x => x.img === id && x.ok))) && shown.every(x => x.ok) && !r.pe.length, JSON.stringify({ A: r.A.map(x => x.img), B: r.B.map(x => x.img), C: r.C.map(x => x.img) }));
    ok('오늘 탭(실제 manifest): 표시 그림 = 등록·재제작 아님뿐 — 라이브러리와 동일', shown.every(x => TODAY_OK(MANIFEST.find(m => m.id === x.img))) && shown.length > 0, JSON.stringify([...new Set(shown.map(x => x.img))]));
  }
  {
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    await cx.route('**/assets/exercises/manifest.json', rt => { const m = JSON.parse(JSON.stringify(MANIFEST)); HT034_OK.forEach(id => { const x = m.find(z => z.id === id); x.review = 'approved'; x.final_review = 'approved'; x.remake_requested = false; x.approved_sha256 = x.sha256; }); return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(m) }); });
    const r = await todaySix(cx); await cx.close();
    const shown = [...r.A, ...r.Abase, ...r.B, ...r.C];
    const imgsA = r.A.map(x => x.img), imgsAb = r.Abase.map(x => x.img);
    ok('HT-034(가상 승인 6종): 루틴 A 대체 동작 선택 시 벤치 박스 스쿼트·수건 햄스트링 컬·바닥 리버스 크런치 + 힙 쓰러스트·밴드 사이드 레그 레이즈 이미지 표시·로드', ['dumbbell-hip-thrust', 'box-squat-bench', 'band-side-lying-leg-raise', 'towel-hamstring-curl', 'reverse-crunch'].every(id => r.A.some(x => x.img === id && x.ok)) && !r.pe.length, JSON.stringify(r.A));
    ok('HT-034(가상 승인 6종): 기본 동작으로 돌리면 대체 동작 이미지는 사라지고 원래 운동(벽 스쿼트·라잉 레그 컬·암 슬링, 미승인)은 개념도', !imgsAb.some(id => ['box-squat-bench', 'towel-hamstring-curl', 'reverse-crunch'].includes(id)) && imgsAb.includes('dumbbell-hip-thrust') && imgsAb.includes('band-side-lying-leg-raise'), JSON.stringify(imgsAb));
    ok('HT-034(가상 승인 6종): 루틴 B 리버스 크런치(b7)·루틴 C 실내 자전거(c1) 표시', r.B.some(x => x.img === 'reverse-crunch' && x.ok) && r.C.some(x => x.img === 'stationary-bike' && x.ok), JSON.stringify({ B: r.B, C: r.C }));
    ok('HT-034(가상 승인 6종): 오늘 탭 그림은 모두 로드, 재제작 요청 그림 표시 0', shown.every(x => x.ok) && shown.every(x => TODAY_OK(MANIFEST.find(m => m.id === x.img))), JSON.stringify([...new Set(shown.map(x => x.img))]));
  }

  { // HT-043: 막대그림 제거 — 오늘 탭(A·B·C·쉬는 날)과 준비/마무리에 막대그림·'동작 보기' 버튼 없음
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null);
    const st = await w.evaluate(() => { const out = {}; for (const k of ['A', 'B', 'C', 'R']) { curKey = k; mem.weights = {}; renderToday(); out[k] = document.querySelectorAll('#todayBody [data-anim], #todayBody [data-motion], #todayBody svg .live').length; } return out; });
    await cx.close();
    ok('HT-043: 오늘 탭 A·B·C·쉬는 날 막대그림·막대그림 버튼 0', Object.values(st).every(n => n === 0) && !pe.length, JSON.stringify(st));
  }

  { // HT-041: 준비운동·마무리 그림 — 운동일(A)·쉬는 날(R) 모두 로드, 동작 보기 버튼 동작
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null);
    const res = {};
    for (const key of ['A', 'B', 'R']) {
      res[key] = await w.evaluate(async (k) => { curKey = k; renderToday();
        const els = [...document.querySelectorAll('#todayBody .chk .exPic[data-img]')];
        for (const e of els) { e.scrollIntoView({ block: 'center' }); for (let t = 0; t < 40; t++) { const i = e.querySelector('img'); if (!i || i.classList.contains('ok') || e.querySelector('.failed')) break; await new Promise(z => setTimeout(z, 100)); } }
        return { imgs: els.map(e => e.dataset.img), ok: els.filter(e => (e.querySelector('img') || {}).classList?.contains('ok')).length, anim: document.querySelectorAll('#todayBody .chk [data-anim]').length }; }, key);
    }
    await w.evaluate(() => { curKey = 'R'; renderToday(); });
    await shot(w, S + '/shots/412-rest-cooldown.png');
    await cx.close();
    ok('HT-041: 루틴 A 준비 4·마무리 7, 루틴 B 준비 5·마무리 7 그림 표시·로드(막대 인형 대신)', res.A.imgs.length === 11 && res.A.ok === 11 && res.B.imgs.length === 12 && res.B.ok === 12 && res.A.anim === 0 && !pe.length, JSON.stringify(res));
    ok('HT-041: 쉬는 날 화면 마무리 7 그림도 로드(이전엔 로드 처리 누락으로 계속 "불러오는 중")', res.R.imgs.length === 7 && res.R.ok === 7, JSON.stringify(res.R));
  }

  // ---- HT-040: 운동 영상 37종 — 등록·재생·정지·실패·동작 줄이기·오프라인(한 번 재생한 영상만) ----
  // HT-052 이후 실제 manifest 는 38개 모두 연속(motion). '두 자세 보기' 동작은 화면 메모리에서 일부 항목만 kind two 로 바꿔 계속 시험(코드 경로 회귀 유지)
  const TWO_IDS = ['wall-squat', 'band-clamshell', 'dumbbell-neutral-grip-bench-press', 'crunch', 'hanging-straight-leg-raise-arm-sling'];
  const asTwo = (pg) => pg.evaluate(ids => { ids.forEach(i => { if (IMG_META[i] && IMG_META[i].video) IMG_META[i].video.kind = 'two'; }); if (document.querySelector('#tabs button.on[data-v="today"]')) renderToday(); }, TWO_IDS);
  const vstate = (pg, id, root = '#todayBody') => pg.evaluate(([id, root]) => { const v = document.querySelector(`${root} video.exVid[data-vid="${id}"]`); if (!v) return { none: true }; const pic = v.closest('.exPic,.hero'); const img = pic && pic.querySelector('img'); return { src: !!v.getAttribute('src'), paused: v.paused, on: v.classList.contains('on'), t: +v.currentTime.toFixed(2), kind: v.dataset.kind, imgOk: !!(img && img.classList.contains('ok')) }; }, [id, root]);
  const toView = (pg, id) => pg.evaluate(id => { const e = document.querySelector(`#todayBody .exPic[data-img="${id}"]`); e.scrollIntoView({ block: 'center' }); }, id);
  const playing = (pg, id, root = '#todayBody') => pg.waitForFunction(([id, root]) => { const v = document.querySelector(`${root} video.exVid[data-vid="${id}"]`); return v && !v.paused && v.classList.contains('on') && v.currentTime > 0.3; }, [id, root], { timeout: 10000 }).then(() => true).catch(() => false);
  {
    const cp = require('child_process');
    const VQA = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-040_VIDEO_QA.json'), 'utf8'));
    const VIDS = MANIFEST.filter(m => m.video);
    ok('HT-040: 영상 37종(HT-045·HT-051 로 교체된 항목은 이전 해시 기록) + 편 다리 1 = 38, HT-052 후 38개 모두 연속, 해시·원본 그림 일치', VIDS.length === 38 && VIDS.every(m => m.video.kind === 'motion') && VQA.every(q => { const m = MANIFEST.find(z => z.id === q.id); if (m && m.ht045) return m.ht045.previous.video_sha256 === q.sha256 && m.video.sha256 !== q.sha256; if (m && m.ht051) return m.ht051.previous.video_sha256 === q.sha256 && m.video.sha256 !== q.sha256; return m && m.video && SHA(path.join(NEW, m.video.path)) === q.sha256 && m.video.sha256 === q.sha256 && m.video.source_image_sha256 === q.source_image_sha256 && SHA(path.join(NEW, m.path)) === q.source_image_sha256 && m.sha256 === q.source_image_sha256 && (q.method === 'motion' ? 'motion' : 'two') === m.video.kind; }), JSON.stringify({ n: VIDS.length }));
    const vv = cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py'), '--verify-videos'], { encoding: 'utf8' });
    ok('HT-040: make-thumbs.py --verify-videos 통과(영상·원본 그림 해시)', vv.status === 0 && /문제 0건/.test(vv.stdout), vv.stdout.trim());
    { // 그림이 바뀌면 영상 연결 해제(임시 저장소)
      const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ht-vid-')); fs.mkdirSync(path.join(tmp, 'assets/exercises/videos'), { recursive: true });
      const one = JSON.parse(JSON.stringify(MANIFEST.find(m => m.id === 'crunch'))); fs.copyFileSync(path.join(NEW, one.video.path), path.join(tmp, one.video.path));
      fs.copyFileSync(path.join(NEW, MANIFEST.find(m => m.id === 'wall-squat').path), path.join(tmp, one.path));   // 다른 그림으로 바뀐 상황
      fs.writeFileSync(path.join(tmp, 'assets/exercises/manifest.json'), JSON.stringify([one]));
      const g = cp.spawnSync('python3', [path.join(NEW, 'tools/make-thumbs.py')], { encoding: 'utf8', env: { ...process.env, HT_ROOT: tmp } });
      const after = JSON.parse(fs.readFileSync(path.join(tmp, 'assets/exercises/manifest.json'), 'utf8'))[0];
      ok('HT-040: 원본 그림이 바뀌면 make-thumbs.py 가 영상 연결 해제(video → video_stale, 정지 그림만)', /영상 연결 해제/.test(g.stdout) && !after.video && after.video_stale && /원본 그림이 바뀜/.test(after.video_stale.reason), g.stdout.trim().split('\n').pop());
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    const swSrc = fs.readFileSync(path.join(NEW, 'sw.js'), 'utf8');
    ok('HT-040: 서비스워커 설치 목록에 영상 없음(webp 만), 영상은 별도 저장소(media)·Range 응답', /\\.webp\$\//.test(swSrc) && !/\.mp4\$\/\.test\(p\)/.test(swSrc) && /const MEDIA = PREFIX \+ 'media@'/.test(swSrc) && /status: 206/.test(swSrc));


    // A. 서비스워커 사용 — 온라인 재생 → 오프라인
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 } });
    const w = await cx.newPage(); const pe = [], ce = []; w.on('pageerror', e => pe.push(e.message)); w.on('console', m => { if (m.type() === 'error') ce.push(m.text()); });
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card');
    await w.evaluate(() => navigator.serviceWorker.ready); await w.reload(); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null && !!navigator.serviceWorker.controller); await asTwo(w);
    const c0 = await w.evaluate(async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map(r => r.url.split('/').pop()); return out; });
    const mp4InInstall = Object.entries(c0).filter(([k]) => !k.includes('media@')).some(([, v]) => v.some(u => /\.mp4/.test(u)));
    ok('HT-040: 설치 직후 영상은 하나도 미리 받지 않음(앱 캐시에 mp4 0, 그림은 저장)', !mp4InInstall && Object.values(c0).flat().some(u => /\.webp/.test(u)), JSON.stringify(Object.fromEntries(Object.entries(c0).map(([k, v]) => [k, v.filter(u => /mp4/.test(u)).length + '/' + v.length]))));
    await w.evaluate(() => { curKey = 'A'; mem.weights = {}; renderToday(); });
    await toView(w, 'dumbbell-hip-thrust');
    const a1play = await playing(w, 'dumbbell-hip-thrust'); const a1s = await vstate(w, 'dumbbell-hip-thrust');
    await w.waitForTimeout(400); await w.screenshot({ path: S + '/shots/412-video-motion-a1.png' });
    ok('HT-040: 연속 영상(힙 쓰러스트) — 화면에 보이면 소리 없이 반복 재생, 정지 그림 위에 겹침', a1play && a1s.kind === 'motion' && a1s.on && a1s.imgOk && (await w.evaluate(() => { const v = document.querySelector('#todayBody video.exVid[data-vid="dumbbell-hip-thrust"]'); return v.muted && v.loop && v.playsInline; })), JSON.stringify(a1s));
    await toView(w, 'wall-squat'); await w.waitForTimeout(700);
    const ws0 = await vstate(w, 'wall-squat');
    const btnTxt0 = await w.textContent('#todayBody [data-vidbtn="wall-squat"]');
    const a1off = await vstate(w, 'dumbbell-hip-thrust');
    await w.click('#todayBody [data-vidbtn="wall-squat"]'); const wsplay = await playing(w, 'wall-squat');
    await w.screenshot({ path: S + '/shots/412-video-two-a3.png' });
    const ws1 = await vstate(w, 'wall-squat'); const btnTxt1 = await w.textContent('#todayBody [data-vidbtn="wall-squat"]');
    await w.click('#todayBody [data-vidbtn="wall-squat"]'); await w.waitForTimeout(300); const ws2 = await vstate(w, 'wall-squat');
    ok('HT-040: 두 자세 영상(벽 스쿼트) — 누르기 전엔 받지도 재생하지도 않음, "▶ 두 자세 보기" 누르면 재생, 다시 누르면 멈추고 그림', !ws0.src && ws0.paused && !ws0.on && /두 자세 보기/.test(btnTxt0) && wsplay && ws1.on && /그림 보기/.test(btnTxt1) && ws2.paused && !ws2.on && ws2.imgOk, JSON.stringify({ ws0, ws1, ws2, btnTxt0, btnTxt1 }));
    ok('HT-040: 화면 밖으로 나간 연속 영상은 멈춤', a1off.paused, JSON.stringify(a1off));
    await w.click('#todayBody [data-vidbtn="wall-squat"]'); await playing(w, 'wall-squat');
    const media = await w.evaluate(async () => { const k = (await caches.keys()).find(x => x.startsWith('hometraining-media@')); return k ? (await (await caches.open(k)).keys()).map(r => r.url.split('/').pop().split('?')[0]) : []; });
    ok('HT-040: 재생한 영상만 저장(힙 쓰러스트·벽 스쿼트 있음, 안 본 플로어 프레스·크런치 없음)', media.some(u => /^dumbbell-hip-thrust.*\.mp4$/.test(u)) && media.some(u => /^wall-squat.*\.mp4$/.test(u)) && !media.some(u => /^dumbbell-floor-press/.test(u)) && !media.some(u => /^crunch/.test(u)), JSON.stringify(media));
    const recBefore = await w.evaluate(() => JSON.stringify({ log: mem.log, inbody: mem.inbody }));
    await cx.setOffline(true);
    await w.reload(); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null); await asTwo(w);
    await w.evaluate(() => { curKey = 'A'; mem.weights = {}; renderToday(); });
    await toView(w, 'dumbbell-hip-thrust'); const offA1 = await playing(w, 'dumbbell-hip-thrust');
    await toView(w, 'wall-squat'); await w.click('#todayBody [data-vidbtn="wall-squat"]'); const offWs = await playing(w, 'wall-squat');
    await toView(w, 'band-clamshell'); await w.click('#todayBody [data-vidbtn="band-clamshell"]'); await w.waitForTimeout(800);
    const offClam = await w.evaluate(() => { const b = document.querySelector('#todayBody [data-vidbtn="band-clamshell"]'); const pic = document.querySelector('#todayBody .exPic[data-img="band-clamshell"]'); return { btn: b.textContent, disabled: b.disabled, video: !!pic.querySelector('video'), imgOk: pic.querySelector('img').classList.contains('ok') }; });
    await w.evaluate(() => { curKey = 'B'; renderToday(); }); await toView(w, 'crunch'); await w.waitForTimeout(800);
    const offCrunch = await vstate(w, 'crunch');
    const recAfter = await w.evaluate(() => JSON.stringify({ log: mem.log, inbody: mem.inbody }));
    ok('HT-040/오프라인: 한 번 재생한 영상(힙 쓰러스트·벽 스쿼트)은 오프라인에서도 재생', offA1 && offWs, JSON.stringify({ offA1, offWs }));
    ok('HT-040/오프라인: 안 본 두 자세 영상(클램쉘)은 "영상을 불러오지 못했어요" + 정지 그림 유지, 안 본 연속 영상(크런치)은 요청 없이 정지 그림', /불러오지 못했어요/.test(offClam.btn) && offClam.disabled && !offClam.video && offClam.imgOk && !offCrunch.src && !offCrunch.on, JSON.stringify({ offClam, offCrunch }));
    ok('HT-040: 영상 재생·오프라인 전환 후에도 운동 기록·인바디 그대로, 페이지 오류 0', recBefore === recAfter && !pe.length, JSON.stringify({ pe: pe.slice(0, 3), ce: ce.slice(0, 3) }));
    await cx.close();
  }
  {
    // B. 재생 실패 → 정지 그림(서비스워커 우회)
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    await cx.route('**/videos/dumbbell-hip-thrust*.mp4*', rt => rt.fulfill({ status: 404, body: 'x' }));
    await cx.route('**/videos/wall-squat*.mp4*', rt => rt.fulfill({ status: 200, contentType: 'video/mp4', body: 'not a video' }));
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null); await asTwo(w);
    await w.evaluate(() => { curKey = 'A'; mem.weights = {}; renderToday(); });
    await w.evaluate(() => document.querySelector('#todayBody .exPic[data-img="dumbbell-hip-thrust"]').scrollIntoView({ block: 'center' })); await w.waitForTimeout(1500);
    const f1 = await w.evaluate(() => { const pic = document.querySelector('#todayBody .exPic[data-img="dumbbell-hip-thrust"]'); return { video: !!pic.querySelector('video'), imgOk: pic.querySelector('img').classList.contains('ok') }; });
    await w.evaluate(() => document.querySelector('#todayBody .exPic[data-img="wall-squat"]').scrollIntoView({ block: 'center' }));
    await w.click('#todayBody [data-vidbtn="wall-squat"]'); await w.waitForTimeout(1500);
    const f2 = await w.evaluate(() => { const pic = document.querySelector('#todayBody .exPic[data-img="wall-squat"]'); const b = document.querySelector('#todayBody [data-vidbtn="wall-squat"]'); return { video: !!pic.querySelector('video'), imgOk: pic.querySelector('img').classList.contains('ok'), btn: b.textContent, disabled: b.disabled }; });
    ok('HT-040: 연속 영상 404 → 영상 제거, 정지 그림 그대로', !f1.video && f1.imgOk && !pe.length, JSON.stringify(f1));
    ok('HT-040: 두 자세 영상이 깨진 파일 → "영상을 불러오지 못했어요", 정지 그림 그대로', !f2.video && f2.imgOk && /불러오지 못했어요/.test(f2.btn) && f2.disabled, JSON.stringify(f2));
    await cx.close();
  }
  {
    // C. 동작 줄이기 설정 → 자동 재생 없음, 정지 그림 + 버튼으로만
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const w = await cx.newPage();
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null);
    await w.evaluate(() => { curKey = 'A'; mem.weights = {}; renderToday(); document.querySelector('#todayBody .exPic[data-img="dumbbell-hip-thrust"]').scrollIntoView({ block: 'center' }); }); await w.waitForTimeout(1200);
    const r0 = await vstate(w, 'dumbbell-hip-thrust'); const bt = await w.textContent('#todayBody [data-vidbtn="dumbbell-hip-thrust"]');
    await w.click('#todayBody [data-vidbtn="dumbbell-hip-thrust"]'); const r1 = await playing(w, 'dumbbell-hip-thrust');
    ok('HT-040: 동작 줄이기 설정이면 연속 영상도 자동 재생 안 함(정지 그림), "▶ 동작 영상 보기" 누르면 재생', !r0.src && r0.paused && !r0.on && r0.imgOk && /동작 영상 보기/.test(bt) && r1, JSON.stringify({ r0, bt, r1 }));
    await cx.close();
  }
  {
    // D. 운동 상세(라이브러리)
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage();
    await w.goto(URL + 'index.html#lib'); await w.waitForSelector('#libGrid .lopen'); await w.waitForFunction(() => IMG_META !== null); await asTwo(w);
    await w.click('.lopen[data-lib="a1"]'); const d1 = await playing(w, 'dumbbell-hip-thrust', '#modalCard');
    await w.screenshot({ path: S + '/shots/412-video-detail-a1.png' });
    await w.evaluate(() => hideModal()); await w.waitForTimeout(300);
    const closed = await w.evaluate(() => { const v = document.querySelector('video.exVid[data-vid="dumbbell-hip-thrust"]'); return !v || v.paused || !v.isConnected || !document.querySelector('#modal').offsetParent; });
    await w.click('.lopen[data-lib="b1"]'); await w.waitForTimeout(800);
    const b1a = await vstate(w, 'dumbbell-neutral-grip-bench-press', '#modalCard');
    await w.click('#modalCard [data-vidbtn="dumbbell-neutral-grip-bench-press"]'); const b1p = await playing(w, 'dumbbell-neutral-grip-bench-press', '#modalCard');
    ok('HT-040: 운동 상세 — 연속 영상은 바로 반복 재생, 두 자세 영상은 버튼 누를 때만', d1 && !b1a.src && b1a.paused && b1p && closed, JSON.stringify({ d1, b1a, b1p, closed }));
    await cx.close();
  }

  // ---- HT-045: 운동 수정본 15종(그림·썸네일·두 자세 영상), 힙 쓰러스트 중량, 굿모닝 링크, a8 옵션별 전용 미디어 ----
  {
    const H45 = QA45.map(q => q.id);
    ok('HT-045: 15종 그림·썸네일·영상 해시 = 인계 QA = manifest(HT-051 로 바뀐 항목은 이전 해시로 확인), 승인 해시 없음', QA45.length === 15 && QA45.every(q => { const m = MANIFEST.find(z => z.id === q.id), v = VQA45.find(z => z.id === q.id); if (m && m.ht051) return v && m.ht051.previous.video_sha256 === v.sha256 && (q.app_id === 'a8' ? m.ht051.previous.sha256 === q.sha256 : m.sha256 === q.sha256) && !('approved_sha256' in m); return m && v && SHA(path.join(NEW, m.path)) === q.sha256 && m.sha256 === q.sha256 && SHA(path.join(NEW, m.thumb)) === q.thumb_sha256 && SHA(path.join(NEW, m.video.path)) === v.sha256 && m.video.sha256 === v.sha256 && m.video.source_image_sha256 === q.sha256 && m.video.kind === 'two' && !('approved_sha256' in m) && m.ht045.decision === 'adopted'; }), JSON.stringify(H45));
    ok('HT-045: 이전 영상 해시는 다시 쓰지 않음(15종 모두 영상 해시 바뀜, 새 편 다리 항목 제외)', QA45.filter(q => q.id !== 'hanging-straight-leg-raise-arm-sling').every(q => { const m = MANIFEST.find(z => z.id === q.id); return m.ht045.previous.video_sha256 && m.ht045.previous.video_sha256 !== m.video.sha256; }));
    ok('HT-052: 영상 수 38 = 모두 연속(두 자세 0)', MANIFEST.filter(m => m.video).length === 38 && MANIFEST.filter(m => m.video && m.video.kind === 'motion').length === 38);
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null); await asTwo(w);
    const a1 = await w.evaluate(() => { const out = {}; curKey = 'A';
      delete mem.weights.a1; renderToday(); const sel = () => document.querySelector('select[data-w="a1"]');
      out.order = [...sel().options].map(o => o.value + ':' + o.textContent); out.newDefault = sel().value;
      mem.weights.a1 = 1; renderToday(); out.keep1 = sel().value + ':' + sel().selectedOptions[0].textContent;
      mem.weights.a1 = 0; renderToday(); out.keep0 = sel().value;
      out.past = sessWeight(R.A.ex.find(e => e.id === 'a1'), { date: '2026-01-01', w: { a1: 1 } });
      out.past0 = sessWeight(R.A.ex.find(e => e.id === 'a1'), { date: '2026-01-01', w: { a1: 0 } });
      delete mem.weights.a1; renderToday(); return out; });
    ok('HT-045: 힙 쓰러스트 중량 — 표시 순서 맨몸·5kg×1·7kg×1·10kg×1·10kg×2, 새 선택 기본 맨몸(인덱스 2)', JSON.stringify(a1.order) === JSON.stringify(['2:맨몸', '3:5kg×1', '4:7kg×1', '0:10kg×1', '1:10kg×2']) && a1.newDefault === '2', JSON.stringify(a1));
    ok('HT-045: 힙 쓰러스트 — 기존 선택 인덱스(0·1)와 과거 세션 저장 인덱스는 다시 매핑하지 않음(1 = 10kg×2, 0 = 10kg×1)', a1.keep1 === '1:10kg×2' && a1.keep0 === '0' && a1.past === '10kg×2' && a1.past0 === '10kg×1', JSON.stringify(a1));
    const a2 = await w.evaluate(() => { curKey = 'A'; renderToday(); const ex = document.querySelector('[data-ex="a2"]').closest('.ex'); const a = [...ex.querySelectorAll('a.vlink')].map(x => ({ href: x.getAttribute('href'), t: x.textContent })); return { a, title: ex.textContent.slice(0, 80) }; });
    ok('HT-045: 굿모닝 — 유튜브 검색 대신 고정 참고 영상 https://www.youtube.com/watch?v=Hoapumvdu5A, 이름 "가슴에 덤벨을 안은 힙힌지 (굿모닝 변형)"', a2.a.some(x => x.href === 'https://www.youtube.com/watch?v=Hoapumvdu5A' && /굿모닝/.test(x.t)) && !a2.a.some(x => /results\?search_query/.test(x.href)) && /가슴에 덤벨을 안은 힙힌지/.test(a2.title), JSON.stringify(a2));
    const a8 = await w.evaluate(() => { const out = {}; curKey = 'A';
      for (const o of [0, 1, 2]) { mem.weights.a8 = o; renderToday(); const ex = document.querySelector('[data-ex="a8"]').closest('.ex'); out[o] = { img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || null, vid: (ex.querySelector('video.exVid') || {}).dataset?.vid || null, prep: !!ex.querySelector('.exPic.noimg'), btn: !!ex.querySelector('[data-vidbtn]') }; }
      delete mem.weights.a8; renderToday(); return out; });
    ok('HT-045: a8 옵션 0 = 니레이즈 그림·영상, 옵션 1 = 편 다리 레그레이즈 전용 그림·영상(니레이즈 재사용 없음), 옵션 2 = 리버스 크런치 그대로', a8[0].img === 'hanging-knee-raise-arm-sling' && a8[0].vid === 'hanging-knee-raise-arm-sling' && a8[1].img === 'hanging-straight-leg-raise-arm-sling' && a8[1].vid === 'hanging-straight-leg-raise-arm-sling' && a8[2].img === 'reverse-crunch' && a8[2].vid === 'reverse-crunch' && a8[1].btn, JSON.stringify(a8));
    const keep = await w.evaluate(() => { const out = {}; curKey = 'A'; mem.weights.a7 = 1; renderToday(); out.a7 = (document.querySelector('[data-ex="a7"]').closest('.ex').querySelector('.exPic[data-img]') || {}).dataset?.img; curKey = 'B'; mem.weights.b1 = 2; renderToday(); out.b1 = (document.querySelector('[data-ex="b1"]').closest('.ex').querySelector('.exPic[data-img]') || {}).dataset?.img; mem.weights = {}; renderToday(); return out; });
    ok('HT-045: a7 수건 햄스트링 컬·b1 플로어 프레스 대체 옵션 유지', keep.a7 === 'towel-hamstring-curl' && keep.b1 === 'dumbbell-floor-press', JSON.stringify(keep));
    await cx.close();
    // a8 편 다리 항목이 등록 실패(manifest 에 없음)·해시 불일치면 니레이즈 그림·영상 대신 '준비 중'
    for (const [label, mut] of [['missing', m => m.filter(x => x.id !== 'hanging-straight-leg-raise-arm-sling')], ['hash', m => { const x = m.find(z => z.id === 'hanging-straight-leg-raise-arm-sling'); x.video.source_image_sha256 = '0'.repeat(64); return m; }]]) {
      const c2 = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
      await c2.route('**/assets/exercises/manifest.json', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mut(JSON.parse(JSON.stringify(MANIFEST)))) }));
      const q = await c2.newPage(); await q.goto(URL + 'index.html#today'); await q.waitForSelector('#todayBody .card'); await q.waitForFunction(() => IMG_META !== null);
      const r = await q.evaluate(() => { curKey = 'A'; mem.weights.a8 = 1; renderToday(); const ex = document.querySelector('[data-ex="a8"]').closest('.ex'); return { img: (ex.querySelector('.exPic[data-img]') || {}).dataset?.img || null, vid: (ex.querySelector('video.exVid') || {}).dataset?.vid || null, prep: /준비 중/.test((ex.querySelector('.exPic') || {}).textContent || ''), knee: !!ex.querySelector('[data-img="hanging-knee-raise-arm-sling"],[data-vid="hanging-knee-raise-arm-sling"]'), stick: !!ex.querySelector('[data-anim]') }; });
      await c2.close();
      if (label === 'missing') ok('HT-045: 편 다리 항목 미등록이면 옵션 1은 "준비 중"(니레이즈 그림·영상·막대그림 없음)', !r.img && !r.vid && r.prep && !r.knee && !r.stick, JSON.stringify(r));
      else ok('HT-045: 편 다리 영상 원본 해시 불일치면 그 영상만 빼고 새 정지 그림(니레이즈 영상 대체 없음)', r.img === 'hanging-straight-leg-raise-arm-sling' && !r.vid && !r.knee && !r.stick, JSON.stringify(r));
    }
    // 새 영상 재생 실패 → 새 정지 그림, 막대그림 없음
    const c3 = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    await c3.route('**/videos/crunch*.mp4*', rt => rt.fulfill({ status: 404, body: 'x' }));
    const q3 = await c3.newPage(); await q3.goto(URL + 'index.html#today'); await q3.waitForSelector('#todayBody .card'); await q3.waitForFunction(() => IMG_META !== null); await asTwo(q3);
    await q3.evaluate(() => { curKey = 'B'; mem.weights = {}; renderToday(); document.querySelector('#todayBody .exPic[data-img="crunch"]').scrollIntoView({ block: 'center' }); });
    await q3.click('#todayBody [data-vidbtn="crunch"]'); await q3.waitForTimeout(1500);
    const f3 = await q3.evaluate(() => { const ex = document.querySelector('[data-ex="b6"]').closest('.ex'); const img = ex.querySelector('.exPic[data-img] img'); return { video: !!ex.querySelector('video'), imgOk: !!img && img.classList.contains('ok'), src: img && img.getAttribute('src'), stick: !!ex.querySelector('[data-anim],[data-motion]'), btn: (ex.querySelector('[data-vidbtn]') || {}).textContent }; });
    await c3.close();
    ok('HT-045: 두 자세 영상(크런치) 재생 실패 → 새 정지 그림 표시, 막대그림 없음', !f3.video && f3.imgOk && /crunch\.webp/.test(f3.src) && !f3.stick && /불러오지 못했어요/.test(f3.btn), JSON.stringify(f3));
    // 두 자세 영상 디코딩·재생(15종 모두, 오늘 탭/상세와 무관하게 브라우저에서 실제 재생)
    const c4 = await browser.newContext({ serviceWorkers: 'block' }); const q4 = await c4.newPage(); await q4.goto(URL + 'index.html#today'); await q4.waitForSelector('#todayBody .card');
    const dec = await q4.evaluate(async (list) => { const out = {}; for (const p of list) { const v = document.createElement('video'); v.muted = true; v.src = p; document.body.appendChild(v); out[p.split('/').pop()] = await new Promise(res => { const t = setTimeout(() => res('timeout'), 6000); v.onerror = () => { clearTimeout(t); res('error'); }; v.play().then(() => setTimeout(() => { clearTimeout(t); res(v.currentTime > 0.2 && v.videoWidth === 720 ? 'ok' : 'stall'); }, 600)).catch(() => { clearTimeout(t); res('playfail'); }); }); v.remove(); } return out; }, QA45.map(q => MANIFEST.find(m => m.id === q.id).video.path));
    await c4.close();
    ok('HT-045: 교체 영상 15종 모두 브라우저에서 디코딩·재생(720 폭, 시간 진행)', Object.values(dec).length === 15 && Object.values(dec).every(x => x === 'ok'), JSON.stringify(dec));
  }

  // ---- HT-052: '두 자세' 31종 → 연속 영상(실제 manifest) ----
  {
    const U52 = JSON.parse(fs.readFileSync(path.join(NEW, 'ai_workspace/HT-052_manifest_updates.json'), 'utf8'));
    ok('HT-052: 31종 영상 해시 = 인계 = manifest, 이전 영상 해시·포스터(정지 그림) 해시 일치 기록, 정지 그림은 그대로', U52.length === 31 && U52.every(u => { const m = MANIFEST.find(z => z.id === u.id); return m && m.video.sha256 === u.video.sha256 && SHA(path.join(NEW, m.video.path)) === u.video.sha256 && /-ht052\.mp4$/.test(m.video.path) && m.video.kind === 'motion' && m.ht052.previous.video_sha256 === u.previous_video_sha256 && m.sha256 === u.required_poster_sha256 && SHA(path.join(NEW, m.path)) === u.required_poster_sha256; }));
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage(); const pe = []; w.on('pageerror', e => pe.push(e.message));
    await w.goto(URL + 'index.html#today'); await w.waitForSelector('#todayBody .card'); await w.waitForFunction(() => IMG_META !== null);
    const res = await w.evaluate(async () => { const out = { played: [], notPlayed: [], btns: 0 };
      for (const [k, wts] of [['A', {}], ['A', { a3: 1, a7: 1, a8: 1 }], ['B', {}], ['B', { b1: 2 }], ['C', {}]]) { curKey = k; mem.weights = wts; renderToday();
        out.btns += document.querySelectorAll('#todayBody [data-vidbtn]').length;
        for (const v of document.querySelectorAll('#todayBody video.exVid')) { if (out.played.includes(v.dataset.vid)) continue; v.scrollIntoView({ block: 'center' });
          let okp = false; for (let t = 0; t < 60 && !okp; t++) { okp = !v.paused && v.classList.contains('on') && v.currentTime > 0.2; if (!okp) await new Promise(z => setTimeout(z, 100)); }
          (okp ? out.played : out.notPlayed).push(v.dataset.vid); } }
      mem.weights = {}; renderToday(); return out; });
    await cx.close();
    ok('HT-052(실제 manifest): 오늘 탭 A·B·C(대체 동작 포함)·준비/마무리 영상이 화면에 보이면 모두 저절로 재생, "두 자세 보기" 버튼 0', res.notPlayed.length === 0 && res.played.length >= 33 && res.btns === 0 && !pe.length, JSON.stringify({ n: res.played.length, notPlayed: res.notPlayed, btns: res.btns }));
  }

  // ---- R11: 이미지 로딩/실패 상태(서비스워커 우회, 네트워크 지연·실패 재현) ----
  for (const mode of ['slow', 'fail']) {
    const cx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' });
    const w = await cx.newPage();
    let release; const gate = new Promise(r => release = r);
    await w.route('**/*.webp', async r => { if (mode === 'fail') return r.abort(); await gate; return r.continue(); });
    await w.goto(URL + 'index.html#lib'); await w.waitForSelector('#libGrid .lcard'); await noMine(w);
    await w.click('#libMuscle .chip[data-m="arm"]');
    if (mode === 'slow') {
      await w.waitForSelector('#libGrid .prep.loading');
      const st1 = await w.evaluate(() => ({ loaders: document.querySelectorAll('#libGrid .prep.loading').length, visibleBlank: [...document.querySelectorAll('#libGrid img')].some(i => !i.classList.contains('ok') && getComputedStyle(i).opacity !== '0') }));
      await w.screenshot({ path: S + '/shots/412-r11-loading.png' });
      ok('R11: 느린 네트워크 — 빈 칸 대신 "이미지 불러오는 중" 표시', st1.loaders === 4 && !st1.visibleBlank, JSON.stringify(st1));
      release();
      await w.waitForFunction(() => document.querySelectorAll('#libGrid img.ok').length === 4 && !document.querySelector('#libGrid .prep.loading'));
      ok('R11: 로드 완료 후 이미지 표시·로딩 표시 제거', true);
    } else {
      await w.waitForFunction(() => document.querySelectorAll('#libGrid .prep.failed').length === 4);
      await shot(w, S + '/shots/412-r11-failed.png');
      ok('R11: 로드 실패 — "이미지를 불러오지 못했어요" 명시', (await w.textContent('#libGrid')).includes('불러오지 못했어요'));
    }
    await cx.close();
  }

  // ---- 화면 캡처: 주간·인바디·가이드(가상 데이터) ----
  {
    const cs = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const z = await cs.newPage();
    await z.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify({ log: [{ date: dayAgo(1), key: 'A', done: 20, tot: 28, detail: [] }, { date: dayAgo(2), key: 'C', done: 1, tot: 1, detail: [] }], weights: {}, inbody: [{ date: dayAgo(30), w: 70, m: 30, f: 25, r: 0.9, l: 2 }, { date: dayAgo(2), w: 70.2, m: 30.6, f: 23.8, r: 0.88, l: 2 }], session: null, start: dayAgo(40) })]);
    for (const v of ['week', 'body', 'guide']) { await z.goto(URL + 'index.html#' + v); await z.waitForSelector('#v-' + v + '.on'); await shot(z, S + `/shots/412-${v === 'body' ? 'inbody-sample' : v}.png`); }
    await z.goto(URL + 'index.html#today'); await z.waitForSelector('#todayBody .card');
    await z.evaluate(() => { mem.weights.b1 = 2; curKey = 'B'; renderToday(); document.querySelector('[data-ex="b1"]').closest('.ex').scrollIntoView({ block: 'start' }); });
    await shot(z, S + '/shots/412-r12-variant.png');
    await cs.close();
  }


  const csp = errors.filter(e => /Content Security Policy|Refused/i.test(e));
  ok('CSP 위반 없음', csp.length === 0, csp.join(' | '));
  ok('콘솔/페이지 오류 없음', errors.length === 0, errors.join(' | '));
  if (results.some(r => !r.pass)) await saveFailEvidence('assert');
  await browser.close();
  fs.writeFileSync(S + '/results.json', JSON.stringify(results, null, 1));
  const f = results.filter(r => !r.pass).length;
  console.log(`\n${results.length - f}/${results.length} passed`);
  process.exit(f ? 1 : 0);
})().catch(async e => { console.error(e); await saveFailEvidence('exception').catch(x => console.error('증거 저장 실패', x)); process.exit(2); });
