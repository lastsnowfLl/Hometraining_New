// 운동·휴식 화면 (홈트-13에서 views.js에서 옮김, 이후 담당: 홈트-16 Gemini)
import { createSvgIcon, createPlateBar, createGifPlayer, createThumb, openPainSheet, openRunMenuSheet, openConfirmSheet, formatTimerShort, formatElapsed, formatRepsRange } from './components.js';
import { formatDurationKo } from './common.js';
import { createVideoLink } from './library.js';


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
