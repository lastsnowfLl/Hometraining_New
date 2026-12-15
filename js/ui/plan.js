// v3.2 12주 탭 (#/plan) — 2026-12-15 사용자 요청 예외로 Claude 작성
// "12주 전체 루틴이 정리된 화면, 목표를 알고 운동하고 싶다"
// 축분할 12주(사이클 3개 × 4주: 스트렝스 → 볼륨 → 30회 채우기 → 디로딩, RPE 7·8·9) 기준으로
// 지금 위치 · 몸 목표 · 주차 유형 · 사이클 · 핵심 운동 목표 · D1~D6 구성 · 운동별 12주 무게를 한 화면에 모은다.
// 시작 주는 목표 탭·홈 루틴과 같은 settings.axisStart(월요일)를 쓴다.
import {
  ABS_FAT_PCT, CYCLES, DB_STEPS, SHOULDER_GOAL,
  programPosition, thisMonday, fatToLose
} from '../core/program.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const DAY = 86400000;
const md = (s) => {
  const [, m, d] = s.split('-');
  return `${Number(m)}월 ${Number(d)}일`;
};
const addDays = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const repsText = (r) => (!Array.isArray(r) ? '' : r[0] === r[1] ? `${r[0]}회` : `${r[0]}~${r[1]}회`);

// 주차 유형(4주 한 사이클). 첫 주부터 차례로.
const WEEK_TYPES = [
  { key: 'strength', short: '스', name: '스트렝스', desc: '무겁게 5~8회. 첫 세트는 내릴 때 3~4초에 걸쳐 천천히.' },
  { key: 'volume', short: '볼', name: '볼륨', desc: '조금 가볍게 8~12회, 세트를 늘려 운동량을 채워요.' },
  { key: 'effective', short: '채', name: '30회 채우기', desc: '주요 운동은 쉬어 가며 합계 30회를 채워요(RPE 9).' },
  { key: 'deload', short: '디', name: '디로딩', desc: '세트를 줄이고 회복해요. 실내자전거는 꼭 해요.' }
];

// 핵심 운동 12주 목표(사용자 선택: 리버스 플라이 + 벤치 덤벨 프레스, 목표 탭의 Y자 들기·푸시업도 함께).
// 평일에 바뀌는 대체 종목(ex_64, ex_62) 기록도 같은 운동으로 본다.
const FOCUS = [
  { label: '리버스 플라이', ids: ['ex_05_incline_reverse_fly', 'ex_64_seated_bent_over_reverse_fly'], why: '뒤 어깨 · 둥근 어깨 펴기', goal: `${SHOULDER_GOAL.kg}kg · ${SHOULDER_GOAL.reps}회` },
  { label: '벤치 덤벨 프레스', ids: ['ex_32_incline_db_press', 'ex_62_flat_bench_db_press'], why: '가슴 · 어깨 앞(불편하면 무게 유지)', goal: '10kg · 6~8회' },
  { label: '엎드려 Y자 팔 들기', ids: ['ex_66_prone_y_raise'], why: '어깨 뒤 · 아래 등', goal: '맨몸 · 15회' },
  { label: '푸시업', ids: ['ex_55_floor_push_up'], why: '가슴 · 팔 · 몸통 버티기', goal: '맨몸 · 15회' }
];

// 여러 종목 중 가장 최근 세트 {weightKg, reps}.
function lastOf(records, ids) {
  let latest = null;
  for (const s of records || [])
    for (const x of s.sets || [])
      if (ids.includes(x.exerciseId) && (!latest || Date.parse(x.completedAt) >= Date.parse(latest.completedAt))) latest = x;
  return latest;
}

// 덤벨 다음 단계(10kg이면 null).
const nextStep = (kg) => DB_STEPS.find((k) => k > (kg ?? 0)) ?? null;

function section(title, cls = '') {
  const card = el('section', `lib-section goals-card plan-card ${cls}`.trim());
  if (title) card.appendChild(el('h2', 'lib-section-title', title));
  return card;
}

function row({ name, sub, now, goal, href }) {
  const li = el('li', 'plan-target-row');
  const left = el('div', 'plan-target-name');
  if (href) {
    const a = el('a', 'goals-link', name);
    a.href = href;
    left.appendChild(a);
  } else left.appendChild(el('span', '', name));
  if (sub) left.appendChild(el('span', 'plan-target-sub', sub));
  const val = el('div', 'plan-target-val');
  if (now) val.appendChild(el('span', 'plan-target-now', now));
  val.appendChild(el('span', 'plan-target-goal', goal));
  li.append(left, val);
  return li;
}

export function renderPlanView(container, { core, data }) {
  container.innerHTML = '';
  const layout = el('div', 'history-layout goals-layout plan-layout');
  const header = el('header', 'history-header');
  header.appendChild(el('h1', 'history-title', '12주 계획'));
  const body = el('div', 'lib-body goals-body');
  layout.append(header, body);
  container.appendChild(layout);
  const rerender = () => renderPlanView(container, { core, data });

  const settings = core.getSettings();
  const records = core.getRecords();
  const entries = core.getBodyEntries();
  const pos = programPosition(settings.axisStart);
  const exById = data.exercisesById || {};
  const routines = [...(data.routines || [])].sort((a, b) => a.day - b.day);

  // =================================================================
  // 1) 지금 위치: 12칸(주차 유형 글자) + 사이클 3칸
  // =================================================================
  const posCard = section('', 'plan-pos-card');
  if (!pos) {
    posCard.appendChild(el('h2', 'goals-hero-title', '12주 계획을 시작해요'));
    posCard.appendChild(el('p', 'rep-card-caption',
      '시작하면 이번 주가 1주차가 돼요. 홈에서 첫 운동을 시작해도 자동으로 시작돼요. 아래에서 12주 동안 무엇을 하는지 미리 볼 수 있어요.'));
    const startBtn = el('button', 'btn-primary goals-save', '이번 주부터 12주 시작');
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => {
      core.saveSettings({ axisStart: thisMonday() });
      rerender();
    });
    posCard.appendChild(startBtn);
  } else {
    const type = WEEK_TYPES[(Math.min(pos.week, 12) - 1) % 4];
    const rpe = 6 + pos.cycle;
    posCard.appendChild(el('span', 'goals-stage-kicker', `${md(settings.axisStart)}(월) ~ ${md(addDays(settings.axisStart, 83))}(일)`));
    posCard.appendChild(el('h2', 'goals-stage-headline', pos.done
      ? `12주 완료 (${pos.week}주차)`
      : pos.week === 12
        ? '12주차 · 쉬는 주'
        : `${pos.week}주차 · ${type.name} · RPE ${type.key === 'effective' ? 9 : rpe}`));
    if (!pos.done && pos.week < 12) posCard.appendChild(el('p', 'rep-card-caption', `이번 주: ${type.desc}`));
  }
  const strip = el('ol', 'plan-weeks');
  strip.setAttribute('aria-label', '12주 진행');
  for (let w = 1; w <= 12; w += 1) {
    const t = WEEK_TYPES[(w - 1) % 4];
    let cls = 'plan-week';
    if (pos && (pos.done || w < pos.week)) cls += ' is-done';
    if (pos && !pos.done && w === pos.week) cls += ' is-now';
    if (w % 4 === 0) cls += ' is-cycle-end';
    const li = el('li', cls);
    li.appendChild(el('span', 'plan-week-n', String(w)));
    li.appendChild(el('span', 'plan-week-t', w === 12 ? '쉼' : t.short));
    li.setAttribute('aria-label', `${w}주차 ${w === 12 ? '쉬는 주' : t.name}${cls.includes('is-now') ? ' (이번 주)' : ''}`);
    strip.appendChild(li);
  }
  posCard.appendChild(strip);
  const cyc = el('ol', 'plan-stage-names');
  for (const c of CYCLES) {
    const isNow = pos && !pos.done && c.n === pos.cycle;
    const li = el('li', isNow ? 'is-now' : '');
    li.append(el('span', 'plan-cyc-n', `사이클 ${c.n}`), el('span', 'plan-cyc-rpe', `RPE ${6 + c.n}`));
    cyc.appendChild(li);
  }
  posCard.appendChild(cyc);
  posCard.appendChild(el('p', 'rep-card-caption', '스 = 스트렝스, 볼 = 볼륨, 채 = 30회 채우기, 디 = 디로딩, 쉼 = 쉬는 주'));
  body.appendChild(posCard);

  // =================================================================
  // 2) 몸 목표
  // =================================================================
  const bodyCard = section('몸 목표');
  const goals = el('ul', 'goals-cycle-list plan-goal-list');
  goals.appendChild(el('li', '', `체지방 줄이기: 체지방률 ${ABS_FAT_PCT}% 이하(배 근육이 보이기 시작하는 범위)`));
  goals.appendChild(el('li', '', '근육 늘리기: 체지방을 빼는 동안 골격근량은 줄지 않게, 가능하면 늘리기'));
  goals.appendChild(el('li', '', '어깨 펴기: 뒤 어깨·등을 키워 둥근 어깨를 펴고 어깨 앞 부담 줄이기'));
  bodyCard.appendChild(goals);
  const last = entries.at(-1);
  const first = entries[0];
  if (last) {
    bodyCard.appendChild(el('p', 'plan-body-line', first && first !== last
      ? `처음(${md(first.date)}) 체지방률 ${first.fatPct.toFixed(1)}% · 골격근 ${first.smmKg.toFixed(1)}kg → 지금(${md(last.date)}) ${last.fatPct.toFixed(1)}% · ${last.smmKg.toFixed(1)}kg`
      : `지금(${md(last.date)}) 체지방률 ${last.fatPct.toFixed(1)}% · 골격근 ${last.smmKg.toFixed(1)}kg`));
    const kg = fatToLose(last);
    bodyCard.appendChild(el('p', 'plan-body-line', kg > 0
      ? `목표까지 지방 약 ${kg.toFixed(1)}kg. 일주일에 0.25~0.5kg씩 빼면 ${Math.ceil(kg / 0.5)}~${Math.ceil(kg / 0.25)}주 걸려요(12주면 약 3~6kg).`
      : '이미 목표 범위예요. 지금 체지방률을 지키며 근육을 늘려요.'));
  } else {
    const p = el('p', 'rep-card-caption', '인바디를 기록하면 목표까지 남은 양이 여기에 나와요. ');
    const a = el('a', 'goals-link', '목표 탭에서 인바디 기록하기');
    a.href = '#/goals';
    p.appendChild(a);
    bodyCard.appendChild(p);
  }
  body.appendChild(bodyCard);

  // =================================================================
  // 3) 핵심 운동 12주 목표
  // =================================================================
  const focusCard = section('핵심 운동 12주 목표');
  const fl = el('ul', 'plan-target-list');
  for (const f of FOCUS) {
    const e = exById[f.ids[0]];
    if (!e) continue;
    const l = lastOf(records, f.ids);
    const kg0 = e.load?.suggestedKg;
    const now = l
      ? `최근 ${l.weightKg ? `${l.weightKg}kg` : '맨몸'} × ${l.reps ?? '-'}회`
      : `시작 ${kg0 ? `${kg0}kg` : '맨몸'}`;
    fl.appendChild(row({ name: f.label, sub: f.why, now, goal: `12주 ${f.goal}`, href: `#/exercise?id=${f.ids[0]}` }));
  }
  focusCard.appendChild(fl);
  focusCard.appendChild(el('p', 'rep-card-caption',
    `덤벨은 ${DB_STEPS.join('·')}kg 순서예요. 5주차(스트렝스)에 모든 세트에서 8회를 채우면 한 단계 올려요. 오른쪽 어깨 앞이 불편하면 무게는 그대로 두고 횟수만 늘려요.`));
  body.appendChild(focusCard);

  // =================================================================
  // 4) 4주 한 사이클의 주차 유형 + 사이클 3개
  // =================================================================
  const typeCard = section('4주마다 반복하는 순서');
  const tl = el('ol', 'plan-types');
  const curType = pos && !pos.done && pos.week < 12 ? WEEK_TYPES[(pos.week - 1) % 4].key : null;
  WEEK_TYPES.forEach((t, i) => {
    const li = el('li', t.key === curType ? 'plan-type is-now' : 'plan-type');
    li.appendChild(el('span', 'plan-type-name', `${i + 1}주 ${t.name}${t.key === curType ? ' (이번 주)' : ''}`));
    li.appendChild(el('span', 'plan-type-desc', t.desc));
    tl.appendChild(li);
  });
  typeCard.appendChild(tl);
  const ol = el('ol', 'goals-cycles');
  for (const c of CYCLES) {
    let cls = 'goals-cycle';
    if (pos && !pos.done && c.n === pos.cycle) cls += ' is-now';
    else if (pos && (pos.done || c.n < pos.cycle)) cls += ' is-past';
    const li = el('li', cls);
    li.appendChild(el('p', 'goals-cycle-title', `사이클 ${c.n} · ${c.weeks} · ${c.title}${cls.includes('is-now') ? ' (지금)' : ''}`));
    const ul = el('ul', 'goals-cycle-list');
    for (const t of c.train) ul.appendChild(el('li', '', t));
    ul.appendChild(el('li', 'goals-food', `식단: ${c.food}`));
    li.appendChild(ul);
    ol.appendChild(li);
  }
  typeCard.appendChild(ol);
  body.appendChild(typeCard);

  // =================================================================
  // 5) 한 주 구성 D1~D6 (이번 주 기준 시간)
  // =================================================================
  const weekCard = section('한 주 구성 (D1~D6)');
  weekCard.appendChild(el('p', 'rep-card-caption',
    'D1~D4는 꼭 하는 날, D5·D6은 여유 있을 때 하는 날이에요. 운동 이름과 시간은 이번 주 기준이에요.'));
  const dayList = el('ul', 'plan-days');
  for (const r of routines) {
    const li = el('li', 'plan-day');
    li.dataset.day = String(Math.min(r.day, 7));
    const head = el('div', 'plan-day-head');
    head.appendChild(el('span', 'plan-day-chip', `D${r.day}`));
    const focus = String(r.focus || '').split(' · ').slice(-1)[0];
    head.appendChild(el('span', 'plan-day-name', focus));
    let minutes = null;
    try {
      const steps = core.flattenRoutine(
        r, exById,
        (id) => core.lastSetOf(records, id),
        (id) => (core.getTarget ? core.getTarget(id) : null),
        (slot) => (core.getChoice ? core.getChoice(slot) : null),
        (id) => (core.weekdaySwapOf ? core.weekdaySwapOf(id) : null)
      );
      minutes = Math.round(core.estimateMinutes(steps, exById));
    } catch (err) {
      minutes = null;
    }
    if (minutes) head.appendChild(el('span', 'plan-day-min', `약 ${minutes}분`));
    li.appendChild(head);
    li.appendChild(el('span', r.optional ? 'plan-day-tag is-opt' : 'plan-day-tag', r.optional ? '선택' : '필수'));
    const names = [];
    for (const b of r.blocks || []) {
      if (b.type !== 'main') continue;
      for (const it of b.items || []) {
        const n = exById[it.exerciseId]?.shortName || exById[it.exerciseId]?.name;
        if (n && !names.includes(n)) names.push(n);
      }
    }
    li.appendChild(el('p', 'plan-day-ex', names.join(' · ')));
    dayList.appendChild(li);
  }
  weekCard.appendChild(dayList);
  body.appendChild(weekCard);

  // =================================================================
  // 6) 운동별 12주 무게 목표 (덤벨·원판 운동, 날짜별 접기)
  // =================================================================
  const allCard = section('운동별 12주 무게 목표');
  allCard.appendChild(el('p', 'rep-card-caption',
    '무게를 쓰는 운동만 모았어요. 횟수는 주차마다 루틴이 정하고, 무게는 스트렝스 주에 모든 세트에서 8회를 채우면 한 단계 올려요. 밴드·맨몸 운동은 RPE에 맞춰 횟수를 늘려요.'));
  for (const r of routines) {
    const seen = new Set();
    const rows = [];
    for (const b of r.blocks || []) {
      if (b.type !== 'main') continue;
      for (const it of b.items || []) {
        const e = exById[it.exerciseId];
        const type = e?.load?.type;
        if (!e || seen.has(e.id) || e.mode !== 'reps') continue;
        if (!['dumbbell-pair', 'dumbbell-single', 'plate'].includes(type)) continue;
        seen.add(e.id);
        const swap = core.WEEKDAY_SWAPS?.[e.id];
        const l = lastOf(records, [e.id, swap, it.weekdayAlt].filter(Boolean));
        const kg = (l?.weightKg > 0 ? l.weightKg : null) ?? e.load?.suggestedKg ?? null;
        const nowText = `${l ? '최근' : '시작'} ${kg ?? '-'}kg`;
        let goal;
        if (type === 'plate') goal = `12주 ${kg}kg · 횟수로`;
        else {
          const nx = nextStep(kg);
          goal = nx ? `12주 ${nx}kg` : `12주 ${kg}kg · 횟수로`;
        }
        rows.push(row({ name: e.shortName || e.name, sub: `이번 주 ${repsText(it.reps)}`, now: nowText, goal, href: `#/exercise?id=${e.id}` }));
      }
    }
    if (!rows.length) continue;
    const det = el('details', 'plan-details');
    det.dataset.day = String(Math.min(r.day, 7));
    det.appendChild(el('summary', 'plan-details-sum', `D${r.day} ${String(r.focus || '').split(' · ').slice(-1)[0]} (${rows.length}개)`));
    const ul = el('ul', 'plan-target-list');
    rows.forEach((x) => ul.appendChild(x));
    det.appendChild(ul);
    allCard.appendChild(det);
  }
  allCard.appendChild(el('p', 'rep-card-caption', '덤벨이 10kg까지라 10kg인 운동은 무게 대신 횟수와 RPE로 올려요.'));
  body.appendChild(allCard);

  body.appendChild(el('p', 'rep-card-caption goals-foot',
    '목표는 일반적인 근력 운동 진행 규칙으로 정한 거예요. 아프거나 자세가 무너지면 목표보다 몸 상태를 먼저 봐요.'));
}
