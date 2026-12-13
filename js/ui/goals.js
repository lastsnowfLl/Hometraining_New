// v2.10 목표 페이지 (#/goals) — 사용자 요청 예외로 Claude 작성(2026-12-13).
// 2주마다 인바디 수치를 넣으면 변화를 분석하고, 12주 주기별로 운동량·무게 올리는 방법을 보여 준다.
import { openConfirmSheet } from './components.js';
import {
  ABS_FAT_PCT, SHOULDER_IDS, PUSH_IDS, CYCLES, DB_STEPS,
  programPosition, fatToLose, analyzeChange, nextMeasureDate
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
const md = (s) => { const [, m, d] = s.split('-'); return `${Number(m)}월 ${Number(d)}일`; };
const sign = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toFixed(digits)}`;

export function renderGoalsView(container, { core, data }) {
  container.innerHTML = '';
  const layout = el('div', 'history-layout goals-layout');
  const header = el('header', 'history-header');
  header.appendChild(el('h1', 'history-title', '목표'));
  const body = el('div', 'lib-body goals-body');
  layout.append(header, body);
  container.appendChild(layout);
  const rerender = () => renderGoalsView(container, { core, data });

  const entries = core.getBodyEntries();
  const last = entries.at(-1);
  const prev = entries.at(-2);
  const settings = core.getSettings();
  const pos = programPosition(settings.programStart);
  const ex = (id) => data.exercisesById[id];

  // 1) 목표 두 가지
  const goals = el('section', 'lib-section goals-card');
  goals.appendChild(el('h2', 'lib-section-title', '내 목표'));
  const absRow = el('div', 'goals-goal');
  absRow.appendChild(el('p', 'goals-goal-title', `복근이 보이는 몸 · 체지방률 ${ABS_FAT_PCT}% 이하`));
  if (last) {
    const kg = fatToLose(last);
    const weeksFast = Math.ceil(kg / 0.5), weeksSlow = Math.ceil(kg / 0.25);
    absRow.appendChild(el('p', 'goals-goal-now', `지금 ${last.fatPct.toFixed(1)}% · 근육을 지키며 지방 약 ${kg.toFixed(1)}kg 빼기`));
    absRow.appendChild(el('p', 'rep-card-caption', kg > 0
      ? `한 주에 0.25~0.5kg씩 빼면 약 ${weeksFast}~${weeksSlow}주 걸려요. 12주에 다 못 가도 괜찮아요. 근육을 지키는 속도가 더 중요해요.`
      : '이미 목표 범위예요. 지금 체지방률을 유지하며 근육을 늘려요.'));
  } else {
    absRow.appendChild(el('p', 'rep-card-caption', '아래에 인바디 수치를 넣으면 남은 양과 기간을 계산해요.'));
  }
  const shRow = el('div', 'goals-goal');
  shRow.appendChild(el('p', 'goals-goal-title', '넓은 어깨 · 어깨(삼각근)와 등 위쪽 키우기'));
  const records = core.getRecords();
  const lr = core.lastSetOf ? core.lastSetOf(records, SHOULDER_IDS[0]) : null;
  shRow.appendChild(el('p', 'goals-goal-now', lr
    ? `아놀드 프레스 최근 ${lr.weightKg ?? '-'}kg × ${lr.reps ?? '-'}회`
    : '아놀드 프레스 기록이 아직 없어요(4일차에 해요).'));
  shRow.appendChild(el('p', 'rep-card-caption', `덤벨 ${DB_STEPS.join('·')}kg 순서로 올려요. 아놀드 프레스를 7kg으로 12회 바른 자세로 하는 게 12주 목표예요. 어깨가 아프면 무게를 올리지 않아요.`));
  goals.append(absRow, shRow);
  body.appendChild(goals);

  // 2) 인바디 기록 넣기
  const form = el('section', 'lib-section goals-card');
  form.appendChild(el('h2', 'lib-section-title', '인바디 기록 (2주마다)'));
  const nm = nextMeasureDate(entries);
  form.appendChild(el('p', 'rep-card-caption', nm
    ? `다음 측정 권장일: ${md(nm)}. 아침 같은 시간, 화장실 다녀온 뒤 재면 가장 정확해요.`
    : '첫 기록을 넣어 주세요. 이후 2주마다 같은 시간에 재요.'));
  const fields = [
    ['date', '측정일', 'date', today()],
    ['weightKg', '체중(kg)', 'number', last?.weightKg ?? ''],
    ['smmKg', '골격근량(kg)', 'number', last?.smmKg ?? ''],
    ['fatPct', '체지방률(%)', 'number', last?.fatPct ?? ''],
    ['abdRatio', '복부지방률(선택)', 'number', last?.abdRatio ?? ''],
    ['visceralLv', '내장지방레벨(선택)', 'number', last?.visceralLv ?? '']
  ];
  const inputs = {};
  const grid = el('div', 'goals-form');
  for (const [key, label, type, val] of fields) {
    const wrap = el('label', 'goals-field');
    wrap.appendChild(el('span', 'goals-field-label', label));
    const input = document.createElement('input');
    input.type = type;
    input.className = 'goals-input';
    if (type === 'number') { input.step = key === 'abdRatio' ? '0.01' : key === 'visceralLv' ? '1' : '0.1'; input.inputMode = key === 'visceralLv' ? 'numeric' : 'decimal'; input.min = '0'; }
    input.value = String(val);
    inputs[key] = input;
    wrap.appendChild(input);
    grid.appendChild(wrap);
  }
  const msg = el('p', 'rep-card-caption goals-msg');
  const save = el('button', 'btn-primary goals-save', '기록 저장');
  save.type = 'button';
  save.addEventListener('click', () => {
    const entry = {
      date: inputs.date.value,
      weightKg: Number(inputs.weightKg.value),
      smmKg: Number(inputs.smmKg.value),
      fatPct: Number(inputs.fatPct.value)
    };
    const abd = inputs.abdRatio.value.trim(), vis = inputs.visceralLv.value.trim();
    if (abd) entry.abdRatio = Number(abd);
    if (vis) entry.visceralLv = Number(vis);
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
      && entry.weightKg > 20 && entry.weightKg < 250
      && entry.smmKg > 5 && entry.smmKg < entry.weightKg
      && entry.fatPct > 2 && entry.fatPct < 60
      && (entry.abdRatio === undefined || (entry.abdRatio > 0.5 && entry.abdRatio < 1.5))
      && (entry.visceralLv === undefined || (Number.isInteger(entry.visceralLv) && entry.visceralLv >= 1 && entry.visceralLv <= 30));
    if (!ok) { msg.textContent = '숫자를 다시 확인해 주세요(체중·골격근량 kg, 체지방률 %, 복부지방률 예: 0.90, 내장지방레벨 예: 4).'; return; }
    core.saveBodyEntry(entry);
    rerender();
  });
  form.append(grid, save, msg);
  body.appendChild(form);

  // 3) 2주 변화 분석
  if (entries.length) {
    const an = el('section', 'lib-section goals-card');
    an.appendChild(el('h2', 'lib-section-title', '변화 분석'));
    if (prev) {
      const t = el('p', 'goals-delta',
        `${md(prev.date)} → ${md(last.date)}: 체중 ${sign(last.weightKg - prev.weightKg)}kg · 골격근 ${sign(last.smmKg - prev.smmKg)}kg · 체지방률 ${sign(last.fatPct - prev.fatPct)}%p`);
      an.appendChild(t);
      const ul = el('ul', 'goals-advice');
      for (const a of analyzeChange(prev, last)) ul.appendChild(el('li', `goals-advice-${a.level}`, a.text));
      an.appendChild(ul);
    } else {
      an.appendChild(el('p', 'rep-card-caption', '기록이 2개 이상이면 변화와 조언이 나와요.'));
    }
    const list = el('ul', 'goals-list');
    [...entries].reverse().forEach((b) => {
      const li = el('li', 'goals-list-row');
      li.appendChild(el('span', 'goals-list-text', `${md(b.date)} · ${b.weightKg}kg · 근육 ${b.smmKg}kg · 지방 ${b.fatPct}%${Number.isFinite(b.abdRatio) ? ` · 복부 ${b.abdRatio.toFixed(2)}` : ''}${Number.isFinite(b.visceralLv) ? ` · 내장 ${b.visceralLv}` : ''}`));
      const del = el('button', 'btn-text goals-del', '삭제');
      del.type = 'button';
      del.setAttribute('aria-label', `${md(b.date)} 기록 삭제`);
      del.addEventListener('click', () => openConfirmSheet({
        title: `${md(b.date)} 기록을 지울까요?`,
        confirmLabel: '삭제', cancelLabel: '취소', danger: true,
        onConfirm: () => { core.deleteBodyEntry(b.date); rerender(); }
      }));
      li.appendChild(del);
      list.appendChild(li);
    });
    an.appendChild(list);
    body.appendChild(an);
  }

  // 4) 12주 계획
  const plan = el('section', 'lib-section goals-card');
  plan.appendChild(el('h2', 'lib-section-title', '12주 계획 (2주마다 한 단계)'));
  if (!pos) {
    plan.appendChild(el('p', 'rep-card-caption', '시작하면 오늘이 1주차가 되고, 2주마다 할 일이 바뀌어요.'));
    const start = el('button', 'btn-primary goals-save', '오늘부터 12주 시작');
    start.type = 'button';
    start.addEventListener('click', () => { core.saveSettings({ programStart: today() }); rerender(); });
    plan.appendChild(start);
  } else {
    const cur = CYCLES[pos.cycle - 1];
    plan.appendChild(el('p', 'goals-now', pos.done
      ? `12주를 마쳤어요(${pos.week}주차). 인바디와 사진으로 처음과 비교해 보세요.`
      : `지금 ${pos.week}주차 · ${cur.n}단계 '${cur.title}'`));
    const appliedKey = `${settings.programStart}#${cur.n}`;
    const applied = Array.isArray(settings.programApplied) && settings.programApplied.includes(appliedKey);
    if (!pos.done && cur.apply.length && applied) {
      plan.appendChild(el('p', 'rep-card-caption', `이번 단계 목표(+${cur.reps}회)는 이미 적용했어요. 동작 탭의 '내 목표'에서 바꿀 수 있어요.`));
    }
    if (!pos.done && cur.apply.length && !applied) {
      const ap = el('button', 'btn-primary goals-save', `이번 단계 목표 적용 (+${cur.reps}회)`);
      ap.type = 'button';
      const note = el('p', 'rep-card-caption');
      ap.addEventListener('click', () => {
        const names = [];
        for (const id of cur.apply) {
          const e = ex(id);
          if (!e || e.mode !== 'reps') continue;
          // 루틴마다 정한 횟수가 기본값보다 높을 수 있으니 가장 높은 상한을 기준으로 한다.
          let routineMax = e.defaults.reps[1];
          for (const r of data.routines || [])
            for (const b of r.blocks || [])
              for (const it of b.items || [])
                if (it.exerciseId === id && Array.isArray(it.reps)) routineMax = Math.max(routineMax, it.reps[1]);
          const base = core.getTarget(id)?.reps ?? routineMax;
          core.saveTarget(id, { reps: Math.min(100, base + cur.reps) });
          names.push(e.shortName || e.name);
        }
        core.saveSettings({ programApplied: [...(Array.isArray(settings.programApplied) ? settings.programApplied : []), appliedKey] });
        note.textContent = `${names.join(', ')}의 내 목표를 ${cur.reps}회씩 올렸어요. 다음 운동부터 적용돼요.`;
        ap.disabled = true;
      });
      plan.append(ap, note);
    }
    const again = el('button', 'btn-text goals-restart', '시작일 다시 정하기(오늘부터)');
    again.type = 'button';
    again.addEventListener('click', () => openConfirmSheet({
      title: '오늘부터 다시 1주차로 할까요?',
      body: '인바디 기록과 내 목표는 그대로 남아요.',
      confirmLabel: '다시 시작', cancelLabel: '취소',
      onConfirm: () => { core.saveSettings({ programStart: today() }); rerender(); }
    }));
    plan.appendChild(again);
  }
  const ol = el('ol', 'goals-cycles');
  for (const c of CYCLES) {
    const li = el('li', pos && !pos.done && c.n === pos.cycle ? 'goals-cycle is-now' : 'goals-cycle');
    li.appendChild(el('p', 'goals-cycle-title', `${c.n}단계 · ${c.weeks} · ${c.title}`));
    const ul = el('ul', 'goals-cycle-list');
    for (const t of c.train) ul.appendChild(el('li', '', t));
    ul.appendChild(el('li', 'goals-food', `식단: ${c.food}`));
    li.appendChild(ul);
    ol.appendChild(li);
  }
  plan.appendChild(ol);
  const links = el('p', 'rep-card-caption');
  links.textContent = '대상 운동: ';
  [...SHOULDER_IDS, ...PUSH_IDS].forEach((id, k) => {
    const a = document.createElement('a');
    a.href = `#/exercise?id=${id}`;
    a.className = 'goals-link';
    a.textContent = ex(id)?.shortName || id;
    links.appendChild(a);
    if (k < SHOULDER_IDS.length + PUSH_IDS.length - 1) links.appendChild(document.createTextNode(', '));
  });
  plan.appendChild(links);
  body.appendChild(plan);

  body.appendChild(el('p', 'rep-card-caption goals-foot',
    '인바디 수치는 이 휴대폰에만 저장돼요. 기록 탭의 내보내기 백업에 함께 들어가요. 예상과 조언은 일반적인 운동·영양 기준이라 몸 상태에 따라 다를 수 있어요.'));
}
