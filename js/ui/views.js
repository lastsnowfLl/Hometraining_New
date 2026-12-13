// 화면별 뷰 렌더링 (홈, 실행/휴식, 완료, 기록)
import {
  createSvgIcon,
  createPlateBar,
  createGifPlayer,
  createStepper,
  createThumb,
  openPainSheet,
  openRunMenuSheet,
  openConfirmSheet,
  formatTimerShort,
  formatElapsed,
  formatRepsRange
} from './components.js';
import { createVideoLink } from './library.js';
import { createMuscleRadar } from './insights.js';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];
const DAY_FULL_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

// 한국 시간 YYYY-MM-DD 문자열
function toKstDateString(date) {
  const d = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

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

// 시간(초)을 한글 분/초 표기로 변환 (예: 180 -> 3분, 90 -> 1분 30초, 45 -> 45초)
function formatDurationKo(sec) {
  const total = Math.max(0, Math.round(sec || 0));
  if (total < 60) return `${total}초`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s === 0 ? `${m}분` : `${m}분 ${s}초`;
}

// 실행/휴식 화면용 시간형 목표 HTML (60초 이상이면 분/초 단위 분리)
function buildTimeTargetHtml(durationSec, perSide, numClass, unitClass, prefixClass) {
  const total = Math.max(0, Math.round(durationSec || 0));
  const prefix = perSide ? `<span class="${prefixClass}">좌우 각</span>` : '';
  if (total < 60) {
    return `${prefix}<span class="${numClass}">${total}</span><span class="${unitClass}">초</span>`;
  }
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (s === 0) {
    return `${prefix}<span class="${numClass}">${m}</span><span class="${unitClass}">분</span>`;
  }
  return `${prefix}<span class="${numClass}">${m}</span><span class="${unitClass}">분</span><span class="${numClass}">${s}</span><span class="${unitClass}">초</span>`;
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

// 한국어 받침 여부에 따라 '과'/'와' 반환
function withGwaWa(word) {
  const s = String(word || '').trim();
  if (!s) return '과';
  const code = s.charCodeAt(s.length - 1);
  if (code >= 0xAC00 && code <= 0xD7A3) {
    return (code - 0xAC00) % 28 !== 0 ? '과' : '와';
  }
  return '과';
}

// 종목 이름을 최대 6자로 줄임
function shortenExerciseName(name, maxLen = 6) {
  const s = String(name || '').trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen).trimEnd()}…`;
}

// 슈퍼세트·서킷·휴식·자세 안내용 짧은 이름 (T18-G: shortName 우선, 없으면 name 6자 + …)
function getSupersetDisplayName(exObj, fallbackId = '') {
  const short = String(exObj?.shortName || '').trim();
  if (short) return short;
  return shortenExerciseName(exObj?.name || fallbackId, 6);
}

// 현재 스텝의 슈퍼세트/서킷/인터벌 정보 추출 (core 변경 없음)
function getSupersetContext(step, routine, exercisesById) {
  const block = routine?.blocks?.[step.blockIndex] || null;
  const blockFormat = step.blockFormat || block?.format || 'straight';
  if (blockFormat !== 'superset') {
    return { isSuperset: false, kind: null, exercises: [], uniqueCount: 0 };
  }

  const rawItems = Array.isArray(block?.items) ? block.items : [];
  const seen = new Set();
  const list = [];

  rawItems.forEach((item) => {
    const id = step.swappedFrom && item.exerciseId === step.swappedFrom
      ? step.exerciseId
      : item.exerciseId;
    if (!id || seen.has(id)) return;
    seen.add(id);
    const exObj = exercisesById?.[id];
    list.push({
      id,
      name: exObj?.name || id,
      displayName: getSupersetDisplayName(exObj, id),
      isCurrent: id === step.exerciseId
    });
  });

  if (list.length === 0 && step.exerciseId) {
    const exObj = exercisesById?.[step.exerciseId];
    list.push({
      id: step.exerciseId,
      name: exObj?.name || step.exerciseId,
      displayName: getSupersetDisplayName(exObj, step.exerciseId),
      isCurrent: true
    });
  }

  const uniqueCount = list.length;
  const kind = uniqueCount >= 3 ? 'circuit' : uniqueCount === 2 ? 'superset' : 'interval';
  return { isSuperset: true, kind, exercises: list, uniqueCount };
}

// 운동 화면 상단 슈퍼세트·서킷·인터벌 표시 줄 생성
function createSupersetStrip(ctx, step) {
  if (!ctx.isSuperset) return null;

  const strip = document.createElement('div');
  strip.className = 'superset-strip';

  const curRound = step.setIndex || 1;
  const totalRounds = step.setTotal || 1;

  if (ctx.kind === 'interval') {
    strip.textContent = `인터벌 · ${curRound}/${totalRounds}회`;
    return strip;
  }

  const prefix = ctx.kind === 'circuit' ? '서킷 · ' : '슈퍼세트 · ';
  const sep = ctx.kind === 'circuit' ? ' → ' : ' ↔ ';

  strip.appendChild(document.createTextNode(prefix));
  ctx.exercises.forEach((item, idx) => {
    if (idx > 0) {
      strip.appendChild(document.createTextNode(sep));
    }
    const nameSpan = document.createElement('span');
    if (item.isCurrent) nameSpan.className = 'superset-current';
    nameSpan.textContent = item.displayName;
    strip.appendChild(nameSpan);
  });
  strip.appendChild(document.createTextNode(` · ${curRound}/${totalRounds}바퀴`));

  return strip;
}

// v2.8 세트 진행 줄: 가로 칸(지난 세트·지금 세트 채움) + 'n / N 세트'
function createSetProgress(current, total, unit) {
  const wrap = document.createElement('div');
  wrap.className = 'set-progress';
  const segs = document.createElement('div');
  segs.className = 'set-progress-segs';
  segs.setAttribute('aria-hidden', 'true');
  const n = Math.max(1, total);
  for (let i = 1; i <= n; i++) {
    const seg = document.createElement('span');
    seg.className = 'set-seg' + (i < current ? ' done' : i === current ? ' current' : '');
    segs.appendChild(seg);
  }
  const txt = document.createElement('div');
  txt.className = 'set-progress-text';
  txt.innerHTML = `<span class="set-progress-num">${Math.min(current, n)}</span> / ${n} ${unit}`;
  wrap.append(segs, txt);
  return wrap;
}

// PlateBar의 '세트' 단위 문구를 '바퀴'로 교체 (components.js 미수정 호환)
function replacePlateBarUnit(plateBarEl, newUnit) {
  if (!plateBarEl) return;
  const countEl = plateBarEl.querySelector('.plate-bar-count');
  if (!countEl) return;
  const walker = document.createTreeWalker(countEl, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.includes('세트')) {
      node.nodeValue = node.nodeValue.replace(/세트/g, newUnit);
    }
  }
}

// ---------------------------------------------------------------------
// 2. 실행 & 휴식 화면 (#/run)
// ---------------------------------------------------------------------
export function renderRunView(container, { core, data, session, elapsedMs, isPaused, restTotalMs, onTogglePause, onGoHome, onGoDone, onUndoSet, onRestartWorkout, onCancelWorkout }) {
  container.innerHTML = '';

  const state = session.current();
  if (!state || !state.step || state.phase === 'done') {
    onGoDone();
    return;
  }

  const { step, phase, remainingMs, progress, next } = state;
  const ex = data.exercisesById[step.exerciseId];
  const activeMeta = typeof core.getActive === 'function' ? core.getActive() : null;
  const routineId = session.routineId || state.routineId || activeMeta?.routineId;
  const routine = data.routines.find((r) => r.id === routineId);
  const dayNum = routine ? routine.day : 1;
  const supersetCtx = getSupersetContext(step, routine, data.exercisesById);

  const appRoot = document.getElementById('app-container');
  if (appRoot) appRoot.dataset.day = String(dayNum);

  const layout = document.createElement('div');
  layout.className = step.mode === 'time' ? 'run-layout is-time-mode' : 'run-layout';
  layout.dataset.day = String(dayNum);

  // 공통 메뉴 버튼 핸들러 (B3 수정: 실행·휴식 모두 접근 가능)
  const openMenu = () => {
    openRunMenuSheet({
      isPaused,
      canSkipStep: phase !== 'rest',
      onTogglePause,
      onSkipStep: () => {
        if (typeof session.skipStep === 'function') session.skipStep();
        else session.skipRest();
      },
      onFinishEarly: onGoDone,
      canUndo: typeof session.canGoBack === 'function' ? session.canGoBack() : (typeof session.canUndo === 'function' && session.canUndo()),
      onUndo: onUndoSet,
      setCount: typeof session.completedSets === 'function' ? session.completedSets().length : 0,
      onRestart: onRestartWorkout,
      onCancel: onCancelWorkout
    });
  };
  // v2.4.1(Claude): 화면에 늘 보이는 '이전 단계' · '운동 취소'
  const makeUndoBtn = () => {
    const row = document.createElement('div');
    row.className = 'run-quick-actions';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn-text run-quick-back';
    back.textContent = '← 이전 단계';
    const canBack = typeof session.canGoBack === 'function' && session.canGoBack();
    back.disabled = !canBack;
    back.addEventListener('click', () => onUndoSet && onUndoSet());
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn-text btn-text-warn run-quick-cancel';
    cancel.textContent = '운동 취소';
    cancel.addEventListener('click', () => {
      const n = typeof session.completedSets === 'function' ? session.completedSets().length : 0;
      openConfirmSheet({
        title: '이 운동을 취소할까요?',
        body: n > 0 ? `지금까지 한 ${n}세트는 기록에 남지 않아요.` : '기록 없이 홈으로 돌아갑니다.',
        confirmLabel: '취소하고 홈으로',
        danger: true,
        onConfirm: () => onCancelWorkout && onCancelWorkout()
      });
    });
    const restart = document.createElement('button');
    restart.type = 'button';
    restart.className = 'btn-text run-quick-restart';
    restart.textContent = '처음부터';
    restart.addEventListener('click', () => {
      const n = typeof session.completedSets === 'function' ? session.completedSets().length : 0;
      openConfirmSheet({
        title: '처음부터 다시 할까요?',
        body: n > 0 ? `지금까지 한 ${n}세트는 기록에 남지 않고, 이 루틴을 처음부터 시작합니다.` : '이 루틴을 처음부터 시작합니다.',
        confirmLabel: '처음부터 다시',
        danger: true,
        onConfirm: () => onRestartWorkout && onRestartWorkout()
      });
    });
    row.append(back, restart, cancel);
    return row;
  };

  // [휴식 상태]
  if (phase === 'rest') {
    const topbar = document.createElement('div');
    topbar.className = 'run-topbar';

    const left = document.createElement('div');
    left.className = 'run-topbar-left';
    const restTitle = document.createElement('span');
    restTitle.className = 'run-topbar-title';
    restTitle.textContent = routine ? routine.name : '휴식';
    left.appendChild(restTitle);

    const right = document.createElement('div');
    right.className = 'run-topbar-right';
    const curName = document.createElement('span');
    curName.className = 'rest-next-caption';
    curName.textContent = ex ? ex.name : '';
    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'btn-icon';
    menuBtn.setAttribute('aria-label', '운동 메뉴');
    menuBtn.appendChild(createSvgIcon('menu'));
    menuBtn.addEventListener('click', openMenu);
    right.append(curName, menuBtn);

    topbar.append(left, right);

    const body = document.createElement('div');
    body.className = 'rest-body';

    // 상단 PlateBar (현재 종목의 완료된 세트 수)
    body.appendChild(
      createPlateBar({
        completed: step.setIndex,
        total: step.setTotal,
        showCurrent: false,
        showCount: false,
        animateLast: true
      })
    );

    // 왼쪽 정렬 큰 카운트다운 (112px)
    const timerEl = document.createElement('div');
    timerEl.id = 'live-timer-text';
    timerEl.className = 'rest-timer-num';
    timerEl.textContent = formatTimerShort(remainingMs);
    body.appendChild(timerEl);

    // 짧은 안내 문구 (T17-G: 슈퍼세트 짝 전환 · 다음 바퀴 시작 표시)
    const guide = document.createElement('p');
    guide.className = 'rest-guide-text';
    const isSameBlockNext = Boolean(
      supersetCtx.isSuperset &&
      next &&
      step.blockIndex !== undefined &&
      next.blockIndex === step.blockIndex
    );
    if (isSameBlockNext) {
      if ((next.setIndex || 1) > (step.setIndex || 1)) {
        guide.textContent = `${next.setIndex}바퀴째 시작`;
      } else if (next.exerciseId !== step.exerciseId) {
        guide.textContent = '짝 운동으로 넘어가요';
      } else {
        guide.textContent = '다음 세트를 준비하며 숨을 고르세요.';
      }
    } else {
      guide.textContent = next && next.exerciseId !== step.exerciseId
        ? '다음 종목을 준비하며 숨을 고르세요.'
        : '다음 세트를 준비하며 숨을 고르세요.';
    }
    body.appendChild(guide);
    const undoRest = makeUndoBtn();
    if (undoRest) body.appendChild(undoRest);

    // 다음 종목 썸네일 미리보기
    if (next && data.exercisesById[next.exerciseId]) {
      const nextEx = data.exercisesById[next.exerciseId];
      const nextBox = document.createElement('div');
      nextBox.className = 'rest-next-box';
      nextBox.appendChild(createThumb(nextEx, 'rest-next-thumb'));

      const nextInfo = document.createElement('div');
      nextInfo.className = 'rest-next-info';

      const cap = document.createElement('span');
      cap.className = 'rest-next-caption';
      cap.textContent = '다음';

      const nm = document.createElement('span');
      nm.className = 'rest-next-name';
      nm.textContent = isSameBlockNext ? getSupersetDisplayName(nextEx, next.exerciseId) : nextEx.name;

      const tgt = document.createElement('div');
      tgt.className = 'rest-next-target';
      if (next.mode === 'time') {
        tgt.innerHTML = buildTimeTargetHtml(next.durationSec, next.perSide, 'rest-next-target-num', 'stepper-unit', 'stepper-unit');
      } else {
        const repsStr = formatRepsRange(next.reps);
        tgt.innerHTML = `<span class="rest-next-target-num">${repsStr}</span><span class="stepper-unit">회</span>`;
      }

      nextInfo.append(cap, nm, tgt);
      nextBox.appendChild(nextInfo);
      body.appendChild(nextBox);
    }

    // [+15초] [건너뛰기]
    const sticky = document.createElement('div');
    sticky.className = 'sticky-bottom-bar';

    const actions = document.createElement('div');
    actions.className = 'rest-actions';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn-secondary';
    addBtn.textContent = '+15초';
    addBtn.addEventListener('click', () => session.addRest(15));

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn-secondary';
    skipBtn.textContent = '건너뛰기';
    skipBtn.addEventListener('click', () => session.skipRest());

    actions.append(addBtn, skipBtn);
    sticky.appendChild(actions);

    // 맨 아래 남은 시간 막대
    const barTrack = document.createElement('div');
    barTrack.className = 'rest-bottom-bar';
    const barFill = document.createElement('div');
    barFill.id = 'rest-progress-fill';
    barFill.className = 'rest-bottom-fill';
    const ratio = restTotalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / restTotalMs) * 100)) : 0;
    barFill.style.width = `${ratio}%`;
    barTrack.appendChild(barFill);

    layout.append(topbar, body, sticky, barTrack);
    container.appendChild(layout);
    return;
  }

  // [운동 실행 상태: ready 또는 work]
  const topbar = document.createElement('div');
  topbar.className = 'run-topbar';

  const left = document.createElement('div');
  left.className = 'run-topbar-left';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'btn-icon';
  backBtn.setAttribute('aria-label', '홈으로');
  backBtn.appendChild(createSvgIcon('back'));
  backBtn.addEventListener('click', onGoHome);

  const titleEl = document.createElement('span');
  titleEl.className = 'run-topbar-title';
  titleEl.textContent = routine ? routine.name : (data.routines[0]?.name || '상체 A');

  left.append(backBtn, titleEl);

  const right = document.createElement('div');
  right.className = 'run-topbar-right';

  const elapsedEl = document.createElement('span');
  elapsedEl.id = 'run-elapsed-text';
  elapsedEl.className = 'run-elapsed';
  elapsedEl.textContent = formatElapsed(elapsedMs);

  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'btn-icon';
  menuBtn.setAttribute('aria-label', '운동 메뉴');
  menuBtn.appendChild(createSvgIcon('menu'));
  menuBtn.addEventListener('click', openMenu);

  right.append(elapsedEl, menuBtn);
  topbar.append(left, right);

  // 2px 진행바
  const progressTrack = document.createElement('div');
  progressTrack.className = 'run-progress-track';
  const progressFill = document.createElement('div');
  progressFill.className = 'run-progress-fill';
  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  progressFill.style.width = `${pct}%`;
  progressTrack.appendChild(progressFill);

  const body = document.createElement('div');
  body.className = 'run-body';

  // GIF 라이트박스
  body.appendChild(
    createGifPlayer({
      gifUrl: ex?.media?.gifUrl,
      posterUrl: ex?.media?.posterUrl,
      alt: ex?.media?.alt || ex?.name,
      exerciseName: ex?.name
    })
  );

  // 종목명 (T17-G: superset이면 종목 이름 바로 위에 짝·바퀴 한 줄 표시)
  const titleGroup = document.createElement('div');
  titleGroup.className = 'exercise-header-group';

  const supersetStrip = createSupersetStrip(supersetCtx, step);
  if (supersetStrip) {
    titleGroup.appendChild(supersetStrip);
  }

  const titleRow = document.createElement('div');
  titleRow.className = 'exercise-title-row';
  const exTitle = document.createElement('h1');
  exTitle.className = 'exercise-title';
  exTitle.textContent = ex ? ex.name : step.exerciseId;
  titleRow.appendChild(exTitle);

  if (step.label) {
    const badge = document.createElement('span');
    badge.className = 'exercise-label-badge';
    badge.textContent = step.label;
    titleRow.appendChild(badge);
  }
  titleGroup.appendChild(titleRow);
  titleGroup.appendChild(makeUndoBtn());
  body.appendChild(titleGroup);

  // v2.8 세트 표시 정리(Canva 시안): 세트 진행 줄 1개 + 횟수 카드 1개(숫자 한 번만)
  const setUnit = supersetCtx.isSuperset ? '바퀴' : '세트';
  body.appendChild(createSetProgress(step.setIndex || 1, step.setTotal || 1, setUnit));

  let curWeight = null;
  let curReps = step.reps ? step.reps[1] : 12;

  if (step.mode === 'time') {
    const timeBlock = document.createElement('div');
    timeBlock.className = 'work-timer-block';

    const totalSec = step.perSide ? (step.durationSec || 30) * 2 : (step.durationSec || 30);
    const displayMs = phase === 'work' ? remainingMs : totalSec * 1000;

    const timerEl = document.createElement('div');
    timerEl.id = 'live-timer-text';
    timerEl.className = 'work-timer-num';
    timerEl.textContent = formatTimerShort(displayMs);
    timeBlock.appendChild(timerEl);

    const cap = document.createElement('div');
    cap.className = 'rep-card-caption';
    cap.textContent = `목표 ${step.perSide ? '좌우 각 ' : ''}${formatDurationKo(step.durationSec || 30)}`;
    timeBlock.appendChild(cap);

    if (step.perSide && phase === 'work') {
      const halfMs = (step.durationSec || 0) * 1000;
      const sideLabel = document.createElement('div');
      sideLabel.id = 'side-direction-label';
      sideLabel.className = 'side-direction-label';
      sideLabel.textContent = remainingMs <= halfMs ? '오른쪽' : '왼쪽';

      const switchBanner = document.createElement('div');
      switchBanner.id = 'side-switch-banner';
      switchBanner.className = 'side-switch-banner';
      switchBanner.setAttribute('role', 'status');
      switchBanner.setAttribute('aria-live', 'assertive');
      switchBanner.textContent = '반대쪽으로 바꾸세요';

      timeBlock.append(sideLabel, switchBanner);
    }

    body.appendChild(timeBlock);
  } else {
    const loadType = ex?.load?.type || 'bodyweight';
    const isDumbbell = loadType.includes('dumbbell');
    const isPlate = loadType === 'plate';
    const weightSteps = isDumbbell ? [5, 7, 10] : isPlate ? [5, 10, 20] : [];

    if (weightSteps.length > 0) {
      curWeight = weightSteps.includes(step.weightKg) ? step.weightKg : weightSteps[0];
    }

    const card = document.createElement('div');
    card.className = 'rep-card';

    const row = document.createElement('div');
    row.className = 'rep-card-row';
    const mkBtn = (label, text, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rep-round-btn';
      b.setAttribute('aria-label', label);
      b.textContent = text;
      b.addEventListener('click', fn);
      return b;
    };
    const val = document.createElement('div');
    val.className = 'rep-card-val';
    val.innerHTML = '<span class="rep-card-num"></span><span class="rep-card-unit">회</span>';
    const numEl = val.querySelector('.rep-card-num');
    numEl.textContent = String(curReps);
    row.append(
      mkBtn('횟수 줄이기', '−', () => { curReps = Math.max(1, curReps - 1); numEl.textContent = String(curReps); }),
      val,
      mkBtn('횟수 늘리기', '+', () => { curReps += 1; numEl.textContent = String(curReps); })
    );
    card.appendChild(row);

    const cap = document.createElement('div');
    cap.className = 'rep-card-caption';
    cap.textContent = `목표 ${formatRepsRange(step.reps)}회${step.perSide ? ' · 좌우 각각' : ''}`;
    card.appendChild(cap);

    if (weightSteps.length > 0 && curWeight !== null) {
      const wRow = document.createElement('div');
      wRow.className = 'rep-card-weight';
      const wVal = document.createElement('span');
      wVal.className = 'rep-card-weight-val';
      const setW = () => { wVal.textContent = `${curWeight}kg`; };
      setW();
      const cycle = (dir) => {
        const idx = weightSteps.indexOf(curWeight);
        // 홈트-12(B5): 끝에서 멈춘다(10kg에서 +를 눌러도 5kg으로 돌아가지 않음)
        curWeight = weightSteps[Math.max(0, Math.min(weightSteps.length - 1, idx + dir))];
        setW();
        wDec.disabled = curWeight === weightSteps[0];
        wInc.disabled = curWeight === weightSteps[weightSteps.length - 1];
      };
      const wDec = mkBtn('무게 줄이기', '−', () => cycle(-1));
      const wInc = mkBtn('무게 늘리기', '+', () => cycle(1));
      wDec.classList.add('rep-round-btn-sm');
      wDec.disabled = curWeight === weightSteps[0];
      wInc.disabled = curWeight === weightSteps[weightSteps.length - 1];
      wInc.classList.add('rep-round-btn-sm');
      const wLabel = document.createElement('span');
      wLabel.className = 'rep-card-weight-label';
      wLabel.textContent = '무게';
      wRow.append(wLabel, wDec, wVal, wInc);
      card.appendChild(wRow);
    }

    body.appendChild(card);
  }

  // 자세 보기 · 통증 있음 줄
  const utilRow = document.createElement('div');
  utilRow.className = 'utility-row';

  const cuesPanel = document.createElement('div');
  cuesPanel.className = 'cues-panel';
  if (supersetCtx.isSuperset && supersetCtx.uniqueCount >= 2) {
    const others = supersetCtx.exercises
      .filter((item) => !item.isCurrent)
      .map((item) => item.displayName);
    if (others.length > 0) {
      const noteEl = document.createElement('p');
      noteEl.className = 'cue-superset-note';
      if (others.length === 1) {
        noteEl.textContent = `이 운동은 ${others[0]}${withGwaWa(others[0])} 번갈아 해요. 한 바퀴 = 두 운동 1세트씩.`;
      } else {
        const lastOther = others[others.length - 1];
        noteEl.textContent = `이 운동은 ${others.join(', ')}${withGwaWa(lastOther)} 차례로 해요. 한 바퀴 = 각 운동 1세트씩.`;
      }
      cuesPanel.appendChild(noteEl);
    }
  }
  if (ex?.phaseCues) {
    cuesPanel.insertAdjacentHTML(
      'beforeend',
      `
      <div class="cue-item"><span class="cue-phase">시작</span><span>${ex.phaseCues.start}</span></div>
      <div class="cue-item"><span class="cue-phase">수축·이완</span><span>${ex.phaseCues.active}</span></div>
      <div class="cue-item"><span class="cue-phase">최대 범위</span><span>${ex.phaseCues.peak}</span></div>
      <div class="cue-item"><span class="cue-phase">복귀</span><span>${ex.phaseCues.return}</span></div>
    `
    );
  }
  if (ex?.progression) {
    const progBlock = document.createElement('div');
    progBlock.className = 'progression-block';
    const progTitle = document.createElement('span');
    progTitle.className = 'progression-title';
    progTitle.textContent = '다음 단계';
    const progText = document.createElement('span');
    progText.className = 'progression-text';
    progText.textContent = ex.progression;
    progBlock.append(progTitle, progText);
    cuesPanel.appendChild(progBlock);
  }

  // v2.6: 자세 보기 안에 참고 영상 링크(새 창, 운동 진행에는 영향 없음)
  if (ex) cuesPanel.appendChild(createVideoLink(ex, 'btn-secondary btn-secondary-compact'));

  const cueBtn = document.createElement('button');
  cueBtn.type = 'button';
  cueBtn.className = 'btn-text';
  const cueText = document.createElement('span');
  cueText.textContent = '자세 보기';
  let cueIcon = createSvgIcon('chevron-down');
  cueBtn.append(cueText, cueIcon);
  cueBtn.addEventListener('click', () => {
    const isOpen = cuesPanel.classList.toggle('open');
    const nextIcon = createSvgIcon(isOpen ? 'chevron-up' : 'chevron-down');
    cueBtn.replaceChild(nextIcon, cueIcon);
    cueIcon = nextIcon;
  });

  const painBtn = document.createElement('button');
  painBtn.type = 'button';
  painBtn.className = 'btn-text btn-text-warn';
  painBtn.textContent = '통증 있음';
  painBtn.addEventListener('click', () => {
    openPainSheet({
      exercise: ex,
      exercisesById: data.exercisesById,
      onSwap: (altId) => session.swapExercise(altId)
    });
  });

  utilRow.append(cueBtn, painBtn);
  body.append(utilRow, cuesPanel);

  // 하단 고정 주 버튼
  const sticky = document.createElement('div');
  sticky.className = 'sticky-bottom-bar';

  const primaryBtn = document.createElement('button');
  primaryBtn.type = 'button';
  primaryBtn.className = 'btn-primary';

  if (step.mode === 'time') {
    if (phase === 'ready') {
      primaryBtn.textContent = '시작';
      primaryBtn.addEventListener('click', () => session.startWork());
      if (step.autoStart) {
        setTimeout(() => session.startWork(), 200);
      }
    } else {
      primaryBtn.textContent = '세트 완료';
      primaryBtn.addEventListener('click', () => {
        session.completeSet({ weightKg: null, reps: null, durationSec: step.durationSec });
      });
    }
  } else {
    primaryBtn.textContent = '세트 완료';
    primaryBtn.addEventListener('click', () => {
      session.completeSet({ weightKg: curWeight, reps: curReps, durationSec: null });
    });
  }

  sticky.appendChild(primaryBtn);
  layout.append(topbar, progressTrack, body, sticky);
  container.appendChild(layout);
}

// ---------------------------------------------------------------------
// 3. 완료 화면 (#/done)
// ---------------------------------------------------------------------
export function renderDoneView(container, { data, session, elapsedMs, onSaved }) {
  container.innerHTML = '';

  const routine = data.routines.find((r) => r.id === session?.routineId);
  const dayNum = routine ? routine.day : 1;

  const appRoot = document.getElementById('app-container');
  if (appRoot) appRoot.dataset.day = String(dayNum);

  // B2 수정: session.completedSets() 함수 호출 지원
  const completedList =
    session && typeof session.completedSets === 'function'
      ? session.completedSets()
      : Array.isArray(session?.completedSets)
        ? session.completedSets
        : [];

  const layout = document.createElement('div');
  layout.className = 'done-layout';
  layout.dataset.day = String(dayNum);

  const scroll = document.createElement('div');
  scroll.className = 'done-scroll';

  // 총 시간 + 완료 세트 수
  const summary = document.createElement('section');
  summary.className = 'done-summary';
  summary.innerHTML = `
    <span class="done-heading">${routine ? routine.name : '운동 완료'}</span>
    <span class="done-time-num">${formatElapsed(elapsedMs)}</span>
    <span class="done-sets-sub">완료한 세트 ${completedList.length}세트</span>
  `;
  scroll.appendChild(summary);

  // 오늘 끼운 원판 (종목별 PlateBar)
  if (completedList.length > 0) {
    const setsSection = document.createElement('section');
    setsSection.className = 'done-section';
    setsSection.innerHTML = '<h2 class="done-section-title">완료한 종목</h2>';

    const countsByEx = new Map();
    completedList.forEach((s) => {
      countsByEx.set(s.exerciseId, (countsByEx.get(s.exerciseId) || 0) + 1);
    });

    countsByEx.forEach((cnt, exId) => {
      const ex = data.exercisesById[exId];
      const row = document.createElement('div');
      row.className = 'done-ex-row';

      const nm = document.createElement('span');
      nm.className = 'done-ex-name';
      nm.textContent = ex ? ex.name : exId;

      row.append(
        nm,
        createPlateBar({
          completed: cnt,
          total: cnt,
          showCurrent: false,
          showCount: true
        })
      );
      setsSection.appendChild(row);
    });
    scroll.appendChild(setsSection);
  }

  // 통증 체크 4줄 (4칸 분절 버튼)
  const painState = { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 };
  const painAreas = [
    { key: 'finger', name: '손가락' },
    { key: 'rightKnee', name: '오른쪽 무릎' },
    { key: 'toe', name: '발가락' },
    { key: 'shoulder', name: '어깨' }
  ];
  const levelLabels = ['0 없음', '1 약간', '2 보통', '3 심함'];

  const painSection = document.createElement('section');
  painSection.className = 'done-section';
  painSection.innerHTML = '<h2 class="done-section-title">통증 체크</h2>';

  painAreas.forEach(({ key, name }) => {
    const row = document.createElement('div');
    row.className = 'pain-row';

    const areaLbl = document.createElement('span');
    areaLbl.className = 'pain-area-name';
    areaLbl.textContent = name;

    const seg = document.createElement('div');
    seg.className = 'pain-segment';

    levelLabels.forEach((lbl, lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = lvl === 0 ? 'pain-seg-btn selected' : 'pain-seg-btn';
      btn.textContent = lbl;
      btn.addEventListener('click', () => {
        painState[key] = lvl;
        seg.querySelectorAll('.pain-seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      seg.appendChild(btn);
    });

    row.append(areaLbl, seg);
    painSection.appendChild(row);
  });
  scroll.appendChild(painSection);

  // 메모
  const memoSection = document.createElement('section');
  memoSection.className = 'done-section';
  memoSection.innerHTML = '<h2 class="done-section-title">메모</h2>';
  const textarea = document.createElement('textarea');
  textarea.className = 'memo-input';
  textarea.placeholder = '오늘 컨디션이나 특이사항을 적어 두세요.';
  memoSection.appendChild(textarea);
  scroll.appendChild(memoSection);

  // 하단 고정 [저장]
  const sticky = document.createElement('div');
  sticky.className = 'sticky-bottom-bar';
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-primary';
  saveBtn.textContent = '저장';
  saveBtn.addEventListener('click', () => {
    if (session) {
      session.finish({ pain: painState, memo: textarea.value.trim() });
    }
    onSaved();
  });
  sticky.appendChild(saveBtn);

  layout.append(scroll, sticky);
  container.appendChild(layout);
}

// ---------------------------------------------------------------------
// 4. 기록 화면 (#/history)
// ---------------------------------------------------------------------
export function renderHistoryView(container, { core, data, focusRecordId = null, onStartFirst, onResetAll }) {
  container.innerHTML = '';

  const layout = document.createElement('div');
  layout.className = 'history-layout';

  // 상단 헤더 + 백업 버튼
  const header = document.createElement('header');
  header.className = 'history-header';

  const title = document.createElement('h1');
  title.className = 'history-title';
  title.textContent = '기록';

  const actions = document.createElement('div');
  actions.className = 'history-backup-actions';

  const statusBox = document.createElement('div');
  statusBox.className = 'status-message';
  statusBox.style.display = 'none';

  const showStatus = (msg) => {
    statusBox.textContent = msg;
    statusBox.style.display = 'block';
  };

  // v2.4.1(Claude): 초기화 — 기록 화면 위쪽에 늘 보임, 두 번 확인
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn-secondary-compact history-reset-btn';
  resetBtn.textContent = '초기화';
  resetBtn.addEventListener('click', () => {
    const n = (core.getRecords() || []).length;
    openConfirmSheet({
      title: '모든 기록을 지울까요?',
      body: `운동 기록 ${n}개와 진행 중인 운동이 모두 지워지고 되돌릴 수 없어요. 필요하면 먼저 '내보내기'로 백업하세요.`,
      confirmLabel: '다음',
      danger: true,
      onConfirm: () => openConfirmSheet({
        title: '정말 초기화할까요?',
        body: '마지막 확인입니다. 소리·진동 설정은 남습니다.',
        confirmLabel: '모두 지우기',
        danger: true,
        onConfirm: () => onResetAll && onResetAll()
      })
    });
  });

  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.className = 'btn-secondary-compact';
  exportBtn.textContent = '내보내기';
  exportBtn.addEventListener('click', () => {
    const blob = core.exportBackup();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = toKstDateString(new Date()).replace(/-/g, '');
    a.href = url;
    a.download = `ht-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json';
  fileInput.style.display = 'none';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const res = await core.importBackup(file);
      renderHistoryView(container, { core, data, onStartFirst });
      alert(`${res.added}개 추가, ${res.skipped}개 건너뜀`);
    } catch (_) {
      showStatus('백업 파일 형식이 다릅니다. 이 앱에서 내보낸 .json 파일을 골라 주세요.');
    }
  });

  const importBtn = document.createElement('button');
  importBtn.type = 'button';
  importBtn.className = 'btn-secondary-compact';
  importBtn.textContent = '가져오기';
  importBtn.addEventListener('click', () => fileInput.click());

  actions.append(exportBtn, importBtn, resetBtn, fileInput);
  header.append(title, actions);
  layout.append(header, statusBox);

  const records = core.getRecords();
  if (!records || records.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.dataset.day = '1';

    const msg = document.createElement('p');
    msg.className = 'history-empty-text';
    msg.textContent = '첫 운동을 끝내면 여기에 쌓입니다.';

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'btn-primary';
    startBtn.textContent = 'Day 1 시작';
    startBtn.addEventListener('click', onStartFirst);

    empty.append(msg, startBtn);
    layout.appendChild(empty);
    // v2.11.1: 기록이 없어도 사용 근육 그래프 틀을 보여 준다(사용자 화면에서 안 보여 혼동).
    layout.appendChild(createMuscleRadar(data.exercisesById));
    container.appendChild(layout);
    return;
  }

  // v2.11: 사용 근육 그래프 (사용자 요청)
  layout.appendChild(createMuscleRadar(data.exercisesById));

  const list = document.createElement('section');
  list.className = 'history-list';

  // 홈트-12(B1·B2): 최신 기록이 위로, 날짜는 한국 시간 끝난 날
  const recTime = (r) => Date.parse(r.endedAt || r.startedAt) || 0;
  records.map((r, i) => [r, i]).sort((x, y) => recTime(y[0]) - recTime(x[0]) || y[1] - x[1]).map(([r]) => r).forEach((rec) => {
    const routine = data.routines.find((r) => r.id === rec.routineId);
    const dayNum = routine ? routine.day : 1;
    const dateStr = (rec.endedAt || rec.startedAt) ? toKstDateString(new Date(rec.endedAt || rec.startedAt)) : '';
    const durMin =
      rec.startedAt && rec.endedAt
        ? Math.max(1, Math.round((new Date(rec.endedAt) - new Date(rec.startedAt)) / 60000))
        : 0;
    const painSum = rec.pain
      ? (rec.pain.finger || 0) + (rec.pain.rightKnee || 0) + (rec.pain.toe || 0) + (rec.pain.shoulder || 0)
      : 0;

    const wrap = document.createElement('div');
    wrap.className = 'history-row-wrap';
    wrap.dataset.day = String(dayNum);

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'history-row';
    row.innerHTML = `
      <span class="history-day-num">${dayNum}</span>
      <div class="history-main">
        <span class="history-routine-name">${routine ? routine.name : rec.routineId}</span>
        <span class="history-date">${dateStr}</span>
      </div>
      <div class="history-side">
        <span>${durMin ? `${durMin}분` : `${(rec.sets || []).length}세트`}</span>
        <span>통증 ${painSum}</span>
      </div>
    `;

    const detail = document.createElement('div');
    detail.className = 'history-detail';
    (rec.sets || []).forEach((s) => {
      const ex = data.exercisesById[s.exerciseId];
      const line = document.createElement('div');
      const loadStr = s.weightKg ? `${s.weightKg}kg ` : '';
      const valStr = s.reps ? `${s.reps}회` : `${s.durationSec || 0}초`;
      line.textContent = `${ex ? ex.name : s.exerciseId} ${s.setIndex}세트 ${loadStr}${valStr}`;
      detail.appendChild(line);
    });
    if (rec.memo) {
      const memoEl = document.createElement('div');
      memoEl.textContent = `메모: ${rec.memo}`;
      detail.appendChild(memoEl);
    }

    row.addEventListener('click', () => {
      detail.classList.toggle('open');
    });

    if (focusRecordId && rec.id === focusRecordId) {
      detail.classList.add('open');
      requestAnimationFrame(() => {
        wrap.scrollIntoView({ block: 'center' });
      });
    }

    wrap.append(row, detail);
    list.appendChild(wrap);
  });

  layout.appendChild(list);

  container.appendChild(layout);
}

// ---------------------------------------------------------------------
// 5. 월간 달력 화면 (#/calendar) — T15-G (v2.2)
// ---------------------------------------------------------------------
function getKstYearMonth(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1
  };
}

function formatKstTimeHM(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDateHeadingKo(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${m}월 ${d}일 (${dayNames[dt.getUTCDay()]})`;
}

function createChevronSvg(dir) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'icon-svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', dir === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6');
  svg.appendChild(path);
  return svg;
}

function openCalendarDaySheet({ dateStr, sessions, onSelectSession }) {
  const appRoot = document.getElementById('app-container') || document.body;

  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';

  const panel = document.createElement('div');
  panel.className = 'sheet-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', `${dateStr} 운동 기록`);

  const closeSheet = () => {
    panel.classList.remove('open');
    setTimeout(() => {
      backdrop.remove();
      panel.remove();
    }, 180);
  };

  backdrop.addEventListener('click', closeSheet);

  const header = document.createElement('div');
  header.className = 'sheet-header';

  const title = document.createElement('h2');
  title.className = 'sheet-title';
  title.textContent = formatDateHeadingKo(dateStr);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-text';
  closeBtn.textContent = '닫기';
  closeBtn.addEventListener('click', closeSheet);

  header.append(title, closeBtn);

  const list = document.createElement('div');
  list.className = 'cal-sheet-list';

  sessions.forEach((sess) => {
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = 'cal-sheet-item';
    if (sess.day != null) {
      itemBtn.dataset.day = String(sess.day);
    }

    const dayEl = document.createElement('span');
    dayEl.className = sess.day != null ? 'cal-sheet-day' : 'cal-sheet-day legacy';
    dayEl.textContent = sess.day != null ? String(sess.day) : '·';

    const mainEl = document.createElement('div');
    mainEl.className = 'cal-sheet-main';

    const nameEl = document.createElement('span');
    nameEl.className = 'cal-sheet-name';
    nameEl.textContent = sess.name || sess.routineId || '운동';

    const metaEl = document.createElement('span');
    metaEl.className = 'cal-sheet-meta';
    const timeStr = formatKstTimeHM(sess.endedAt);
    const setsStr = `세트 ${sess.setCount || 0}개`;
    metaEl.textContent = timeStr ? `${timeStr} · ${setsStr}` : setsStr;

    mainEl.append(nameEl, metaEl);
    itemBtn.append(dayEl, mainEl);

    itemBtn.addEventListener('click', () => {
      closeSheet();
      if (typeof onSelectSession === 'function') {
        onSelectSession(sess.id);
      }
    });

    list.appendChild(itemBtn);
  });

  panel.append(header, list);
  appRoot.append(backdrop, panel);

  requestAnimationFrame(() => {
    panel.classList.add('open');
  });
}

// core.monthCalendar가 없을 때를 대비한 안전 폴백
function fallbackMonthCalendar(records, routines, year, month) {
  const todayStr = toKstDateString(new Date());
  const byDate = new Map();
  const routineMap = new Map((routines || []).map((r) => [r.id, r]));

  (records || []).forEach((rec) => {
    const dStr = (rec.endedAt || rec.startedAt) ? toKstDateString(new Date(rec.endedAt || rec.startedAt)) : '';
    if (!dStr) return;
    const rt = routineMap.get(rec.routineId);
    const entry = {
      id: rec.id,
      routineId: rec.routineId,
      day: rt ? rt.day : null,
      kind: rt ? (rt.kind || null) : null,
      name: rt ? rt.name : rec.routineId,
      endedAt: rec.endedAt || rec.startedAt,
      setCount: (rec.sets || []).length
    };
    if (!byDate.has(dStr)) byDate.set(dStr, []);
    byDate.get(dStr).push(entry);
  });

  byDate.forEach((arr) => {
    arr.sort((a, b) => new Date(a.endedAt) - new Date(b.endedAt));
  });

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));
  const startOffset = (firstDay.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const startMs = Date.UTC(year, month - 1, 1 - startOffset);
  const totalDaysInGrid = Math.ceil((startOffset + lastDay.getUTCDate()) / 7) * 7;

  const weeks = [];
  let total = 0;
  let strength = 0;
  let cardio = 0;
  let recovery = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let curStreak = 0;

  for (let i = 0; i < totalDaysInGrid; i += 7) {
    const week = [];
    for (let j = 0; j < 7; j++) {
      const dt = new Date(startMs + (i + j) * 86400000);
      const dStr = dt.toISOString().slice(0, 10);
      const inMonth = dt.getUTCMonth() === month - 1 && dt.getUTCFullYear() === year;
      const isToday = dStr === todayStr;
      const isFuture = dStr > todayStr;
      const sessions = byDate.get(dStr) || [];

      if (inMonth) {
        if (sessions.length > 0) {
          activeDays++;
          curStreak++;
          if (curStreak > longestStreak) longestStreak = curStreak;
          sessions.forEach((s) => {
            total++;
            if (s.kind === 'strength') strength++;
            else if (s.kind === 'cardio') cardio++;
            else if (s.kind === 'recovery') recovery++;
          });
        } else {
          curStreak = 0;
        }
      }

      week.push({ date: dStr, inMonth, isToday, isFuture, sessions });
    }
    weeks.push(week);
  }

  return {
    year,
    month,
    weeks,
    summary: { total, strength, cardio, recovery, activeDays, longestStreak }
  };
}

export function renderCalendarView(container, { core, data, initialYear, initialMonth, onGoHome, onOpenHistory }) {
  const nowYM = getKstYearMonth(new Date());
  let viewYear = initialYear || nowYM.year;
  let viewMonth = initialMonth || nowYM.month;

  function draw() {
    container.innerHTML = '';

    const records = core.getRecords();
    const cal =
      typeof core.monthCalendar === 'function'
        ? core.monthCalendar(records, data.routines, viewYear, viewMonth)
        : fallbackMonthCalendar(records, data.routines, viewYear, viewMonth);

    const isCurrentMonth = viewYear === nowYM.year && viewMonth === nowYM.month;

    const layout = document.createElement('div');
    layout.className = 'calendar-layout';

    // 1. 머리: 이전 달 / 제목(누르면 이번 달) / 다음 달
    const header = document.createElement('header');
    header.className = 'calendar-header';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'calendar-nav-btn';
    prevBtn.setAttribute('aria-label', '이전 달');
    prevBtn.appendChild(createChevronSvg('left'));
    prevBtn.addEventListener('click', () => {
      if (viewMonth === 1) {
        viewYear -= 1;
        viewMonth = 12;
      } else {
        viewMonth -= 1;
      }
      draw();
    });

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'calendar-month-btn';
    titleBtn.textContent = `${viewYear}년 ${viewMonth}월`;
    titleBtn.addEventListener('click', () => {
      if (!isCurrentMonth) {
        viewYear = nowYM.year;
        viewMonth = nowYM.month;
        draw();
      }
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'calendar-nav-btn';
    nextBtn.setAttribute('aria-label', '다음 달');
    nextBtn.disabled = isCurrentMonth;
    nextBtn.appendChild(createChevronSvg('right'));
    nextBtn.addEventListener('click', () => {
      if (isCurrentMonth) return;
      if (viewMonth === 12) {
        viewYear += 1;
        viewMonth = 1;
      } else {
        viewMonth += 1;
      }
      draw();
    });

    header.append(prevBtn, titleBtn, nextBtn);
    layout.appendChild(header);

    // 2. 이 달 요약 한 줄 (또는 빈 달 문구)
    const sum = cal.summary || { total: 0, strength: 0, cardio: 0, recovery: 0, activeDays: 0, longestStreak: 0 };
    if (sum.total === 0) {
      const emptyBar = document.createElement('div');
      emptyBar.className = 'calendar-empty-bar';

      const msg = document.createElement('p');
      msg.textContent = '이번 달 기록이 아직 없어요. 오늘 할 차례부터 시작해 보세요.';

      const homeLink = document.createElement('button');
      homeLink.type = 'button';
      homeLink.className = 'btn-text';
      homeLink.textContent = '홈으로 가기';
      homeLink.addEventListener('click', () => {
        if (typeof onGoHome === 'function') onGoHome();
      });

      emptyBar.append(msg, homeLink);
      layout.appendChild(emptyBar);
    } else {
      const summaryEl = document.createElement('div');
      summaryEl.className = 'calendar-summary';
      summaryEl.innerHTML = `
        <span class="cal-summary-item"><span class="cal-summary-num">${sum.total}</span><span>회</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>근력</span><span class="cal-summary-num">${sum.strength}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>유산소</span><span class="cal-summary-num">${sum.cardio}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>회복</span><span class="cal-summary-num">${sum.recovery}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>최장 연속</span><span class="cal-summary-num">${sum.longestStreak}</span><span>일</span></span>
      `;
      layout.appendChild(summaryEl);
    }

    // 3. 요일 머리 (월~일)
    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = 'calendar-weekdays';
    WEEKDAY_LABELS.forEach((lbl) => {
      const span = document.createElement('span');
      span.className = 'calendar-weekday';
      span.textContent = lbl;
      weekdaysRow.appendChild(span);
    });
    layout.appendChild(weekdaysRow);

    // 4. 날짜 칸 (7열)
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';

    (cal.weeks || []).forEach((week) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'calendar-week-row';

      week.forEach((cell) => {
        const hasSessions = cell.sessions && cell.sessions.length > 0;
        const cellEl = document.createElement(hasSessions ? 'button' : 'div');
        if (hasSessions) {
          cellEl.type = 'button';
          cellEl.setAttribute('aria-label', `${cell.date} 운동 기록 ${cell.sessions.length}개`);
        }

        const cls = ['calendar-cell'];
        if (!cell.inMonth) cls.push('out-month');
        if (cell.isToday) cls.push('is-today');
        cellEl.className = cls.join(' ');

        const dayNum = Number(cell.date.slice(8, 10));
        const numEl = document.createElement('span');
        numEl.className = 'calendar-date-num';
        numEl.textContent = String(dayNum);

        const slot = document.createElement('div');
        slot.className = 'calendar-plate-slot';

        if (hasSessions) {
          const last = cell.sessions[cell.sessions.length - 1];
          const plate = document.createElement('span');
          if (last.day != null) {
            plate.className = 'calendar-plate';
            plate.dataset.day = String(last.day);
          } else {
            plate.className = 'calendar-plate legacy';
          }
          slot.appendChild(plate);

          if (cell.sessions.length >= 2) {
            const cnt = document.createElement('span');
            cnt.className = 'calendar-plate-count';
            cnt.textContent = String(cell.sessions.length);
            slot.appendChild(cnt);
          }

          cellEl.addEventListener('click', () => {
            openCalendarDaySheet({
              dateStr: cell.date,
              sessions: cell.sessions,
              onSelectSession: (recId) => {
                if (typeof onOpenHistory === 'function') onOpenHistory(recId);
              }
            });
          });
        } else if (cell.isToday) {
          const emptyPlate = document.createElement('span');
          emptyPlate.className = 'calendar-plate today-empty';
          slot.appendChild(emptyPlate);
        }

        cellEl.append(numEl, slot);
        rowEl.appendChild(cellEl);
      });

      grid.appendChild(rowEl);
    });

    layout.appendChild(grid);

    // 5. 범례 한 줄: 빨강 상체 · 파랑 하체 · 노랑 유산소 · 초록 회복
    const legend = document.createElement('div');
    legend.className = 'calendar-legend';
    const legendItems = [
      { day: '1', label: '상체' },
      { day: '2', label: '하체' },
      { day: '3', label: '유산소' },
      { day: '7', label: '회복' }
    ];
    legendItems.forEach((it) => {
      const span = document.createElement('span');
      span.className = 'calendar-legend-item';
      const dot = document.createElement('span');
      dot.className = 'calendar-legend-dot';
      dot.dataset.day = it.day;
      const txt = document.createElement('span');
      txt.textContent = it.label;
      span.append(dot, txt);
      legend.appendChild(span);
    });
    layout.appendChild(legend);

    container.appendChild(layout);
  }

  draw();
}
