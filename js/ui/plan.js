// v2.16 12주 탭 (#/plan) — 2026-12-15 사용자 요청 예외로 Claude 작성
// "12주 전체 루틴이 정리된 화면, 목표를 알고 운동하고 싶다"
// 지금 위치 · 몸 목표 · 핵심 운동 목표 · 2주 단위 6단계 · 7일 루틴 · 운동별 12주 목표를 한 화면에 모은다.
// 계산은 core/program.js(CYCLES, twelveWeekTarget)를 쓰고, 이 화면은 그리기만 한다.
import {
  ABS_FAT_PCT, CYCLES, FOCUS_GROUPS, FOCUS_IDS, DB_STEPS,
  programPosition, programRange, fatToLose, twelveWeekTarget, lastSetOfAny
} from '../core/program.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const md = (s) => {
  const [, m, d] = s.split('-');
  return `${Number(m)}월 ${Number(d)}일`;
};

const repsText = ([lo, hi]) => (lo === hi ? `${lo}회` : `${lo}~${hi}회`);
const kgText = (kg) => (Number.isFinite(kg) && kg > 0 ? `${kg}kg` : '맨몸');

// 다음 차례 루틴(홈 화면과 같은 규칙: 마지막으로 끝낸 날의 다음 날).
function nextRoutineDay(routines, records) {
  if (!records.length) return 1;
  let latest = null;
  for (const r of records) {
    if (!latest || (Date.parse(r.endedAt) || 0) >= (Date.parse(latest.endedAt) || 0)) latest = r;
  }
  const last = routines.find((r) => r.id === latest.routineId);
  if (!last) return 1;
  const maxDay = routines.reduce((m, r) => Math.max(m, r.day || 0), 7);
  return (last.day % maxDay) + 1;
}

// 루틴 본운동에서 종목별 횟수 범위(여러 날에 나오면 아래는 최소, 위는 최대).
function routineRanges(routines, swaps) {
  const map = new Map();
  for (const r of routines) {
    for (const b of r.blocks || []) {
      if (b.type !== 'main') continue;
      for (const it of b.items || []) {
        if (!Array.isArray(it.reps)) continue;
        for (const id of [it.exerciseId, swaps?.[it.exerciseId]].filter(Boolean)) {
          const cur = map.get(id);
          map.set(id, cur ? [Math.min(cur[0], it.reps[0]), Math.max(cur[1], it.reps[1])] : [...it.reps]);
        }
      }
    }
  }
  return map;
}

function section(title, cls = '') {
  const card = el('section', `lib-section goals-card plan-card ${cls}`.trim());
  if (title) card.appendChild(el('h2', 'lib-section-title', title));
  return card;
}

// 지금 → 12주 목표 한 줄
function targetRow({ name, sub, t, href }) {
  const row = el('li', 'plan-target-row');
  const left = el('div', 'plan-target-name');
  if (href) {
    const a = el('a', 'goals-link', name);
    a.href = href;
    left.appendChild(a);
  } else {
    left.appendChild(el('span', '', name));
  }
  if (sub) left.appendChild(el('span', 'plan-target-sub', sub));
  const val = el('div', 'plan-target-val');
  const nowLabel = t.now.fromRecord ? '최근' : '지금';
  val.appendChild(el('span', 'plan-target-now', `${nowLabel} ${kgText(t.now.kg)} · ${repsText(t.now.reps)}`));
  val.appendChild(el('span', 'plan-target-goal', `12주 ${kgText(t.goal.kg)} · ${repsText(t.goal.reps)}`));
  row.append(left, val);
  return row;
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
  const pos = programPosition(settings.programStart);
  const range = programRange(settings.programStart);
  const routines = [...(data.routines || [])].sort((a, b) => a.day - b.day);
  const exById = data.exercisesById || {};
  const swaps = core.WEEKDAY_SWAPS || {};
  const ranges = routineRanges(routines, swaps);

  // =================================================================
  // 1) 지금 위치: 12칸 막대 + 단계 이름
  // =================================================================
  const posCard = section('', 'plan-pos-card');
  if (!pos) {
    posCard.appendChild(el('h2', 'goals-hero-title', '12주 계획을 시작해요'));
    posCard.appendChild(el('p', 'rep-card-caption',
      '시작하면 오늘이 1주차가 되고, 2주마다 한 단계씩 운동량을 올려요. 아래에서 12주 동안 무엇을 하는지 미리 볼 수 있어요.'));
    const startBtn = el('button', 'btn-primary goals-save', '오늘부터 12주 시작');
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => {
      core.saveSettings({ programStart: today() });
      rerender();
    });
    posCard.appendChild(startBtn);
  } else {
    const cur = CYCLES[pos.cycle - 1];
    posCard.appendChild(el('span', 'goals-stage-kicker', `${md(range.start)} ~ ${md(range.end)}`));
    posCard.appendChild(el('h2', 'goals-stage-headline', pos.done
      ? `12주 완료 (${pos.week}주차)`
      : `${pos.week}주차 · ${cur.n}단계 ${cur.title}`));
  }
  const strip = el('ol', 'plan-weeks');
  strip.setAttribute('aria-label', '12주 진행');
  for (let w = 1; w <= 12; w += 1) {
    let cls = 'plan-week';
    if (pos && (pos.done || w < pos.week)) cls += ' is-done';
    if (pos && !pos.done && w === pos.week) cls += ' is-now';
    if (w % 2 === 0) cls += ' is-cycle-end';
    const li = el('li', cls, String(w));
    li.setAttribute('aria-label', `${w}주차${cls.includes('is-now') ? ' (이번 주)' : cls.includes('is-done') ? ' (지남)' : ''}`);
    strip.appendChild(li);
  }
  posCard.appendChild(strip);
  const stageNames = el('ol', 'plan-stage-names');
  for (const c of CYCLES) {
    const isNow = pos && !pos.done && c.n === pos.cycle;
    stageNames.appendChild(el('li', isNow ? 'is-now' : '', c.title));
  }
  posCard.appendChild(stageNames);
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
    const kg = fatToLose(last);
    const lines = [];
    if (first && first !== last) {
      lines.push(`처음(${md(first.date)}) 체지방률 ${first.fatPct.toFixed(1)}% · 골격근 ${first.smmKg.toFixed(1)}kg → 지금(${md(last.date)}) ${last.fatPct.toFixed(1)}% · ${last.smmKg.toFixed(1)}kg`);
    } else {
      lines.push(`지금(${md(last.date)}) 체지방률 ${last.fatPct.toFixed(1)}% · 골격근 ${last.smmKg.toFixed(1)}kg`);
    }
    lines.push(kg > 0
      ? `목표까지 지방 약 ${kg.toFixed(1)}kg. 일주일에 0.25~0.5kg씩 빼면 ${Math.ceil(kg / 0.5)}~${Math.ceil(kg / 0.25)}주 걸려요(12주면 약 3~6kg).`
      : `이미 목표 범위예요. 지금 체지방률을 지키며 근육을 늘려요.`);
    for (const t of lines) bodyCard.appendChild(el('p', 'plan-body-line', t));
  } else {
    const p = el('p', 'rep-card-caption', '인바디를 기록하면 목표까지 남은 양이 여기에 나와요. ');
    const a = el('a', 'goals-link', '목표 탭에서 인바디 기록하기');
    a.href = '#/goals';
    p.appendChild(a);
    bodyCard.appendChild(p);
  }
  body.appendChild(bodyCard);

  // =================================================================
  // 3) 핵심 운동 목표 (리버스 플라이 · 벤치 덤벨 프레스 · 푸시업)
  // =================================================================
  const focusCard = section('핵심 운동 12주 목표');
  focusCard.appendChild(el('p', 'rep-card-caption',
    `2주마다 목표 탭에서 '적용'을 누르면 이 운동들의 목표 횟수가 올라가요. 덤벨은 ${DB_STEPS.join('·')}kg 순서예요.`));
  const focusList = el('ul', 'plan-target-list');
  for (const g of FOCUS_GROUPS) {
    const baseId = g.ids[0];
    const e = exById[baseId];
    const r = ranges.get(baseId) || e?.defaults?.reps;
    if (!e || !Array.isArray(r)) continue;
    const t = twelveWeekTarget(e, r, lastSetOfAny(records, g.ids));
    focusList.appendChild(targetRow({ name: g.label, sub: g.why, t, href: `#/exercise?id=${baseId}` }));
  }
  focusCard.appendChild(focusList);
  focusCard.appendChild(el('p', 'rep-card-caption',
    '평일에는 인클라인 벤치 대신 평벤치 동작으로 바뀌지만 목표는 같아요. 오른쪽 어깨 앞이 불편하면 무게는 올리지 말고 횟수만 늘려요.'));
  body.appendChild(focusCard);

  // =================================================================
  // 4) 2주 단위 6단계
  // =================================================================
  const cycleCard = section('2주마다 바뀌는 6단계');
  const ol = el('ol', 'goals-cycles');
  for (const c of CYCLES) {
    let cls = 'goals-cycle';
    if (pos && !pos.done && c.n === pos.cycle) cls += ' is-now';
    else if (pos && (pos.done || c.n < pos.cycle)) cls += ' is-past';
    const li = el('li', cls);
    const title = `${c.n}단계 · ${c.weeks} · ${c.title}${cls.includes('is-now') ? ' (지금)' : ''}`;
    li.appendChild(el('p', 'goals-cycle-title', title));
    const ul = el('ul', 'goals-cycle-list');
    for (const t of c.train) ul.appendChild(el('li', '', t));
    ul.appendChild(el('li', 'goals-food', `식단: ${c.food}`));
    li.appendChild(ul);
    ol.appendChild(li);
  }
  cycleCard.appendChild(ol);
  body.appendChild(cycleCard);

  // =================================================================
  // 5) 7일 루틴 구성 (12주 동안 이 7일을 계속 돌아요)
  // =================================================================
  const weekCard = section('7일 루틴 (12주 동안 반복)');
  weekCard.appendChild(el('p', 'rep-card-caption',
    '요일이 아니라 순서대로 돌아요. 하루 쉬어도 다음 날 이어서 하면 돼요.'));
  const nextDay = nextRoutineDay(routines, records);
  const dayList = el('ul', 'plan-days');
  for (const r of routines) {
    const li = el('li', 'plan-day');
    li.dataset.day = String(r.day);
    const head = el('div', 'plan-day-head');
    head.appendChild(el('span', 'plan-day-chip', `${r.day}일차`));
    head.appendChild(el('span', 'plan-day-name', `${r.name} · ${r.focus}`));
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
      minutes = r.targetMinutes ?? null;
    }
    if (minutes) head.appendChild(el('span', 'plan-day-min', `약 ${minutes}분`));
    li.appendChild(head);
    if (r.day === nextDay) li.appendChild(el('span', 'plan-day-next', '다음 차례'));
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
  // 6) 운동별 12주 목표 (무게를 쓰는 운동, 날짜별로 접기)
  // =================================================================
  const allCard = section('운동별 12주 목표');
  allCard.appendChild(el('p', 'rep-card-caption',
    '무게를 쓰는 운동만 모았어요. 목표 횟수를 모든 세트에서 채우면 다음 무게로 올려요. 밴드·맨몸 운동은 횟수 범위의 위쪽을 모든 세트에서 채우는 게 목표예요.'));
  for (const r of routines) {
    const rows = [];
    const seen = new Set();
    for (const b of r.blocks || []) {
      if (b.type !== 'main') continue;
      for (const it of b.items || []) {
        const e = exById[it.exerciseId];
        if (!e || seen.has(e.id) || e.mode !== 'reps' || !Array.isArray(it.reps)) continue;
        const type = e.load?.type;
        const weighted = type === 'dumbbell-pair' || type === 'dumbbell-single' || type === 'plate';
        if (!weighted && !FOCUS_IDS.includes(e.id)) continue;
        seen.add(e.id);
        const ids = [e.id, swaps[e.id]].filter(Boolean);
        const t = twelveWeekTarget(e, ranges.get(e.id) || it.reps, lastSetOfAny(records, ids));
        rows.push(targetRow({ name: e.shortName || e.name, t, href: `#/exercise?id=${e.id}` }));
      }
    }
    if (!rows.length) continue;
    const det = el('details', 'plan-details');
    det.dataset.day = String(r.day);
    const sum = el('summary', 'plan-details-sum', `${r.day}일차 ${r.name} (${rows.length}개)`);
    det.appendChild(sum);
    const ul = el('ul', 'plan-target-list');
    rows.forEach((row) => ul.appendChild(row));
    det.appendChild(ul);
    allCard.appendChild(det);
  }
  body.appendChild(allCard);

  body.appendChild(el('p', 'rep-card-caption goals-foot',
    '목표는 일반적인 근력 운동 진행 규칙으로 계산한 거예요. 아프거나 자세가 무너지면 목표보다 몸 상태를 먼저 봐요.'));
}
