// 홈 화면 v3 (작업보드 홈트-15 / 티켓 T21-G1)
import { createThumb, openConfirmSheet, formatRepsRange } from './components.js';
import { WEEKDAY_LABELS, DAY_FULL_NAMES, toKstDateString, formatDurationKo } from './common.js';

// 동작 상세(#/exercise)에 갔다 돌아와도 유지하는 홈 화면 상태
const homeUiState = {
  selectedRoutineId: null,
  lastActiveRoutineId: null,
  showAllRoutines: false,
  showFullOrder: false,
  scrollTop: 0
};

// 이번 주 월~일 날짜 배열 (한국 시간 기준, core.weekStrip 미제공 시 폴백)
function getCurrentWeekDates(now = new Date()) {
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const dayIdx = (kstNow.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const mondayMs = Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() - dayIdx);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mondayMs + i * 86400000);
    return {
      date: d.toISOString().slice(0, 10),
      dayOfMonth: d.getUTCDate()
    };
  });
}

// 한국 시간 오늘 날짜 표기 (예: 12월 13일 일요일)
function formatTodayKo(now = new Date()) {
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const month = kstNow.getUTCMonth() + 1;
  const day = kstNow.getUTCDate();
  const weekday = DAY_FULL_NAMES[kstNow.getUTCDay()];
  return `${month}월 ${day}일 ${weekday}`;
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

// 준비 · 본 운동 · 마무리 고유 종목 수 집계
function countRoutineComposition(steps) {
  const warmup = new Set();
  const main = new Set();
  const cooldown = new Set();
  steps.forEach((st) => {
    const bt = st.blockType || 'main';
    if (bt === 'warmup') warmup.add(st.exerciseId);
    else if (bt === 'cooldown') cooldown.add(st.exerciseId);
    else main.add(st.exerciseId);
  });
  return {
    warmup: warmup.size,
    main: main.size,
    cooldown: cooldown.size
  };
}

// 첫 본 운동 미리보기 2종 추출 (본 운동 우선, 부족하면 마무리 인터벌/전체에서 보충)
function pickFeaturedGroups(groups, maxCount = 2) {
  const mainGroups = [];
  const seen = new Set();
  for (const grp of groups) {
    if (grp.blockType === 'main' || grp.blockType === 'finisher') {
      if (!seen.has(grp.exerciseId)) {
        seen.add(grp.exerciseId);
        mainGroups.push(grp);
        if (mainGroups.length >= maxCount) return mainGroups;
      }
    }
  }
  for (const grp of groups) {
    if (!seen.has(grp.exerciseId)) {
      seen.add(grp.exerciseId);
      mainGroups.push(grp);
      if (mainGroups.length >= maxCount) break;
    }
  }
  return mainGroups;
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
        return `${rounds}회 ${patStr} (${totalText})`;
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

// 다음 차례 루틴 결정 (v2.0: 7일 순환, 홈트-12 B1 수정 유지)
function pickNextRoutine(routines, records) {
  if (!routines || routines.length === 0) return null;
  const day1 = routines.find((r) => r.day === 1) || routines[0];
  if (!records || records.length === 0) return day1;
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

// 주간 줄 7칸 데이터 정규화 (core.weekStrip 우선, 없으면 weeklyProgress().days 폴백)
function buildWeekStripData(core, records, wp, now) {
  if (typeof core.weekStrip === 'function') {
    const strip = core.weekStrip(records, now);
    if (Array.isArray(strip) && strip.length === 7) return strip;
  }
  const todayStr = toKstDateString(now);
  const weekDates = getCurrentWeekDates(now);
  const byDate = new Map();
  (wp?.days || []).forEach((item) => {
    if (!item || !item.date) return;
    if (!byDate.has(item.date)) byDate.set(item.date, []);
    if (item.routineId) byDate.get(item.date).push(item.routineId);
  });
  return weekDates.map(({ date, dayOfMonth }) => ({
    date,
    dayOfMonth,
    isToday: date === todayStr,
    routineIds: byDate.get(date) || []
  }));
}

// 동작 미리보기 한 줄 DOM 생성 (동작 상세 링크)
function createPreviewLinkRow(grp, exercise, onNavigate) {
  const item = document.createElement('a');
  item.className = 'preview-item preview-item-link';
  item.href = `#/exercise?id=${encodeURIComponent(exercise.id)}`;
  item.addEventListener('click', () => {
    if (onNavigate) onNavigate();
  });

  item.appendChild(createThumb(exercise, 'preview-thumb'));

  const nameEl = document.createElement('span');
  nameEl.className = 'preview-name';
  nameEl.textContent = exercise.name;

  const targetEl = document.createElement('span');
  targetEl.className = 'preview-target';
  targetEl.textContent = formatPreviewGroupTarget(grp);

  item.append(nameEl, targetEl);
  return item;
}

// 전체 순서 미리보기 목록 DOM 생성
function buildFullOrderList(steps, groups, exercisesById, onNavigate) {
  const preview = document.createElement('div');
  preview.className = 'routine-full-order';

  const multiBlockTotals = computeMultiBlockTimeTotals(steps, exercisesById);
  multiBlockTotals.forEach((item) => {
    const topSummary = document.createElement('div');
    topSummary.className = 'preview-time-summary';

    const lbl = document.createElement('span');
    lbl.className = 'preview-time-summary-label';
    lbl.textContent = `${item.name} 합계`;

    const val = document.createElement('span');
    val.className = 'preview-time-summary-val';
    val.textContent = `${item.totalMin}분`;

    topSummary.append(lbl, val);
    preview.appendChild(topSummary);
  });

  const previewList = document.createElement('div');
  previewList.className = 'preview-list';

  let lastBlockType = null;
  let mainHeadingShown = false;

  groups.forEach((grp) => {
    const ex = exercisesById[grp.exerciseId];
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

    previewList.appendChild(createPreviewLinkRow(grp, ex, onNavigate));
  });

  preview.appendChild(previewList);
  return preview;
}

// ---------------------------------------------------------------------
// 1. 홈 화면 (#/home)
// ---------------------------------------------------------------------
export function renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume, onCancelWorkout }) {
  container.innerHTML = '';

  const records = core.getRecords() || [];
  const now = new Date();
  const wp = core.weeklyProgress(records, now);
  const weekGoal = wp.target || 7;

  const nextRoutine = pickNextRoutine(data.routines, records);

  // 진행 중 운동 정보 파악
  let activeRoutine = null;
  let activeCur = null;
  let activeDoneSets = 0;
  let activeTotalSteps = 0;
  let activeRemainSteps = 0;

  if (activeSession) {
    activeCur = activeSession.current?.() || null;
    const activeRid =
      activeSession.routineId ||
      (typeof core.getActive === 'function' ? core.getActive()?.routineId : null);
    activeRoutine = data.routines.find((r) => r.id === activeRid) || null;
    activeDoneSets =
      typeof activeSession.completedSets === 'function'
        ? activeSession.completedSets().length
        : (activeCur?.progress?.done || 0);
    activeTotalSteps = activeCur?.progress?.total || 0;
    activeRemainSteps = Math.max(0, activeTotalSteps - (activeCur?.progress?.done || 0));
  }

  const currentActiveId = activeRoutine ? activeRoutine.id : null;
  if (homeUiState.lastActiveRoutineId !== currentActiveId) {
    homeUiState.lastActiveRoutineId = currentActiveId;
    if (currentActiveId) {
      homeUiState.selectedRoutineId = currentActiveId;
    } else if (homeUiState.selectedRoutineId && !data.routines.some((r) => r.id === homeUiState.selectedRoutineId)) {
      homeUiState.selectedRoutineId = null;
    }
  }

  const defaultRoutine = activeRoutine || nextRoutine || data.routines[0];
  let selectedRoutine =
    (homeUiState.selectedRoutineId && data.routines.find((r) => r.id === homeUiState.selectedRoutineId)) ||
    defaultRoutine;

  // 루틴별 계산 캐시 (flattenRoutine / estimateMinutes / groups)
  const routineMetaMap = new Map();
  const getRoutineMeta = (routine) => {
    if (routineMetaMap.has(routine.id)) return routineMetaMap.get(routine.id);
    const steps = core.flattenRoutine(
      routine,
      data.exercisesById,
      (exId) => core.lastSetOf(records, exId),
      (exId) => (core.getTarget ? core.getTarget(exId) : null),
      (slot) => (core.getChoice ? core.getChoice(slot) : null),
      (exId) => (core.weekdaySwapOf ? core.weekdaySwapOf(exId) : null)
    );
    const estMin = Math.round(core.estimateMinutes(steps, data.exercisesById));
    const groups = groupStepsForPreview(steps);
    const comp = countRoutineComposition(steps);
    const featured = pickFeaturedGroups(groups, 2);
    const multiBlockTotals = computeMultiBlockTimeTotals(steps, data.exercisesById);
    const lastDate = core.lastPerformed(records, routine.id);
    const meta = { steps, estMin, groups, comp, featured, multiBlockTotals, lastDate };
    routineMetaMap.set(routine.id, meta);
    return meta;
  };

  const layout = document.createElement('div');
  layout.className = 'home-layout';

  const scrollArea = document.createElement('div');
  scrollArea.className = 'home-scroll';

  const saveScrollState = () => {
    homeUiState.scrollTop = scrollArea.scrollTop;
  };

  scrollArea.addEventListener('scroll', saveScrollState, { passive: true });

  // 1) 상단 주간 줄 섹션 (월~일 7칸, 원판 색 점 + 일차 숫자)
  const weeklySection = document.createElement('section');
  weeklySection.className = 'weekly-section';

  const weeklyTop = document.createElement('div');
  weeklyTop.className = 'weekly-top';

  const weeklyLeft = document.createElement('div');
  weeklyLeft.className = 'weekly-title-group';

  const weeklyTitle = document.createElement('h1');
  weeklyTitle.className = 'weekly-title';
  weeklyTitle.textContent = '오늘의 운동';

  const todayDateEl = document.createElement('span');
  todayDateEl.className = 'weekly-date';
  todayDateEl.textContent = formatTodayKo(now);

  weeklyLeft.append(weeklyTitle, todayDateEl);

  const weeklyStat = document.createElement('div');
  weeklyStat.className = 'weekly-stat';

  const weeklyLabel = document.createElement('span');
  weeklyLabel.className = 'weekly-stat-label';
  weeklyLabel.textContent = '이번 주';

  const weeklyDoneNum = document.createElement('span');
  weeklyDoneNum.className = 'weekly-done-num';
  weeklyDoneNum.textContent = String(wp.done || 0);

  const weeklyTargetText = document.createElement('span');
  weeklyTargetText.className = 'weekly-target-text';
  weeklyTargetText.textContent = `/ ${weekGoal}`;

  weeklyStat.append(weeklyLabel, weeklyDoneNum, weeklyTargetText);
  weeklyTop.append(weeklyLeft, weeklyStat);

  const stripDays = buildWeekStripData(core, records, wp, now);
  const weekGrid = document.createElement('div');
  weekGrid.className = 'week-grid';

  stripDays.forEach((cell, idx) => {
    const col = document.createElement('div');
    col.className = cell.isToday ? 'week-day-col is-today' : 'week-day-col';

    const lbl = document.createElement('span');
    lbl.className = cell.isToday ? 'week-day-label today' : 'week-day-label';
    lbl.textContent = WEEKDAY_LABELS[idx];

    const lastRid =
      Array.isArray(cell.routineIds) && cell.routineIds.length > 0
        ? cell.routineIds[cell.routineIds.length - 1]
        : null;
    const doneRoutine = lastRid ? data.routines.find((rt) => rt.id === lastRid) : null;

    const marker = document.createElement('span');
    if (doneRoutine) {
      marker.className = 'week-day-badge done';
      marker.dataset.day = String(doneRoutine.day);
      marker.setAttribute('aria-label', `${WEEKDAY_LABELS[idx]}요일 ${doneRoutine.day}일차 완료`);

      const dot = document.createElement('span');
      dot.className = 'week-day-dot';
      dot.setAttribute('aria-hidden', 'true');

      const num = document.createElement('span');
      num.className = 'week-day-num';
      num.textContent = String(doneRoutine.day);

      marker.append(dot, num);
    } else if (cell.isToday) {
      marker.className = 'week-day-badge today-pending';
      marker.dataset.day = String((defaultRoutine && defaultRoutine.day) || 1);
      marker.setAttribute('aria-label', `오늘 ${cell.dayOfMonth}일`);

      const num = document.createElement('span');
      num.className = 'week-day-date-num';
      num.textContent = String(cell.dayOfMonth);
      marker.appendChild(num);
    } else {
      marker.className = 'week-day-badge empty';
      marker.setAttribute('aria-label', `${WEEKDAY_LABELS[idx]}요일 ${cell.dayOfMonth}일`);

      const num = document.createElement('span');
      num.className = 'week-day-date-num';
      num.textContent = String(cell.dayOfMonth);
      marker.appendChild(num);
    }

    col.append(lbl, marker);
    weekGrid.appendChild(col);
  });

  weeklySection.append(weeklyTop, weekGrid);
  scrollArea.appendChild(weeklySection);

  // 2) 오늘의 운동 카드 (선택된 루틴 반영, 진행 중이면 취소 버튼 상시 노출)
  const heroSlot = document.createElement('section');
  heroSlot.className = 'home-hero-slot';
  scrollArea.appendChild(heroSlot);

  // 3) 첫 본 운동 미리보기 2종 + 전체 순서 보기
  const previewSlot = document.createElement('section');
  previewSlot.className = 'home-preview-slot';
  scrollArea.appendChild(previewSlot);

  // 4) 전체 루틴 보기 (접힘/펼침 + 7일 목록)
  const allRoutinesSection = document.createElement('section');
  allRoutinesSection.className = 'home-all-routines-section';

  const allRoutinesToggle = document.createElement('button');
  allRoutinesToggle.type = 'button';
  allRoutinesToggle.className = 'all-routines-toggle';
  allRoutinesToggle.setAttribute('aria-expanded', String(homeUiState.showAllRoutines));

  const allRoutinesList = document.createElement('div');
  allRoutinesList.className = homeUiState.showAllRoutines ? 'routine-list open' : 'routine-list';

  allRoutinesSection.append(allRoutinesToggle, allRoutinesList);
  scrollArea.appendChild(allRoutinesSection);

  // 5) 하단 고정 주 버튼 (64px, 엄지 영역)
  const bottomBar = document.createElement('div');
  bottomBar.className = 'sticky-bottom-bar-home';

  const mainStartBtn = document.createElement('button');
  mainStartBtn.type = 'button';
  mainStartBtn.className = 'btn-primary';
  bottomBar.appendChild(mainStartBtn);

  const openCancelConfirm = () => {
    openConfirmSheet({
      title: '진행 중인 운동을 취소할까요?',
      body:
        activeDoneSets > 0
          ? `${activeRoutine ? activeRoutine.name : '이 운동'}에서 한 ${activeDoneSets}세트는 기록에 남지 않아요.`
          : '기록 없이 지웁니다.',
      confirmLabel: '취소하기',
      danger: true,
      onConfirm: () => {
        homeUiState.selectedRoutineId = null;
        if (onCancelWorkout) onCancelWorkout();
      }
    });
  };

  function syncThemeDay(dayNum) {
    const dayStr = String(dayNum || 1);
    const appRoot = document.getElementById('app-container');
    if (appRoot) appRoot.dataset.day = dayStr;
    layout.dataset.day = dayStr;
    bottomBar.dataset.day = dayStr;
  }

  function renderHeroCard() {
    heroSlot.innerHTML = '';
    const routine = selectedRoutine || defaultRoutine;
    if (!routine) return;

    const meta = getRoutineMeta(routine);
    const isThisActive = !!(activeRoutine && routine.id === activeRoutine.id);
    const isNext = !!(nextRoutine && routine.id === nextRoutine.id);

    const card = document.createElement('div');
    card.className = isThisActive ? 'today-card is-active-session' : 'today-card';
    card.dataset.day = String(routine.day);

    // 카드 상단: 일차 숫자(원판 색) + 상태/예상 시간
    const topRow = document.createElement('div');
    topRow.className = 'today-card-top';

    const dayBadge = document.createElement('div');
    dayBadge.className = 'today-day-badge';

    const dayNumEl = document.createElement('span');
    dayNumEl.className = 'today-day-num';
    dayNumEl.textContent = String(routine.day);

    const dayUnitEl = document.createElement('span');
    dayUnitEl.className = 'today-day-unit';
    dayUnitEl.textContent = '일차';

    dayBadge.append(dayNumEl, dayUnitEl);

    const topMeta = document.createElement('div');
    topMeta.className = 'today-card-meta';

    const statusTag = document.createElement('span');
    statusTag.className = isThisActive ? 'today-status-tag active' : 'today-status-tag';
    if (isThisActive) {
      statusTag.textContent = '진행 중';
    } else if (isNext) {
      statusTag.textContent = '오늘 할 차례';
    } else {
      statusTag.textContent = formatLastPerformed(meta.lastDate);
    }

    const estSpan = document.createElement('span');
    estSpan.className = 'today-est-time';
    estSpan.textContent = `약 ${meta.estMin}분`;

    topMeta.append(statusTag, estSpan);
    topRow.append(dayBadge, topMeta);

    // 루틴 이름 (28px 이상) + 부위/종류
    const titleEl = document.createElement('h2');
    titleEl.className = 'today-routine-name';
    titleEl.textContent = routine.name;

    const subRow = document.createElement('div');
    subRow.className = 'today-sub-row';

    const focusEl = document.createElement('span');
    focusEl.className = 'today-focus';
    focusEl.textContent = routine.focus || '';
    subRow.appendChild(focusEl);

    const kindLabel = KIND_LABELS[routine.kind];
    if (kindLabel) {
      const kindEl = document.createElement('span');
      kindEl.className = 'today-kind-tag';
      kindEl.textContent = kindLabel;
      subRow.appendChild(kindEl);
    }

    // 구성 요약: 준비 N종 · 본 운동 N종 · 마무리 N종
    const compRow = document.createElement('div');
    compRow.className = 'today-comp-row';

    const compParts = [
      { label: '준비', count: meta.comp.warmup },
      { label: '본 운동', count: meta.comp.main },
      { label: '마무리', count: meta.comp.cooldown }
    ];
    compParts.forEach((part) => {
      const chip = document.createElement('span');
      chip.className = 'today-comp-chip';
      chip.textContent = `${part.label} ${part.count}종`;
      compRow.appendChild(chip);
    });

    card.append(topRow, titleEl, subRow, compRow);

    // 여러 블록 시간형 종목 합계 (예: 실내자전거 41분)
    if (meta.multiBlockTotals.length > 0) {
      const timeWrap = document.createElement('div');
      timeWrap.className = 'today-time-totals';
      meta.multiBlockTotals.forEach((item) => {
        const line = document.createElement('span');
        line.className = 'today-time-total-item';
        line.textContent = `${item.name} ${item.totalMin}분`;
        timeWrap.appendChild(line);
      });
      card.appendChild(timeWrap);
    }

    // 진행 중 운동이 있을 때: 진행 현황 + '운동 취소' 버튼 상시 노출
    if (activeRoutine) {
      const activeBar = document.createElement('div');
      activeBar.className = 'active-session-bar';
      activeBar.dataset.day = String(activeRoutine.day);

      const activeInfo = document.createElement('div');
      activeInfo.className = 'active-session-info';

      const activeLabel = document.createElement('span');
      activeLabel.className = 'active-session-label';
      activeLabel.textContent = isThisActive
        ? `완료 ${activeDoneSets}세트 / 남은 구간 ${activeRemainSteps}개`
        : `진행 중: ${activeRoutine.name} (남은 구간 ${activeRemainSteps}개)`;

      activeInfo.appendChild(activeLabel);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn-text btn-text-warn active-cancel-btn';
      cancelBtn.textContent = '운동 취소';
      cancelBtn.addEventListener('click', openCancelConfirm);

      activeBar.append(activeInfo, cancelBtn);
      card.appendChild(activeBar);
    }

    heroSlot.appendChild(card);
  }

  function renderPreviewSection() {
    previewSlot.innerHTML = '';
    const routine = selectedRoutine || defaultRoutine;
    if (!routine) return;

    const meta = getRoutineMeta(routine);

    const header = document.createElement('div');
    header.className = 'preview-section-header';

    const title = document.createElement('h3');
    title.className = 'preview-section-title';
    title.textContent = '첫 본 운동';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-text preview-order-toggle';
    toggleBtn.setAttribute('aria-expanded', String(homeUiState.showFullOrder));
    toggleBtn.textContent = homeUiState.showFullOrder ? '순서 접기' : '전체 순서 보기';
    toggleBtn.addEventListener('click', () => {
      homeUiState.showFullOrder = !homeUiState.showFullOrder;
      renderPreviewSection();
    });

    header.append(title, toggleBtn);
    previewSlot.appendChild(header);

    if (homeUiState.showFullOrder) {
      previewSlot.appendChild(
        buildFullOrderList(meta.steps, meta.groups, data.exercisesById, saveScrollState)
      );
    } else {
      const compactList = document.createElement('div');
      compactList.className = 'preview-compact-list';
      meta.featured.forEach((grp) => {
        const ex = data.exercisesById[grp.exerciseId];
        if (!ex) return;
        compactList.appendChild(createPreviewLinkRow(grp, ex, saveScrollState));
      });
      previewSlot.appendChild(compactList);
    }
  }

  function renderAllRoutinesList() {
    allRoutinesToggle.setAttribute('aria-expanded', String(homeUiState.showAllRoutines));
    allRoutinesToggle.textContent = homeUiState.showAllRoutines ? '전체 루틴 접기' : '전체 루틴 보기';
    allRoutinesList.classList.toggle('open', homeUiState.showAllRoutines);

    allRoutinesList.innerHTML = '';
    if (!homeUiState.showAllRoutines) return;

    data.routines.forEach((routine) => {
      const meta = getRoutineMeta(routine);
      const isSelected = selectedRoutine && routine.id === selectedRoutine.id;
      const isNext = nextRoutine && routine.id === nextRoutine.id;
      const isThisActive = activeRoutine && routine.id === activeRoutine.id;

      const rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = isSelected ? 'routine-row is-selected' : 'routine-row';
      rowBtn.dataset.day = String(routine.day);
      rowBtn.setAttribute('aria-pressed', String(!!isSelected));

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

      const metaCol = document.createElement('div');
      metaCol.className = 'routine-meta';

      const topMetaSpan = document.createElement('span');
      if (isThisActive) {
        topMetaSpan.className = 'routine-meta-highlight';
        topMetaSpan.textContent = '진행 중';
      } else if (isNext) {
        topMetaSpan.className = 'routine-meta-highlight';
        topMetaSpan.textContent = '오늘 할 차례';
      } else {
        topMetaSpan.textContent = formatLastPerformed(meta.lastDate);
      }

      const estMetaSpan = document.createElement('span');
      estMetaSpan.textContent = `약 ${meta.estMin}분`;

      metaCol.append(topMetaSpan, estMetaSpan);
      rowBtn.append(dayNum, info, metaCol);

      rowBtn.addEventListener('click', () => {
        selectedRoutine = routine;
        homeUiState.selectedRoutineId = routine.id;
        syncAll();
      });

      allRoutinesList.appendChild(rowBtn);
    });
  }

  function syncBottomBar() {
    const targetRoutine = selectedRoutine || defaultRoutine;
    if (!targetRoutine) return;
    syncThemeDay(targetRoutine.day);

    const isResumingThis = !!(activeRoutine && targetRoutine.id === activeRoutine.id);
    mainStartBtn.textContent = isResumingThis
      ? `${targetRoutine.name} 이어하기`
      : `${targetRoutine.name} 시작`;
  }

  function syncAll() {
    renderHeroCard();
    renderPreviewSection();
    renderAllRoutinesList();
    syncBottomBar();
  }

  allRoutinesToggle.addEventListener('click', () => {
    homeUiState.showAllRoutines = !homeUiState.showAllRoutines;
    renderAllRoutinesList();
  });

  mainStartBtn.addEventListener('click', () => {
    const targetRoutine = selectedRoutine || defaultRoutine;
    if (!targetRoutine) return;
    if (activeRoutine && targetRoutine.id === activeRoutine.id) {
      if (onResume) onResume();
      return;
    }
    if (onStartRoutine) onStartRoutine(targetRoutine.id);
  });

  syncAll();

  layout.append(scrollArea, bottomBar);
  container.appendChild(layout);

  // 동작 상세에서 돌아왔을 때 스크롤 위치 복원
  if (homeUiState.scrollTop > 0) {
    requestAnimationFrame(() => {
      scrollArea.scrollTop = homeUiState.scrollTop;
    });
  }
}
