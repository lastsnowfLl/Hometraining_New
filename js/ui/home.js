// 홈 화면 (홈트-13에서 views.js에서 옮김, 이후 담당: 홈트-15 Gemini)
import { createThumb, openConfirmSheet, formatRepsRange } from './components.js';
import { WEEKDAY_LABELS, DAY_FULL_NAMES, toKstDateString, formatDurationKo } from './common.js';

// 이번 주 월~일 날짜 배열 (한국 시간 기준)
function getCurrentWeekDates(now = new Date()) {
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const dayIdx = (kstNow.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const mondayMs = Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() - dayIdx);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mondayMs + i * 86400000);
    return d.toISOString().slice(0, 10);
  });
}

// 마지막 수행일 표기
function formatLastPerformed(dateObj) {
  if (!dateObj) return '아직 안 함';
  const diffDays = Math.floor((Date.now() - dateObj.getTime()) / 86400000);
  if (diffDays <= 0) return '오늘';
  if (diffDays < 7) return DAY_FULL_NAMES[dateObj.getDay()];
  return `${diffDays}일 전`;
}

const KIND_LABELS = {
  strength: '근력',
  cardio: '유산소',
  recovery: '회복'
};

const BLOCK_LABELS = {
  warmup: '준비',
  main: '본 운동',
  finisher: '마무리 인터벌',
  cooldown: '마무리'
};

// 루틴 내 여러 블록에 등장하는 시간형 종목의 합계(분) 계산
function computeMultiBlockTimeTotals(steps, exercisesById) {
  const byEx = new Map();
  steps.forEach((st) => {
    if (st.mode !== 'time') return;
    const blkKey = st.blockIndex !== undefined ? st.blockIndex : (st.blockType || 0);
    if (!byEx.has(st.exerciseId)) {
      byEx.set(st.exerciseId, { blocks: new Set(), totalSec: 0 });
    }
    const entry = byEx.get(st.exerciseId);
    entry.blocks.add(blkKey);
    entry.totalSec += (st.durationSec || 0) * (st.perSide ? 2 : 1);
  });
  const result = [];
  byEx.forEach((entry, exId) => {
    if (entry.blocks.size >= 2) {
      const ex = exercisesById[exId];
      const totalMin = Math.round(entry.totalSec / 60);
      if (ex && totalMin > 0) {
        result.push({ exerciseId: exId, name: ex.name, totalMin });
      }
    }
  });
  return result;
}

// 펼침 목록용 그룹핑: `${blockIndex}:${exerciseId}`
function groupStepsForPreview(steps) {
  const groups = [];
  const map = new Map();
  steps.forEach((st) => {
    const blkKey = st.blockIndex !== undefined ? st.blockIndex : (st.blockType || 0);
    const key = `${blkKey}:${st.exerciseId}`;
    if (!map.has(key)) {
      const grp = {
        key,
        blockIndex: blkKey,
        blockType: st.blockType || 'main',
        exerciseId: st.exerciseId,
        mode: st.mode,
        steps: []
      };
      map.set(key, grp);
      groups.push(grp);
    }
    map.get(key).steps.push(st);
  });
  return groups;
}

// 펼침 목록 한 줄의 목표 문구 포맷
function formatPreviewGroupTarget(grp) {
  const list = grp.steps;
  const first = list[0];
  if (grp.mode === 'time') {
    if (list.length === 1) {
      const dur = formatDurationKo(first.durationSec);
      return first.perSide ? `좌우 각 ${dur}` : dur;
    }
    const totalSec = list.reduce((acc, s) => acc + (s.durationSec || 0) * (s.perSide ? 2 : 1), 0);
    const totalText = formatDurationKo(totalSec);
    const pattern = [];
    const seenSig = new Set();
    for (const s of list) {
      const sig = `${s.label || ''}|${s.durationSec || 0}`;
      if (seenSig.has(sig)) break;
      seenSig.add(sig);
      pattern.push({ label: s.label || '', durationSec: s.durationSec || 0 });
    }
    if (pattern.length >= 2 && list.length % pattern.length === 0) {
      const rounds = list.length / pattern.length;
      const matchesAll = list.every((s, idx) => {
        const p = pattern[idx % pattern.length];
        return (s.label || '') === p.label && (s.durationSec || 0) === p.durationSec;
      });
      if (matchesAll) {
        const patStr = pattern
          .map((p) => (p.label ? `${p.label} ${formatDurationKo(p.durationSec)}` : formatDurationKo(p.durationSec)))
          .join(' + ');
        return `${rounds}회 · ${patStr} (${totalText})`;
      }
    }
    const dur = formatDurationKo(first.durationSec);
    const base = first.perSide ? `좌우 각 ${dur}` : dur;
    return `${list.length}세트 ${base} (${totalText})`;
  }
  const repsSteps = list.filter((s) => s.mode === 'reps');
  const count = repsSteps.length || list.length;
  return `${count}세트 ${formatRepsRange(first.reps)}회`;
}

// 다음 차례 루틴 결정 (v2.0: 7일 순환)
function pickNextRoutine(routines, records) {
  if (!routines || routines.length === 0) return null;
  const day1 = routines.find((r) => r.day === 1) || routines[0];
  if (!records || records.length === 0) return day1;
  // 홈트-12(B1): 기록은 뒤에 붙으므로 끝난 시각이 가장 늦은 기록(같으면 나중에 추가한 것)을 쓴다.
  let latest = null;
  for (const r of records) {
    if (!latest || (Date.parse(r.endedAt) || 0) >= (Date.parse(latest.endedAt) || 0)) latest = r;
  }
  const lastRoutine = routines.find((r) => r.id === latest.routineId);
  if (!lastRoutine) return day1;
  const maxDay = routines.reduce((m, r) => Math.max(m, r.day || 0), 7);
  const nextDay = (lastRoutine.day % maxDay) + 1;
  return routines.find((r) => r.day === nextDay) || day1;
}

// ---------------------------------------------------------------------
// 1. 홈 화면 (#/home)
// ---------------------------------------------------------------------
export function renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume, onCancelWorkout }) {
  container.innerHTML = '';

  const records = core.getRecords();
  const now = new Date();
  const wp = core.weeklyProgress(records);
  const weekGoal = wp.target || 7;

  const nextRoutine = pickNextRoutine(data.routines, records);
  const nextDayNum = nextRoutine ? nextRoutine.day : 1;

  const appRoot = document.getElementById('app-container');
  if (appRoot) appRoot.dataset.day = String(nextDayNum);

  const layout = document.createElement('div');
  layout.className = 'home-layout';

  const scrollArea = document.createElement('div');
  scrollArea.className = 'home-scroll';

  // 진행 중 운동 이어하기 한 줄
  if (activeSession) {
    const cur = activeSession.current();
    const activeRid = activeSession.routineId || (typeof core.getActive === 'function' ? core.getActive()?.routineId : null);
    const activeRoutine = data.routines.find((r) => r.id === activeRid);
    const activeDay = activeRoutine ? activeRoutine.day : 1;
    const remainSets = Math.max(0, (cur.progress?.total || 0) - (cur.progress?.done || 0));

    const banner = document.createElement('button');
    banner.type = 'button';
    banner.className = 'resume-banner';
    banner.dataset.day = String(activeDay);
    banner.innerHTML = `
      <div class="resume-banner-info">
        <span class="resume-banner-title">${activeRoutine ? activeRoutine.name : '진행 중인 운동'}</span>
        <span class="resume-banner-sub">남은 구간 ${remainSets}개</span>
      </div>
      <span class="resume-banner-cta">이어하기</span>
    `;
    banner.addEventListener('click', onResume);
    // v2.4.2(Claude): 홈에서 바로 취소
    const row = document.createElement('div');
    row.className = 'resume-row';
    row.dataset.day = String(activeDay);
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn-text btn-text-warn resume-cancel';
    cancelBtn.textContent = '취소';
    cancelBtn.addEventListener('click', () => {
      const n = typeof activeSession.completedSets === 'function' ? activeSession.completedSets().length : 0;
      openConfirmSheet({
        title: '진행 중인 운동을 취소할까요?',
        body: n > 0 ? `${activeRoutine ? activeRoutine.name : '이 운동'}에서 한 ${n}세트는 기록에 남지 않아요.` : '기록 없이 지웁니다.',
        confirmLabel: '취소하기',
        danger: true,
        onConfirm: () => onCancelWorkout && onCancelWorkout()
      });
    });
    row.append(banner, cancelBtn);
    scrollArea.appendChild(row);
  }

  // 이번 주 요약 (v2.0: 주 7일 순환, done / 7 고정 표시)
  const weeklySection = document.createElement('section');
  weeklySection.className = 'weekly-section';

  const weeklyTop = document.createElement('div');
  weeklyTop.className = 'weekly-top';

  const weeklyTitle = document.createElement('h1');
  weeklyTitle.className = 'weekly-title';
  weeklyTitle.textContent = '이번 주';

  const weeklyStat = document.createElement('div');
  weeklyStat.className = 'weekly-stat';
  weeklyStat.innerHTML = `
    <span class="weekly-done-num">${wp.done}</span>
    <span class="weekly-target-text">/ ${weekGoal}</span>
  `;

  weeklyTop.append(weeklyTitle, weeklyStat);

  // 월~일 7칸 원판 표시 (같은 날 두 개면 마지막 것)
  const weekDates = getCurrentWeekDates(now);
  const todayStr = toKstDateString(now);
  const doneMap = new Map();
  (wp.days || []).forEach((item) => {
    const r = data.routines.find((rt) => rt.id === item.routineId);
    if (r) doneMap.set(item.date, r.day);
  });

  const weekGrid = document.createElement('div');
  weekGrid.className = 'week-grid';

  weekDates.forEach((dateStr, idx) => {
    const col = document.createElement('div');
    col.className = 'week-day-col';

    const lbl = document.createElement('span');
    lbl.className = dateStr === todayStr ? 'week-day-label today' : 'week-day-label';
    lbl.textContent = WEEKDAY_LABELS[idx];

    const plate = document.createElement('span');
    plate.className = 'week-day-plate';
    if (doneMap.has(dateStr)) {
      plate.classList.add('done');
      plate.dataset.day = String(doneMap.get(dateStr));
    } else if (dateStr === todayStr) {
      plate.classList.add('today-pending');
      plate.dataset.day = String(nextDayNum);
    }

    col.append(lbl, plate);
    weekGrid.appendChild(col);
  });

  weeklySection.append(weeklyTop, weekGrid);
  scrollArea.appendChild(weeklySection);

  // 하단 고정 주 버튼 (펼친 루틴이 있으면 그 루틴, 접으면 다음 차례)
  const bottomBar = document.createElement('div');
  bottomBar.className = 'sticky-bottom-bar-home';

  const mainStartBtn = document.createElement('button');
  mainStartBtn.type = 'button';
  mainStartBtn.className = 'btn-primary';

  let selectedRoutine = nextRoutine;

  function syncBottomBar() {
    const targetRoutine = selectedRoutine || nextRoutine;
    const dayVal = targetRoutine ? targetRoutine.day : 1;
    bottomBar.dataset.day = String(dayVal);
    mainStartBtn.textContent = `${targetRoutine ? targetRoutine.name : '운동'} 시작`;
  }

  mainStartBtn.addEventListener('click', () => {
    const targetRoutine = selectedRoutine || nextRoutine;
    if (targetRoutine) onStartRoutine(targetRoutine.id);
  });

  syncBottomBar();

  // Day 1~7 루틴 구분선 목록 (한 번에 하나만 펼침)
  const listEl = document.createElement('section');
  listEl.className = 'routine-list';

  let openPreviewEl = null;
  let openRowBtnEl = null;

  data.routines.forEach((routine) => {
    const steps = core.flattenRoutine(routine, data.exercisesById, (exId) => core.lastSetOf(records, exId), (exId) => (core.getTarget ? core.getTarget(exId) : null), (slot) => (core.getChoice ? core.getChoice(slot) : null));
    const estMin = Math.round(core.estimateMinutes(steps, data.exercisesById));
    const lastDate = core.lastPerformed(records, routine.id);
    const isNext = nextRoutine && routine.id === nextRoutine.id;
    const multiBlockTotals = computeMultiBlockTimeTotals(steps, data.exercisesById);

    const wrap = document.createElement('div');
    wrap.className = isNext ? 'routine-row-wrap is-next' : 'routine-row-wrap';
    wrap.dataset.day = String(routine.day);

    const rowBtn = document.createElement('button');
    rowBtn.type = 'button';
    rowBtn.className = 'routine-row';
    rowBtn.setAttribute('aria-expanded', 'false');

    const dayNum = document.createElement('span');
    dayNum.className = 'routine-day-num';
    dayNum.textContent = String(routine.day);

    const info = document.createElement('div');
    info.className = 'routine-info';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'routine-name';
    nameSpan.textContent = routine.name;

    const focusRow = document.createElement('div');
    focusRow.className = 'routine-focus-row';

    const focusSpan = document.createElement('span');
    focusSpan.className = 'routine-focus';
    focusSpan.textContent = routine.focus || '';
    focusRow.appendChild(focusSpan);

    const kindLabel = KIND_LABELS[routine.kind];
    if (kindLabel) {
      const kindSpan = document.createElement('span');
      kindSpan.className = 'routine-kind-tag';
      kindSpan.textContent = kindLabel;
      focusRow.appendChild(kindSpan);
    }

    info.append(nameSpan, focusRow);

    // 접힌 상태: 여러 블록에 나오는 시간형 종목 합계 표시 (예: 실내자전거 41분)
    multiBlockTotals.forEach((item) => {
      const sumLine = document.createElement('span');
      sumLine.className = 'routine-time-summary';
      sumLine.textContent = `${item.name} ${item.totalMin}분`;
      info.appendChild(sumLine);
    });

    const meta = document.createElement('div');
    meta.className = 'routine-meta';
    const topMeta = isNext ? '오늘 할 차례' : formatLastPerformed(lastDate);
    meta.innerHTML = `
      <span class="${isNext ? 'routine-meta-highlight' : ''}">${topMeta}</span>
      <span>약 ${estMin}분</span>
    `;

    rowBtn.append(dayNum, info, meta);

    // 탭 시 종목 미리보기 펼침 (블록 제목 + 합친 시간 + 내부 시작 버튼 없음)
    const preview = document.createElement('div');
    preview.className = 'routine-preview';

    multiBlockTotals.forEach((item) => {
      const topSummary = document.createElement('div');
      topSummary.className = 'preview-time-summary';
      topSummary.innerHTML = `<span class="preview-time-summary-label">${item.name} 합계</span><span class="preview-time-summary-val">${item.totalMin}분</span>`;
      preview.appendChild(topSummary);
    });

    const previewList = document.createElement('div');
    previewList.className = 'preview-list';

    const groups = groupStepsForPreview(steps);
    let lastBlockType = null;
    let mainHeadingShown = false;

    groups.forEach((grp) => {
      const ex = data.exercisesById[grp.exerciseId];
      if (!ex) return;

      if (grp.blockType !== lastBlockType) {
        const bLabel = BLOCK_LABELS[grp.blockType];
        if (bLabel) {
          if (grp.blockType === 'main') {
            if (!mainHeadingShown) {
              const heading = document.createElement('div');
              heading.className = 'preview-block-heading';
              heading.textContent = bLabel;
              previewList.appendChild(heading);
              mainHeadingShown = true;
            }
          } else {
            const heading = document.createElement('div');
            heading.className = 'preview-block-heading';
            heading.textContent = bLabel;
            previewList.appendChild(heading);
          }
        }
        lastBlockType = grp.blockType;
      }

      // v2.6: 이름을 누르면 운동 시작 없이 동작 상세로 이동
      const item = document.createElement('a');
      item.className = 'preview-item preview-item-link';
      item.href = `#/exercise?id=${encodeURIComponent(ex.id)}`;
      item.appendChild(createThumb(ex, 'preview-thumb'));

      const nameEl = document.createElement('span');
      nameEl.className = 'preview-name';
      nameEl.textContent = ex.name;

      const targetEl = document.createElement('span');
      targetEl.className = 'preview-target';
      targetEl.textContent = formatPreviewGroupTarget(grp);

      item.append(nameEl, targetEl);
      previewList.appendChild(item);
    });

    preview.appendChild(previewList);

    rowBtn.addEventListener('click', () => {
      const willOpen = !preview.classList.contains('open');
      if (openPreviewEl && openPreviewEl !== preview) {
        openPreviewEl.classList.remove('open');
        if (openRowBtnEl) openRowBtnEl.setAttribute('aria-expanded', 'false');
      }
      if (willOpen) {
        preview.classList.add('open');
        rowBtn.setAttribute('aria-expanded', 'true');
        openPreviewEl = preview;
        openRowBtnEl = rowBtn;
        selectedRoutine = routine;
      } else {
        preview.classList.remove('open');
        rowBtn.setAttribute('aria-expanded', 'false');
        openPreviewEl = null;
        openRowBtnEl = null;
        selectedRoutine = nextRoutine;
      }
      syncBottomBar();
    });

    wrap.append(rowBtn, preview);
    listEl.appendChild(wrap);
  });

  scrollArea.appendChild(listEl);

  bottomBar.appendChild(mainStartBtn);
  layout.append(scrollArea, bottomBar);
  container.appendChild(layout);
}
