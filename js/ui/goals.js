// 목표 페이지 (#/goals) — 홈트-18 Gemini (UI v3 "Iron & Chalk 프리미엄")
import { createSvgIcon, openConfirmSheet, closeSheet } from './components.js';
import {
  ABS_FAT_PCT, SHOULDER_IDS, SHOULDER_ALIASES, SHOULDER_GOAL, PUSH_IDS, CYCLES, DB_STEPS,
  programPosition, thisMonday, fatToLose, analyzeChange, nextMeasureDate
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

const sign = (v, digits = 1) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v).toFixed(digits)}`;

// 공통 바텀 시트 열기 (components.js와 동일한 .sheet-backdrop/.sheet-panel 사용)
function openCustomSheet({ title, buildBody }) {
  closeSheet();
  const root = document.getElementById('app-container') || document.body;

  const backdrop = document.createElement('div');
  backdrop.id = 'ht-sheet-backdrop';
  backdrop.className = 'sheet-backdrop';

  const panel = document.createElement('div');
  panel.id = 'ht-sheet-panel';
  panel.className = 'sheet-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', title);

  const header = document.createElement('div');
  header.className = 'sheet-header';

  const titleEl = document.createElement('h2');
  titleEl.className = 'sheet-title';
  titleEl.textContent = title;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-icon';
  closeBtn.setAttribute('aria-label', '닫기');
  closeBtn.appendChild(createSvgIcon('close'));
  closeBtn.addEventListener('click', closeSheet);

  header.append(titleEl, closeBtn);
  panel.appendChild(header);

  buildBody(panel);

  backdrop.addEventListener('click', closeSheet);
  root.append(backdrop, panel);
  requestAnimationFrame(() => panel.classList.add('open'));
}

// 인바디 입력 바텀 시트 (기존 입력칸·유효성 검사 그대로)
function openInbodySheet({ last, core, onSaved }) {
  openCustomSheet({
    title: '인바디 기록하기',
    buildBody(panel) {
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
        if (type === 'number') {
          input.step = key === 'abdRatio' ? '0.01' : key === 'visceralLv' ? '1' : '0.1';
          input.inputMode = key === 'visceralLv' ? 'numeric' : 'decimal';
          input.min = '0';
        }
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
        const abd = inputs.abdRatio.value.trim();
        const vis = inputs.visceralLv.value.trim();
        if (abd) entry.abdRatio = Number(abd);
        if (vis) entry.visceralLv = Number(vis);

        const ok = /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
          && entry.weightKg > 20 && entry.weightKg < 250
          && entry.smmKg > 5 && entry.smmKg < entry.weightKg
          && entry.fatPct > 2 && entry.fatPct < 60
          && (entry.abdRatio === undefined || (entry.abdRatio > 0.5 && entry.abdRatio < 1.5))
          && (entry.visceralLv === undefined || (Number.isInteger(entry.visceralLv) && entry.visceralLv >= 1 && entry.visceralLv <= 30));
        if (!ok) {
          msg.textContent = '숫자를 다시 확인해 주세요(체중·골격근량 kg, 체지방률 %, 복부지방률 예: 0.90, 내장지방레벨 예: 4).';
          return;
        }
        core.saveBodyEntry(entry);
        closeSheet();
        onSaved();
      });

      panel.append(grid, msg, save);
    }
  });
}

// 단계 목표 변경 미리 보기 계산
function buildTargetChanges(cur, core, data) {
  const changes = [];
  for (const id of cur.apply || []) {
    const e = data.exercisesById?.[id];
    if (!e || e.mode !== 'reps') continue;
    let routineMax = e.defaults?.reps?.[1] || 10;
    for (const r of data.routines || []) {
      for (const b of r.blocks || []) {
        for (const it of b.items || []) {
          if (it.exerciseId === id && Array.isArray(it.reps)) {
            routineMax = Math.max(routineMax, it.reps[1]);
          }
        }
      }
    }
    const before = core.getTarget(id)?.reps ?? routineMax;
    const after = Math.min(100, before + cur.reps);
    changes.push({
      id,
      name: e.shortName || e.name,
      before,
      after
    });
  }
  return changes;
}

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
  const pos = programPosition(settings.axisStart); // v3.1: 루틴(축분할)과 같은 시작 주
  const ex = (id) => data.exercisesById[id];
  const nm = nextMeasureDate(entries);

  // ===================================================================
  // 시작 전(시작일 없음): '이번 주부터 12주 시작' + 첫 측정 안내를 맨 위에
  // ===================================================================
  if (!pos) {
    const startCard = el('section', 'lib-section goals-card goals-start-card');
    startCard.appendChild(el('h2', 'goals-hero-title', '12주 계획 시작하기'));
    startCard.appendChild(el('p', 'rep-card-caption',
      '시작하면 이번 주가 축분할 1주차가 되고, 4주마다 강도(RPE 7→8→9)를 올려요. 첫 운동을 시작해도 자동으로 시작돼요. 첫 인바디 측정은 아침 같은 시간, 화장실 다녀온 뒤 재면 가장 정확해요.'));

    const startBtn = el('button', 'btn-primary goals-save', '이번 주부터 12주 시작');
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => {
      core.saveSettings({ axisStart: thisMonday() });
      rerender();
    });

    const firstInbodyBtn = el('button', 'btn-secondary', '인바디 기록하기');
    firstInbodyBtn.type = 'button';
    firstInbodyBtn.addEventListener('click', () => openInbodySheet({ last, core, onSaved: rerender }));

    startCard.append(startBtn, firstInbodyBtn);
    body.appendChild(startCard);
  }

  // ===================================================================
  // 1) 현재 주차·단계 카드 ('3주차 · 2단계/6단계 횟수 늘리기' + '12주 계획 보기')
  // ===================================================================
  if (pos) {
    const cur = CYCLES[pos.cycle - 1];
    const stageCard = el('section', 'lib-section goals-card goals-stage-card');

    stageCard.appendChild(el('span', 'goals-stage-kicker', '현재 진행 단계'));
    stageCard.appendChild(el('h2', 'goals-stage-headline', pos.done
      ? `12주 완료 (${pos.week}주차)`
      : `${pos.week}주차 · ${cur.n}단계/${CYCLES.length}단계 ${cur.title}`));

    if (pos.done) {
      stageCard.appendChild(el('p', 'rep-card-caption', '12주를 마쳤어요. 인바디와 사진으로 처음과 비교해 보세요.'));
    } else {
      const curList = el('ul', 'goals-cycle-list');
      for (const t of cur.train) curList.appendChild(el('li', '', t));
      curList.appendChild(el('li', 'goals-food', `식단: ${cur.food}`));
      stageCard.appendChild(curList);
    }

    // 12주 계획 보기 토글
    const planToggle = el('button', 'goals-plan-toggle');
    planToggle.type = 'button';
    planToggle.setAttribute('aria-expanded', 'false');
    planToggle.appendChild(el('span', '', '12주 계획 보기'));
    let toggleIcon = createSvgIcon('chevron-down');
    planToggle.appendChild(toggleIcon);

    const planCollapse = el('div', 'goals-plan-collapse');
    planCollapse.hidden = true;

    const ol = el('ol', 'goals-cycles');
    for (const c of CYCLES) {
      const li = el('li', !pos.done && c.n === pos.cycle ? 'goals-cycle is-now' : 'goals-cycle');
      li.appendChild(el('p', 'goals-cycle-title', `${c.n}단계 · ${c.weeks} · ${c.title}`));
      const ul = el('ul', 'goals-cycle-list');
      for (const t of c.train) ul.appendChild(el('li', '', t));
      ul.appendChild(el('li', 'goals-food', `식단: ${c.food}`));
      li.appendChild(ul);
      ol.appendChild(li);
    }
    planCollapse.appendChild(ol);

    const again = el('button', 'btn-text goals-restart', '시작 주 다시 정하기(이번 주부터)');
    again.type = 'button';
    again.addEventListener('click', () => openConfirmSheet({
      title: '이번 주부터 다시 1주차로 할까요?',
      body: '홈 화면 루틴도 1주차(스트렝스)로 돌아가요. 인바디 기록과 내 목표는 그대로 남아요.',
      confirmLabel: '다시 시작',
      cancelLabel: '취소',
      onConfirm: () => { core.saveSettings({ axisStart: thisMonday() }); rerender(); }
    }));
    planCollapse.appendChild(again);

    planToggle.addEventListener('click', () => {
      const open = planCollapse.hidden;
      planCollapse.hidden = !open;
      planToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      const nextIcon = createSvgIcon(open ? 'chevron-up' : 'chevron-down');
      planToggle.replaceChild(nextIcon, toggleIcon);
      toggleIcon = nextIcon;
    });

    stageCard.append(planToggle, planCollapse);
    body.appendChild(stageCard);
  }

  // ===================================================================
  // 2) 최근 인바디 카드 (체지방률·골격근량·체중 + 직전 대비 변화 + 다음 측정일)
  // ===================================================================
  const inbodyCard = el('section', 'lib-section goals-card');
  const inbodyHead = el('div', 'goals-card-head');
  inbodyHead.appendChild(el('h2', 'lib-section-title', '최근 인바디'));
  if (nm) {
    inbodyHead.appendChild(el('span', 'goals-next-measure', `다음 측정 ${md(nm)}`));
  }
  inbodyCard.appendChild(inbodyHead);

  if (last) {
    const metrics = el('div', 'goals-inbody-grid');
    const addMetric = (label, valueStr, deltaVal, deltaUnit, invertGood = false) => {
      const cell = el('div', 'goals-inbody-cell');
      cell.appendChild(el('span', 'goals-inbody-label', label));
      cell.appendChild(el('span', 'goals-inbody-val', valueStr));
      if (prev && Number.isFinite(deltaVal)) {
        const cls = deltaVal === 0
          ? 'goals-inbody-delta'
          : ((invertGood ? deltaVal < 0 : deltaVal > 0) ? 'goals-inbody-delta is-good' : 'goals-inbody-delta is-warn');
        cell.appendChild(el('span', cls, `${sign(deltaVal)}${deltaUnit}`));
      }
      metrics.appendChild(cell);
    };

    addMetric('체지방률', `${last.fatPct.toFixed(1)}%`, prev ? last.fatPct - prev.fatPct : null, '%p', true);
    addMetric('골격근량', `${last.smmKg.toFixed(1)}kg`, prev ? last.smmKg - prev.smmKg : null, 'kg', false);
    addMetric('체중', `${last.weightKg.toFixed(1)}kg`, prev ? last.weightKg - prev.weightKg : null, 'kg', false);
    inbodyCard.appendChild(metrics);

    if (prev) {
      inbodyCard.appendChild(el('p', 'rep-card-caption', `${md(prev.date)} → ${md(last.date)} 변화`));
      const ul = el('ul', 'goals-advice');
      for (const a of analyzeChange(prev, last)) {
        ul.appendChild(el('li', `goals-advice-${a.level}`, a.text));
      }
      inbodyCard.appendChild(ul);
    } else {
      inbodyCard.appendChild(el('p', 'rep-card-caption', `${md(last.date)} 첫 기록이에요. 기록이 2개 이상이면 직전 대비 변화와 조언이 나와요.`));
    }

    // 체지방 목표 남은 양 한 줄
    const kg = fatToLose(last);
    const weeksFast = Math.ceil(kg / 0.5);
    const weeksSlow = Math.ceil(kg / 0.25);
    inbodyCard.appendChild(el('p', 'rep-card-caption', kg > 0
      ? `목표 체지방률(${ABS_FAT_PCT}% 이하)까지 지방 약 ${kg.toFixed(1)}kg 남았어요(주 0.25~0.5kg 기준 ${weeksFast}~${weeksSlow}주).`
      : `목표 체지방률(${ABS_FAT_PCT}% 이하) 범위예요. 지금 체지방률을 유지하며 근육을 늘려요.`));
  } else {
    inbodyCard.appendChild(el('p', 'rep-card-caption',
      '아직 인바디 기록이 없어요. 2주마다 아침 같은 시간에 재서 기록하면 변화와 조언을 보여 드려요.'));
  }

  const openInbodyBtn = el('button', 'btn-secondary goals-inbody-btn', '인바디 기록하기');
  openInbodyBtn.type = 'button';
  openInbodyBtn.addEventListener('click', () => openInbodySheet({ last, core, onSaved: rerender }));
  inbodyCard.appendChild(openInbodyBtn);

  // 저장된 인바디 목록 (삭제 확인 시트 유지)
  if (entries.length) {
    const list = el('ul', 'goals-list');
    [...entries].reverse().forEach((b) => {
      const li = el('li', 'goals-list-row');
      li.appendChild(el('span', 'goals-list-text',
        `${md(b.date)} · ${b.weightKg}kg · 근육 ${b.smmKg}kg · 지방 ${b.fatPct}%${Number.isFinite(b.abdRatio) ? ` · 복부 ${b.abdRatio.toFixed(2)}` : ''}${Number.isFinite(b.visceralLv) ? ` · 내장 ${b.visceralLv}` : ''}`));
      const del = el('button', 'btn-text goals-del', '삭제');
      del.type = 'button';
      del.setAttribute('aria-label', `${md(b.date)} 기록 삭제`);
      del.addEventListener('click', () => openConfirmSheet({
        title: `${md(b.date)} 기록을 지울까요?`,
        confirmLabel: '삭제',
        cancelLabel: '취소',
        danger: true,
        onConfirm: () => { core.deleteBodyEntry(b.date); rerender(); }
      }));
      li.appendChild(del);
      list.appendChild(li);
    });
    inbodyCard.appendChild(list);
  }

  body.appendChild(inbodyCard);

  // ===================================================================
  // 3) 목표 적용 카드 (바뀌는 목표 미리 보기 → '적용' 눌러야 저장)
  // ===================================================================
  const applyCard = el('section', 'lib-section goals-card');
  applyCard.appendChild(el('h2', 'lib-section-title', '목표 적용'));

  const records = core.getRecords();
  // 평일에는 앉아서 숙여 하는 리버스 플라이로 바뀌므로 둘 중 더 최근 기록을 쓴다.
  const shoulderIds = [SHOULDER_IDS[0], ...(SHOULDER_ALIASES[SHOULDER_IDS[0]] || [])];
  let lr = null;
  for (const r of records || []) {
    for (const x of r.sets || []) {
      if (shoulderIds.includes(x.exerciseId) && (!lr || Date.parse(x.completedAt) >= Date.parse(lr.completedAt))) lr = x;
    }
  }
  applyCard.appendChild(el('p', 'goals-goal-now', lr
    ? `리버스 플라이 최근 ${lr.weightKg ?? '-'}kg × ${lr.reps ?? '-'}회`
    : '리버스 플라이 기록이 아직 없어요(D2에 해요).'));
  applyCard.appendChild(el('p', 'rep-card-caption',
    `덤벨 ${DB_STEPS.join('·')}kg 순서로 올려요. 리버스 플라이를 ${SHOULDER_GOAL.kg}kg으로 ${SHOULDER_GOAL.reps}회 바른 자세로 하는 게 12주 목표예요.`));

  if (pos && !pos.done) {
    const cur = CYCLES[pos.cycle - 1];
    const appliedKey = `${settings.axisStart}#${cur.n}`;
    const applied = Array.isArray(settings.programApplied) && settings.programApplied.includes(appliedKey);

    if (cur.apply && cur.apply.length) {
      if (applied) {
        applyCard.appendChild(el('p', 'goals-applied-badge',
          `${cur.n}단계 목표(+${cur.reps}회)는 이미 적용했어요. 동작 탭의 '내 목표'에서 바꿀 수 있어요.`));
      } else {
        const changes = buildTargetChanges(cur, core, data);

        // 바뀌는 목표 미리 보기 박스
        const previewBox = el('div', 'goals-preview-box');
        previewBox.appendChild(el('p', 'goals-preview-title', `바뀌는 목표 미리 보기 (${cur.n}단계 · +${cur.reps}회)`));
        const previewList = el('ul', 'goals-preview-list');
        changes.forEach((ch) => {
          const li = el('li', 'goals-preview-row');
          li.appendChild(el('span', 'goals-preview-name', ch.name));
          const val = el('span', 'goals-preview-val');
          val.append(
            el('span', 'goals-preview-before', `${ch.before}회`),
            el('span', 'goals-preview-arrow', ' → '),
            el('span', 'goals-preview-after', `${ch.after}회`)
          );
          li.appendChild(val);
          previewList.appendChild(li);
        });
        previewBox.appendChild(previewList);
        applyCard.appendChild(previewBox);

        const applyBtn = el('button', 'btn-primary goals-save', '적용');
        applyBtn.type = 'button';
        applyBtn.addEventListener('click', () => {
          openConfirmSheet({
            title: `${cur.n}단계 목표를 적용할까요?`,
            body: changes.map((c) => `${c.name} ${c.before}→${c.after}회`).join(', ') + '. 다음 운동부터 적용됩니다.',
            confirmLabel: '적용',
            cancelLabel: '취소',
            onConfirm: () => {
              for (const ch of changes) {
                core.saveTarget(ch.id, { reps: ch.after });
              }
              core.saveSettings({
                programApplied: [
                  ...(Array.isArray(settings.programApplied) ? settings.programApplied : []),
                  appliedKey
                ]
              });
              rerender();
            }
          });
        });
        applyCard.appendChild(applyBtn);
      }
    } else {
      applyCard.appendChild(el('p', 'rep-card-caption', '횟수와 무게는 홈 화면 루틴이 주차마다 정해요. 동작 탭의 \'내 목표\' 횟수는 그 주 횟수 범위 안에서만 적용돼요(30회 채우기 주에는 적용 안 함).'));
    }
  } else if (!pos) {
    applyCard.appendChild(el('p', 'rep-card-caption', '12주 계획을 시작하면 단계별 목표를 한 번에 적용할 수 있어요.'));
  }

  // 대상 운동 바로가기 링크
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
  applyCard.appendChild(links);
  body.appendChild(applyCard);

  body.appendChild(el('p', 'rep-card-caption goals-foot',
    '인바디 수치는 이 휴대폰에만 저장돼요. 기록 탭의 내보내기 백업에 함께 들어가요. 예상과 조언은 일반적인 운동·영양 기준이라 몸 상태에 따라 다를 수 있어요.'));
}
