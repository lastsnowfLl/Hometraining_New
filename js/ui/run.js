// 운동·휴식 화면 (홈트-16 Gemini — UI v3 "Iron & Chalk 프리미엄")
import {
  createSvgIcon,
  createGifPlayer,
  openPainSheet,
  openRunMenuSheet,
  formatTimerShort,
  formatElapsed,
  formatRepsRange
} from './components.js';
import { formatDurationKo } from './common.js';
import { createVideoLink } from './library.js';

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

// 슈퍼세트·서킷·휴식·다음 동작용 짧은 이름 (shortName 우선, 없으면 name 6자 + …)
function getShortDisplayName(exObj, fallbackId = '') {
  const short = String(exObj?.shortName || '').trim();
  if (short) return short;
  return shortenExerciseName(exObj?.name || fallbackId, 6);
}

// 현재 스텝의 슈퍼세트/서킷/인터벌 정보 추출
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
      displayName: getShortDisplayName(exObj, id),
      isCurrent: id === step.exerciseId
    });
  });

  if (list.length === 0 && step.exerciseId) {
    const exObj = exercisesById?.[step.exerciseId];
    list.push({
      id: step.exerciseId,
      name: exObj?.name || step.exerciseId,
      displayName: getShortDisplayName(exObj, step.exerciseId),
      isCurrent: true
    });
  }

  const uniqueCount = list.length;
  const kind = uniqueCount >= 3 ? 'circuit' : uniqueCount === 2 ? 'superset' : 'interval';
  return { isSuperset: true, kind, exercises: list, uniqueCount };
}

// 진행 표시 1줄: 가로 세그먼트 + '슈퍼세트 2 / 4바퀴' 또는 '2 / 4 세트'
function createRunProgressRow(step, supersetCtx) {
  const wrap = document.createElement('div');
  wrap.className = 'run-set-progress';

  const cur = step.setIndex || 1;
  const total = Math.max(1, step.setTotal || 1);

  const segs = document.createElement('div');
  segs.className = 'set-progress-segs';
  segs.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= total; i++) {
    const seg = document.createElement('span');
    seg.className = 'set-seg' + (i < cur ? ' done' : i === cur ? ' current' : '');
    segs.appendChild(seg);
  }

  const txt = document.createElement('div');
  txt.className = 'set-progress-text';

  let prefix = '';
  let unit = '세트';
  if (supersetCtx.isSuperset) {
    if (supersetCtx.kind === 'circuit') {
      prefix = '서킷 ';
      unit = '바퀴';
    } else if (supersetCtx.kind === 'interval') {
      prefix = '인터벌 ';
      unit = '회';
    } else {
      prefix = '슈퍼세트 ';
      unit = '바퀴';
    }
  }

  if (prefix) {
    const prefEl = document.createElement('span');
    prefEl.className = 'set-progress-prefix';
    prefEl.textContent = prefix;
    txt.appendChild(prefEl);
  }

  const numEl = document.createElement('span');
  numEl.className = 'set-progress-num';
  numEl.textContent = String(Math.min(cur, total));
  txt.appendChild(numEl);

  const restEl = document.createElement('span');
  restEl.textContent = ` / ${total}${unit}`;
  txt.appendChild(restEl);

  wrap.append(segs, txt);
  return wrap;
}

// restInfo 해석 (core 5.9 우선, 없으면 step/next로 폴백)
function resolveRestInfo(state, step, next, supersetCtx) {
  if (state.restInfo && typeof state.restInfo === 'object') {
    return state.restInfo;
  }
  if (!next) {
    return { kind: 'end', round: null, totalRounds: null };
  }
  const sameBlock = step.blockIndex !== undefined && next.blockIndex === step.blockIndex;
  if (supersetCtx.isSuperset && sameBlock) {
    if ((next.setIndex || 1) > (step.setIndex || 1)) {
      return { kind: 'round', round: next.setIndex || 1, totalRounds: next.setTotal || step.setTotal || 1 };
    }
    if (next.exerciseId !== step.exerciseId) {
      return { kind: 'switch', round: next.setIndex || 1, totalRounds: next.setTotal || step.setTotal || 1 };
    }
  }
  if (sameBlock && next.exerciseId === step.exerciseId) {
    return { kind: 'round', round: next.setIndex || 1, totalRounds: next.setTotal || step.setTotal || 1 };
  }
  return { kind: 'block', round: next.setIndex || 1, totalRounds: next.setTotal || 1 };
}

// nextPreview 해석 (core 5.9 우선, 없으면 next + exercisesById로 폴백)
function resolveNextPreview(state, next, exercisesById) {
  if (state.nextPreview && typeof state.nextPreview === 'object') {
    return state.nextPreview;
  }
  if (!next) return null;
  const nextEx = exercisesById?.[next.exerciseId];
  if (!nextEx) return null;
  const loadType = nextEx?.load?.type || 'bodyweight';
  let weightLabel = null;
  if (next.weightKg != null) {
    if (loadType.includes('dumbbell')) weightLabel = '한 손';
    else if (loadType === 'plate' || loadType === 'ball' || loadType === 'yogaball') weightLabel = '무게';
  }
  return {
    exerciseId: next.exerciseId,
    name: nextEx.name || next.exerciseId,
    shortName: nextEx.shortName || '',
    gifUrl: nextEx.media?.gifUrl || null,
    posterUrl: nextEx.media?.posterUrl || null,
    mode: next.mode,
    reps: next.reps || null,
    durationSec: next.durationSec || null,
    perSide: Boolean(next.perSide),
    weightKg: next.weightKg ?? null,
    weightLabel
  };
}

// 다음 운동 카드용 썸네일 (preview 객체 직접 지원)
function createPreviewThumb(preview, className) {
  const box = document.createElement('div');
  box.className = className;
  const fallbackText = (preview?.name || '운').trim().charAt(0);
  const src = preview?.posterUrl || preview?.gifUrl;
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = preview?.name || '';
    img.onerror = () => {
      box.textContent = fallbackText;
    };
    box.appendChild(img);
  } else {
    box.textContent = fallbackText;
  }
  return box;
}

// GIF 확대 + 자세 보기 라이트박스 닫기
function closeGifLightbox() {
  document.getElementById('ht-gif-lightbox-modal')?.remove();
}

// GIF 누르면 확대 + 자세 안내 라이트박스 열기
function openGifLightbox({ ex, supersetCtx, dayNum }) {
  closeGifLightbox();
  const root = document.getElementById('app-container') || document.body;

  const modal = document.createElement('div');
  modal.id = 'ht-gif-lightbox-modal';
  modal.className = 'gif-modal-backdrop';
  modal.dataset.day = String(dayNum);
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', `${ex?.name || '운동'} 자세 보기`);

  const panel = document.createElement('div');
  panel.className = 'gif-modal-panel';

  const header = document.createElement('div');
  header.className = 'gif-modal-header';

  const titleEl = document.createElement('h2');
  titleEl.className = 'gif-modal-title';
  titleEl.textContent = ex?.name || '자세 보기';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-icon';
  closeBtn.setAttribute('aria-label', '닫기');
  closeBtn.appendChild(createSvgIcon('close'));
  closeBtn.addEventListener('click', closeGifLightbox);

  header.append(titleEl, closeBtn);
  panel.appendChild(header);

  const playerWrap = document.createElement('div');
  playerWrap.className = 'gif-modal-player';
  playerWrap.appendChild(
    createGifPlayer({
      gifUrl: ex?.media?.gifUrl,
      posterUrl: ex?.media?.posterUrl,
      alt: ex?.media?.alt || ex?.name,
      exerciseName: ex?.name
    })
  );
  panel.appendChild(playerWrap);

  const cuesWrap = document.createElement('div');
  cuesWrap.className = 'gif-modal-cues';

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
      cuesWrap.appendChild(noteEl);
    }
  }

  if (ex?.phaseCues) {
    const phases = [
      ['시작', ex.phaseCues.start],
      ['수축·이완', ex.phaseCues.active],
      ['최대 범위', ex.phaseCues.peak],
      ['복귀', ex.phaseCues.return]
    ];
    phases.forEach(([label, desc]) => {
      if (!desc) return;
      const item = document.createElement('div');
      item.className = 'cue-item';
      const phaseEl = document.createElement('span');
      phaseEl.className = 'cue-phase';
      phaseEl.textContent = label;
      const descEl = document.createElement('span');
      descEl.textContent = desc;
      item.append(phaseEl, descEl);
      cuesWrap.appendChild(item);
    });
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
    cuesWrap.appendChild(progBlock);
  }

  if (ex) {
    cuesWrap.appendChild(createVideoLink(ex, 'btn-secondary btn-secondary-compact'));
  }

  panel.appendChild(cuesWrap);
  modal.appendChild(panel);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeGifLightbox();
  });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeGifLightbox();
      document.removeEventListener('keydown', onKeyDown);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  root.appendChild(modal);
}

// 숫자 변경 시 짧은 반응 효과 (120ms)
function flashNumericChange(el) {
  if (!el) return;
  el.classList.remove('num-tick');
  void el.offsetWidth;
  el.classList.add('num-tick');
}

// ---------------------------------------------------------------------
// 2. 실행 & 휴식 화면 (#/run)
// ---------------------------------------------------------------------
export function renderRunView(container, {
  core,
  data,
  session,
  elapsedMs,
  isPaused,
  restTotalMs,
  onTogglePause,
  onGoHome,
  onGoDone,
  onUndoSet,
  onRestartWorkout,
  onCancelWorkout
}) {
  closeGifLightbox();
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
  const paused = typeof session.isPaused === 'function' ? session.isPaused() : Boolean(isPaused);
  const canBack = typeof session.canGoBack === 'function'
    ? session.canGoBack()
    : (typeof session.canUndo === 'function' && session.canUndo());
  const preview = resolveNextPreview(state, next, data.exercisesById);

  const appRoot = document.getElementById('app-container');
  if (appRoot) appRoot.dataset.day = String(dayNum);

  const layout = document.createElement('div');
  layout.className = 'run-layout'
    + (step.mode === 'time' ? ' is-time-mode' : '')
    + (phase === 'rest' ? ' is-rest-phase' : '');
  layout.dataset.day = String(dayNum);

  // ⋯ 메뉴 시트 (처음부터·운동 취소는 여기서만, 기존 확인 절차 유지)
  const openMenu = () => {
    openRunMenuSheet({
      isPaused: paused,
      canSkipStep: phase !== 'rest',
      onTogglePause,
      onSkipStep: () => {
        if (typeof session.skipStep === 'function') session.skipStep();
        else session.skipRest();
      },
      onFinishEarly: onGoDone,
      canUndo: canBack,
      onUndo: onUndoSet,
      setCount: typeof session.completedSets === 'function' ? session.completedSets().length : 0,
      onRestart: onRestartWorkout,
      onCancel: onCancelWorkout
    });
  };

  // 공통 '← 이전 단계' 작은 글자 버튼 (처음부터·운동 취소는 노출 금지)
  const createPrevStepButton = () => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-text run-prev-btn';
    btn.textContent = '← 이전 단계';
    btn.disabled = !canBack;
    btn.addEventListener('click', () => onUndoSet && onUndoSet());
    return btn;
  };

  // 일시정지 상태 배지 (session.isPaused() 기반, 홈→이어하기 후에도 일치)
  const createPausedPill = () => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'run-paused-pill';
    pill.textContent = '일시정지됨 · 탭하여 재개';
    pill.addEventListener('click', () => onTogglePause && onTogglePause());
    return pill;
  };

  // ===================================================================
  // [휴식 상태: phase === 'rest']
  // ===================================================================
  if (phase === 'rest') {
    const restInfo = resolveRestInfo(state, step, next, supersetCtx);

    const topbar = document.createElement('div');
    topbar.className = 'run-topbar';

    const left = document.createElement('div');
    left.className = 'run-topbar-left';

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'btn-icon';
    homeBtn.setAttribute('aria-label', '홈으로');
    homeBtn.appendChild(createSvgIcon('back'));
    homeBtn.addEventListener('click', onGoHome);

    const routineTitle = document.createElement('span');
    routineTitle.className = 'run-topbar-title';
    routineTitle.textContent = routine ? routine.name : '휴식';

    left.append(homeBtn, routineTitle);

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

    const body = document.createElement('div');
    body.className = 'rest-body';

    // 상단 보조 줄: 이전 단계 + 일시정지 배지
    const topSub = document.createElement('div');
    topSub.className = 'rest-sub-row';
    topSub.appendChild(createPrevStepButton());
    if (paused) topSub.appendChild(createPausedPill());
    body.appendChild(topSub);

    // 휴식 종류 큰 제목 (restInfo.kind)
    if (restInfo.kind !== 'end') {
      const kindGroup = document.createElement('div');
      kindGroup.className = 'rest-kind-group';

      const kindTitle = document.createElement('h1');
      kindTitle.className = 'rest-kind-title';
      if (restInfo.kind === 'switch') {
        kindTitle.textContent = '동작 전환';
      } else if (restInfo.kind === 'round') {
        kindTitle.textContent = '라운드 휴식';
      } else {
        kindTitle.textContent = '다음 운동 준비';
      }
      kindGroup.appendChild(kindTitle);

      if (restInfo.kind === 'round' && restInfo.totalRounds) {
        const doneRounds = Math.max(1, restInfo.round ? restInfo.round - 1 : (step.setIndex || 1));
        const roundSub = document.createElement('p');
        roundSub.className = 'rest-round-sub';
        roundSub.textContent = `${doneRounds}바퀴 완료 / 총 ${restInfo.totalRounds}바퀴`;
        kindGroup.appendChild(roundSub);
      }

      body.appendChild(kindGroup);
    }

    // 큰 카운트다운 (--n-timer 128px) + 아래 얇은 진행 막대(원판 색)
    const timerBlock = document.createElement('div');
    timerBlock.className = 'rest-timer-block';

    const timerEl = document.createElement('div');
    timerEl.id = 'live-timer-text';
    timerEl.className = paused ? 'rest-timer-num is-paused' : 'rest-timer-num';
    timerEl.textContent = formatTimerShort(remainingMs);
    timerBlock.appendChild(timerEl);

    const barTrack = document.createElement('div');
    barTrack.className = 'rest-progress-track';
    const barFill = document.createElement('div');
    barFill.id = 'rest-progress-fill';
    barFill.className = 'rest-progress-fill';
    const ratio = restTotalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / restTotalMs) * 100)) : 0;
    barFill.style.width = `${ratio}%`;
    barTrack.appendChild(barFill);
    timerBlock.appendChild(barTrack);

    body.appendChild(timerBlock);

    // 다음 운동 카드 (nextPreview 기반: 썸네일·이름·'한 손 7kg'·'10–12회')
    if (preview) {
      const nextCard = document.createElement('section');
      nextCard.className = 'rest-next-card';
      nextCard.setAttribute('aria-label', '다음 운동');

      nextCard.appendChild(createPreviewThumb(preview, 'rest-next-thumb'));

      const nextInfo = document.createElement('div');
      nextInfo.className = 'rest-next-info';

      const cap = document.createElement('span');
      cap.className = 'rest-next-caption';
      cap.textContent = '다음 운동';

      const nm = document.createElement('span');
      nm.className = 'rest-next-name';
      nm.textContent = preview.name;

      const metaRow = document.createElement('div');
      metaRow.className = 'rest-next-meta';

      // 5.9 규칙: weightKg가 null이면 숫자와 라벨을 함께 숨김
      if (preview.weightKg != null) {
        const weightBadge = document.createElement('span');
        weightBadge.className = 'rest-next-weight';
        weightBadge.textContent = preview.weightLabel
          ? `${preview.weightLabel} ${preview.weightKg}kg`
          : `${preview.weightKg}kg`;
        metaRow.appendChild(weightBadge);
      }

      const targetBadge = document.createElement('span');
      targetBadge.className = 'rest-next-target';
      if (preview.mode === 'time') {
        const dur = formatDurationKo(preview.durationSec || 30);
        targetBadge.textContent = preview.perSide ? `좌우 각 ${dur}` : dur;
      } else {
        const repsStr = formatRepsRange(preview.reps);
        targetBadge.textContent = preview.perSide ? `${repsStr}회 · 좌우 각각` : `${repsStr}회`;
      }
      metaRow.appendChild(targetBadge);

      nextInfo.append(cap, nm, metaRow);
      nextCard.appendChild(nextInfo);
      body.appendChild(nextCard);
    }

    // 하단 엄지 영역: [+15초](보조) · [바로 넘어가기](주) 64px
    const sticky = document.createElement('div');
    sticky.className = 'sticky-bottom-bar';

    const actions = document.createElement('div');
    actions.className = 'rest-actions';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn-secondary rest-btn-add';
    addBtn.textContent = '+15초';
    addBtn.addEventListener('click', () => session.addRest(15));

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn-primary rest-btn-skip';
    skipBtn.textContent = '바로 넘어가기';
    skipBtn.addEventListener('click', () => session.skipRest());

    actions.append(addBtn, skipBtn);
    sticky.appendChild(actions);

    layout.append(topbar, body, sticky);
    container.appendChild(layout);
    return;
  }

  // ===================================================================
  // [운동 실행 상태: phase === 'ready' 또는 'work']
  // ===================================================================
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

  // 2px 전체 루틴 진행바
  const progressTrack = document.createElement('div');
  progressTrack.className = 'run-progress-track';
  const progressFill = document.createElement('div');
  progressFill.className = 'run-progress-fill';
  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  progressFill.style.width = `${pct}%`;
  progressTrack.appendChild(progressFill);

  const body = document.createElement('div');
  body.className = 'run-body';

  // 1) GIF 라이트박스 (최대 --gif-max-h 34vh, 원본 비율, 누르면 확대+자세 보기)
  const gifWrap = document.createElement('div');
  gifWrap.className = 'run-gif-stage';

  const gifPlayer = createGifPlayer({
    gifUrl: ex?.media?.gifUrl,
    posterUrl: ex?.media?.posterUrl,
    alt: ex?.media?.alt || ex?.name,
    exerciseName: ex?.name
  });
  gifPlayer.setAttribute('aria-label', `${ex?.name || '운동'} 자세 크게 보기`);

  // 캡처 단계에서 클릭·키보드 가로채기 → 확대 라이트박스 열기
  const handleOpenLightbox = (e) => {
    e.stopImmediatePropagation();
    e.preventDefault();
    openGifLightbox({ ex, supersetCtx, dayNum });
  };
  gifPlayer.addEventListener('click', handleOpenLightbox, true);
  gifPlayer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleOpenLightbox(e);
    }
  }, true);

  gifWrap.appendChild(gifPlayer);
  body.appendChild(gifWrap);

  // 2) 이름 위 작은 '← 이전 단계' 버튼 + (일시정지 시 배지)
  const headerGroup = document.createElement('div');
  headerGroup.className = 'exercise-header-group';

  const prevRow = document.createElement('div');
  prevRow.className = 'run-prev-row';
  prevRow.appendChild(createPrevStepButton());
  if (paused) prevRow.appendChild(createPausedPill());
  headerGroup.appendChild(prevRow);

  // 3) 이름 (2줄까지) + '통증' 칩 (48px 높이)
  const titleRow = document.createElement('div');
  titleRow.className = 'exercise-title-row';

  const titleMain = document.createElement('div');
  titleMain.className = 'exercise-title-main';

  const exTitle = document.createElement('h1');
  exTitle.className = 'exercise-title';
  exTitle.textContent = ex ? ex.name : step.exerciseId;
  titleMain.appendChild(exTitle);

  if (step.label) {
    const badge = document.createElement('span');
    badge.className = 'exercise-label-badge';
    badge.textContent = step.label;
    titleMain.appendChild(badge);
  }

  const painChip = document.createElement('button');
  painChip.type = 'button';
  painChip.className = 'pain-chip';
  painChip.textContent = '통증';
  painChip.setAttribute('aria-label', '통증 대처 및 대체 동작 보기');
  painChip.addEventListener('click', () => {
    openPainSheet({
      exercise: ex,
      exercisesById: data.exercisesById,
      onSwap: (altId) => session.swapExercise(altId)
    });
  });

  titleRow.append(titleMain, painChip);
  headerGroup.appendChild(titleRow);
  body.appendChild(headerGroup);

  // 4) 진행 표시 한 번만 ('슈퍼세트 2 / 4바퀴' 또는 '2 / 4 세트')
  body.appendChild(createRunProgressRow(step, supersetCtx));

  // 5) 세트 카드 하나 (횟수형 / 시간형 통합 카드)
  let curWeight = null;
  let curReps = step.reps ? step.reps[1] : 12;

  const setCard = document.createElement('section');
  setCard.className = 'set-card';

  if (step.mode === 'time') {
    const totalSec = step.perSide ? (step.durationSec || 30) * 2 : (step.durationSec || 30);
    const displayMs = phase === 'work' ? remainingMs : totalSec * 1000;

    const timerRow = document.createElement('div');
    timerRow.className = 'set-card-timer-row';

    const timerEl = document.createElement('div');
    timerEl.id = 'live-timer-text';
    timerEl.className = paused ? 'set-card-time-num is-paused' : 'set-card-time-num';
    timerEl.textContent = formatTimerShort(displayMs);
    timerRow.appendChild(timerEl);
    setCard.appendChild(timerRow);

    const cap = document.createElement('div');
    cap.className = 'set-card-caption';
    cap.textContent = `목표 ${step.perSide ? '좌우 각 ' : ''}${formatDurationKo(step.durationSec || 30)}`;
    setCard.appendChild(cap);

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

      setCard.append(sideLabel, switchBanner);
    }
  } else {
    const loadType = ex?.load?.type || 'bodyweight';
    const isDumbbell = loadType.includes('dumbbell');
    const isPlate = loadType === 'plate';
    const isBall = loadType === 'ball' || loadType === 'yogaball';
    const weightSteps = isDumbbell ? [5, 7, 10] : isPlate ? [5, 10, 20] : [];

    if (weightSteps.length > 0) {
      curWeight = weightSteps.includes(step.weightKg) ? step.weightKg : weightSteps[0];
    } else if (isBall && step.weightKg != null) {
      curWeight = step.weightKg;
    }

    const mkRoundBtn = (label, text, cls, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.setAttribute('aria-label', label);
      b.textContent = text;
      b.addEventListener('click', fn);
      return b;
    };

    // 위 줄: 횟수(--n-reps 88px) ± 64px 원 버튼
    const repsRow = document.createElement('div');
    repsRow.className = 'set-card-reps-row';

    const valWrap = document.createElement('div');
    valWrap.className = 'set-card-reps-val';

    const numEl = document.createElement('span');
    numEl.className = 'set-card-reps-num';
    numEl.textContent = String(curReps);

    const unitEl = document.createElement('span');
    unitEl.className = 'set-card-reps-unit';
    unitEl.textContent = '회';

    valWrap.append(numEl, unitEl);

    const repsDecBtn = mkRoundBtn('횟수 줄이기', '−', 'set-round-btn', () => {
      if (curReps <= 1) return;
      curReps -= 1;
      numEl.textContent = String(curReps);
      repsDecBtn.disabled = curReps <= 1;
      flashNumericChange(numEl);
    });
    repsDecBtn.disabled = curReps <= 1;

    const repsIncBtn = mkRoundBtn('횟수 늘리기', '+', 'set-round-btn', () => {
      curReps += 1;
      numEl.textContent = String(curReps);
      repsDecBtn.disabled = curReps <= 1;
      flashNumericChange(numEl);
    });

    repsRow.append(repsDecBtn, valWrap, repsIncBtn);
    setCard.appendChild(repsRow);

    const cap = document.createElement('div');
    cap.className = 'set-card-caption';
    cap.textContent = `목표 ${formatRepsRange(step.reps)}회${step.perSide ? ' · 좌우 각각' : ''}`;
    setCard.appendChild(cap);

    // 아래 줄: 무게(--n-weight 40px) ±, 앞 라벨 '한 손'/'무게' (밴드·맨몸·무게 없음은 숨김)
    if (curWeight !== null) {
      const wRow = document.createElement('div');
      wRow.className = 'set-card-weight-row';

      const wLabel = document.createElement('span');
      wLabel.className = 'set-card-weight-label';
      wLabel.textContent = isDumbbell ? '한 손' : '무게';

      const wValWrap = document.createElement('div');
      wValWrap.className = 'set-card-weight-val';

      const wNum = document.createElement('span');
      wNum.className = 'set-card-weight-num';
      wNum.textContent = String(curWeight);

      const wUnit = document.createElement('span');
      wUnit.className = 'set-card-weight-unit';
      wUnit.textContent = 'kg';

      wValWrap.append(wNum, wUnit);

      if (weightSteps.length > 0) {
        const wControls = document.createElement('div');
        wControls.className = 'set-card-weight-controls';

        const updateWeight = (dir) => {
          const idx = weightSteps.indexOf(curWeight);
          const nextIdx = Math.max(0, Math.min(weightSteps.length - 1, idx + dir));
          if (nextIdx === idx) return;
          curWeight = weightSteps[nextIdx];
          wNum.textContent = String(curWeight);
          wDecBtn.disabled = curWeight === weightSteps[0];
          wIncBtn.disabled = curWeight === weightSteps[weightSteps.length - 1];
          flashNumericChange(wNum);
        };

        const wDecBtn = mkRoundBtn('무게 줄이기', '−', 'set-round-btn set-round-btn-sm', () => updateWeight(-1));
        const wIncBtn = mkRoundBtn('무게 늘리기', '+', 'set-round-btn set-round-btn-sm', () => updateWeight(1));
        wDecBtn.disabled = curWeight === weightSteps[0];
        wIncBtn.disabled = curWeight === weightSteps[weightSteps.length - 1];

        wControls.append(wDecBtn, wValWrap, wIncBtn);
        wRow.append(wLabel, wControls);
      } else {
        wRow.append(wLabel, wValWrap);
      }

      setCard.appendChild(wRow);
    }
  }

  body.appendChild(setCard);

  // 6) 다음 동작 한 줄: '다음 · 엎드려 로우' (shortName 우선)
  if (preview) {
    const nextLine = document.createElement('div');
    nextLine.className = 'run-next-line';
    const nextDisplay = getShortDisplayName(preview, preview.exerciseId);
    nextLine.textContent = `다음 · ${nextDisplay}`;
    body.appendChild(nextLine);
  }

  // 하단 고정 주 버튼 (엄지 영역 64px)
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
