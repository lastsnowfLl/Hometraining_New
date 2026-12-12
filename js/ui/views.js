// 화면별 뷰 렌더링 (홈, 실행/휴식, 완료, 기록)
import {
  createSvgIcon,
  createPlateBar,
  createGifPlayer,
  createStepper,
  createThumb,
  openPainSheet,
  openRunMenuSheet,
  formatTimerShort,
  formatElapsed,
  formatRepsRange
} from './components.js';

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

// 다음 차례 루틴 결정 (가장 최근 수행한 루틴의 다음 Day)
function pickNextRoutine(routines, records, weeklyTarget) {
  const pool = routines.filter((r) => r.day <= (weeklyTarget || 4));
  const list = pool.length > 0 ? pool : routines;
  if (!records || records.length === 0) return list[0];
  const latest = records[0];
  const lastRoutine = routines.find((r) => r.id === latest.routineId);
  if (!lastRoutine) return list[0];
  const nextDay = (lastRoutine.day % list.length) + 1;
  return list.find((r) => r.day === nextDay) || list[0];
}

// ---------------------------------------------------------------------
// 1. 홈 화면 (#/home)
// ---------------------------------------------------------------------
export function renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume }) {
  container.innerHTML = '';

  const records = core.getRecords();
  const settings = core.getSettings();
  const target = settings.weeklyTarget || 4;
  const now = new Date();
  const wp = core.weeklyProgress(records, target, now);

  const nextRoutine = pickNextRoutine(data.routines, records, target);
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
    const activeRoutine = data.routines.find((r) => r.id === activeSession.routineId);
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
    scrollArea.appendChild(banner);
  }

  // 이번 주 요약 (B1 수정: rate는 0~1 비율, 시안대로 "n / 목표회" 표시)
  const weeklySection = document.createElement('section');
  weeklySection.className = 'weekly-section';

  const weeklyTop = document.createElement('div');
  weeklyTop.className = 'weekly-top';

  const weeklyTitle = document.createElement('h1');
  weeklyTitle.className = 'weekly-title';
  weeklyTitle.textContent = '이번 주';

  const weeklyBtn = document.createElement('button');
  weeklyBtn.type = 'button';
  weeklyBtn.className = 'weekly-stat-btn';
  weeklyBtn.setAttribute('aria-label', `주간 목표 주 ${target}회 변경`);
  weeklyBtn.innerHTML = `
    <span class="weekly-done-num">${wp.done}</span>
    <span class="weekly-target-text">/ ${target}회</span>
  `;
  weeklyBtn.addEventListener('click', () => {
    const nextTarget = target === 4 ? 5 : 4;
    core.saveSettings({ weeklyTarget: nextTarget });
    renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume });
  });

  weeklyTop.append(weeklyTitle, weeklyBtn);

  // 월~일 7칸 원판 표시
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

  // Day 1~5 루틴 구분선 목록 (카드 상자 없음, B4 수정: 예상 시간만 표시)
  const listEl = document.createElement('section');
  listEl.className = 'routine-list';

  data.routines.forEach((routine) => {
    const steps = core.flattenRoutine(routine, data.exercisesById, (exId) => core.lastSetOf(records, exId));
    const estMin = Math.round(core.estimateMinutes(steps, data.exercisesById));
    const lastDate = core.lastPerformed(records, routine.id);
    const isNext = nextRoutine && routine.id === nextRoutine.id;

    const wrap = document.createElement('div');
    wrap.className = isNext ? 'routine-row-wrap is-next' : 'routine-row-wrap';
    wrap.dataset.day = String(routine.day);

    const rowBtn = document.createElement('button');
    rowBtn.type = 'button';
    rowBtn.className = 'routine-row';

    const dayNum = document.createElement('span');
    dayNum.className = 'routine-day-num';
    dayNum.textContent = String(routine.day);

    const info = document.createElement('div');
    info.className = 'routine-info';
    info.innerHTML = `
      <span class="routine-name">${routine.name}</span>
      <span class="routine-focus">${routine.focus}</span>
    `;

    const meta = document.createElement('div');
    meta.className = 'routine-meta';
    const topMeta = isNext ? '오늘 할 차례' : formatLastPerformed(lastDate);
    meta.innerHTML = `
      <span class="${isNext ? 'routine-meta-highlight' : ''}">${topMeta}</span>
      <span>약 ${estMin}분</span>
    `;

    rowBtn.append(dayNum, info, meta);

    // 탭 시 종목 미리보기 펼침
    const preview = document.createElement('div');
    preview.className = 'routine-preview';

    const previewList = document.createElement('div');
    previewList.className = 'preview-list';

    const seen = new Set();
    steps.forEach((st) => {
      if (seen.has(st.exerciseId)) return;
      seen.add(st.exerciseId);
      const ex = data.exercisesById[st.exerciseId];
      if (!ex) return;

      const item = document.createElement('div');
      item.className = 'preview-item';
      item.appendChild(createThumb(ex, 'preview-thumb'));

      const nameEl = document.createElement('span');
      nameEl.className = 'preview-name';
      nameEl.textContent = ex.name;

      const targetEl = document.createElement('span');
      targetEl.className = 'preview-target';
      if (st.mode === 'time') {
        targetEl.textContent = st.perSide ? `좌우 각 ${st.durationSec}초` : `${st.durationSec}초`;
      } else {
        const repsSteps = steps.filter((s) => s.exerciseId === st.exerciseId && s.mode === 'reps');
        const repsText = `${formatRepsRange(st.reps)}회`;
        targetEl.textContent = `${repsSteps.length}세트 ${repsText}`;
      }

      item.append(nameEl, targetEl);
      previewList.appendChild(item);
    });

    const startThisBtn = document.createElement('button');
    startThisBtn.type = 'button';
    startThisBtn.className = 'btn-secondary';
    startThisBtn.textContent = `${routine.name} 시작`;
    startThisBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onStartRoutine(routine.id);
    });

    preview.append(previewList, startThisBtn);

    rowBtn.addEventListener('click', () => {
      preview.classList.toggle('open');
    });

    wrap.append(rowBtn, preview);
    listEl.appendChild(wrap);
  });

  scrollArea.appendChild(listEl);

  // 하단 고정 주 버튼: 다음 차례 루틴 시작 (해당 Day 원판 색)
  const bottomBar = document.createElement('div');
  bottomBar.className = 'sticky-bottom-bar-home';
  bottomBar.dataset.day = String(nextDayNum);

  const mainStartBtn = document.createElement('button');
  mainStartBtn.type = 'button';
  mainStartBtn.className = 'btn-primary';
  mainStartBtn.textContent = `${nextRoutine ? nextRoutine.name : '운동'} 시작`;
  mainStartBtn.addEventListener('click', () => {
    if (nextRoutine) onStartRoutine(nextRoutine.id);
  });

  bottomBar.appendChild(mainStartBtn);
  layout.append(scrollArea, bottomBar);
  container.appendChild(layout);
}

// ---------------------------------------------------------------------
// 2. 실행 & 휴식 화면 (#/run)
// ---------------------------------------------------------------------
export function renderRunView(container, { core, data, session, elapsedMs, isPaused, restTotalMs, onTogglePause, onGoHome, onGoDone }) {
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
      onFinishEarly: onGoDone
    });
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

    // 짧은 안내 문구
    const guide = document.createElement('p');
    guide.className = 'rest-guide-text';
    guide.textContent = next && next.exerciseId !== step.exerciseId
      ? '다음 종목을 준비하며 숨을 고르세요.'
      : '다음 세트를 준비하며 숨을 고르세요.';
    body.appendChild(guide);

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
      nm.textContent = nextEx.name;

      const tgt = document.createElement('div');
      tgt.className = 'rest-next-target';
      if (next.mode === 'time') {
        tgt.innerHTML = next.perSide
          ? `<span class="stepper-unit">좌우 각</span><span class="rest-next-target-num">${next.durationSec}</span><span class="stepper-unit">초</span>`
          : `<span class="rest-next-target-num">${next.durationSec}</span><span class="stepper-unit">초</span>`;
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

  // 종목명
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
  body.appendChild(titleRow);

  // 큰 목표 숫자 + PlateBar
  const metricRow = document.createElement('div');
  metricRow.className = 'target-plate-row';

  const targetMetric = document.createElement('div');
  targetMetric.className = 'target-metric';

  const valLine = document.createElement('div');
  valLine.className = 'target-value-line';
  if (step.mode === 'time') {
    valLine.innerHTML = step.perSide
      ? `<span class="target-side-prefix">좌우 각</span><span class="target-big-num">${step.durationSec}</span><span class="target-unit">초</span>`
      : `<span class="target-big-num">${step.durationSec}</span><span class="target-unit">초</span>`;
  } else {
    const repsText = formatRepsRange(step.reps);
    valLine.innerHTML = `<span class="target-big-num">${repsText}</span><span class="target-unit">회</span>`;
  }
  targetMetric.appendChild(valLine);

  if (step.perSide && step.mode !== 'time') {
    const sideNote = document.createElement('span');
    sideNote.className = 'target-side-note';
    sideNote.textContent = '좌우 각각';
    targetMetric.appendChild(sideNote);
  }

  const plateBar = createPlateBar({
    completed: Math.max(0, (step.setIndex || 1) - 1),
    total: step.setTotal || 1,
    showCurrent: true,
    showCount: true,
    inline: true
  });

  metricRow.append(targetMetric, plateBar);
  body.appendChild(metricRow);

  // 횟수형 Stepper 또는 시간형 타이머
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

    const stepperRow = document.createElement('div');
    stepperRow.className = 'stepper-row';

    if (weightSteps.length > 0 && curWeight !== null) {
      const weightStepper = createStepper({
        value: curWeight,
        unit: 'kg',
        ariaLabel: '무게',
        onDecrease: () => {
          const idx = weightSteps.indexOf(curWeight);
          curWeight = weightSteps[(idx - 1 + weightSteps.length) % weightSteps.length];
          weightStepper.setValue(curWeight);
        },
        onIncrease: () => {
          const idx = weightSteps.indexOf(curWeight);
          curWeight = weightSteps[(idx + 1) % weightSteps.length];
          weightStepper.setValue(curWeight);
        }
      });
      stepperRow.appendChild(weightStepper.el);
    }

    const repsStepper = createStepper({
      value: curReps,
      unit: '회',
      ariaLabel: '횟수',
      onDecrease: () => {
        curReps = Math.max(1, curReps - 1);
        repsStepper.setValue(curReps);
      },
      onIncrease: () => {
        curReps += 1;
        repsStepper.setValue(curReps);
      }
    });
    stepperRow.appendChild(repsStepper.el);
    body.appendChild(stepperRow);
  }

  // 자세 보기 · 통증 있음 줄
  const utilRow = document.createElement('div');
  utilRow.className = 'utility-row';

  const cuesPanel = document.createElement('div');
  cuesPanel.className = 'cues-panel';
  if (ex?.phaseCues) {
    cuesPanel.innerHTML = `
      <div class="cue-item"><span class="cue-phase">시작</span><span>${ex.phaseCues.start}</span></div>
      <div class="cue-item"><span class="cue-phase">수축·이완</span><span>${ex.phaseCues.active}</span></div>
      <div class="cue-item"><span class="cue-phase">최대 범위</span><span>${ex.phaseCues.peak}</span></div>
      <div class="cue-item"><span class="cue-phase">복귀</span><span>${ex.phaseCues.return}</span></div>
    `;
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
export function renderHistoryView(container, { core, data, onStartFirst }) {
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

  actions.append(exportBtn, importBtn, fileInput);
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
    container.appendChild(layout);
    return;
  }

  const list = document.createElement('section');
  list.className = 'history-list';

  records.forEach((rec) => {
    const routine = data.routines.find((r) => r.id === rec.routineId);
    const dayNum = routine ? routine.day : 1;
    const dateStr = (rec.startedAt || '').slice(0, 10);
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

    wrap.append(row, detail);
    list.appendChild(wrap);
  });

  layout.appendChild(list);
  container.appendChild(layout);
}
