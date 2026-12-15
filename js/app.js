// HT2 앱 엔트리 및 해시 라우터 (v2.2 + T16-G 시작 가드)
import {
  renderHomeView,
  renderCalendarView,
  renderRunView,
  renderDoneView,
  renderHistoryView
} from './ui/views.js';
import { formatTimerShort, formatElapsed } from './ui/components.js';
import { renderExerciseListView, renderExerciseDetailView } from './ui/library.js';
import { renderGoalsView } from './ui/goals.js';
import { renderPlanView } from './ui/plan.js';

let core = null;
let data = null;
let activeSession = null;
let elapsedTimerId = null;
let sessionStartMs = 0;
let elapsedMs = 0;
let isPaused = false;
let restTotalMs = 0;
let audioCtx = null;
let toastTimerId = null;

// 실제 코어 모듈 로드 (_mock.js로 대체하지 않음)
async function loadCoreModule() {
  return await import('./core/index.js');
}

function showToast(message, durationMs = 3000) {
  const appRoot = document.getElementById('app-container') || document.body;
  let toastEl = document.getElementById('app-toast');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'app-toast';
    toastEl.className = 'app-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    appRoot.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('show');
  if (toastTimerId) clearTimeout(toastTimerId);
  toastTimerId = setTimeout(() => {
    toastEl.classList.remove('show');
    toastTimerId = null;
  }, durationMs);
}

function playBeep() {
  try {
    const settings = core?.getSettings ? core.getSettings() : { sound: true, vibrate: true };
    if (settings.vibrate && navigator.vibrate) {
      navigator.vibrate(60);
    }
    if (!settings.sound) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.09);
  } catch (_) {
    // 오디오 자동재생 제한 시 무시
  }
}

// 새로고침·앱 재실행 뒤 이어하기: 걸린 시간을 0이 아니라 운동 시작 시각부터 다시 계산한다(사용자 요청, 2026-12-13).
function syncElapsedFromSession() {
  if (sessionStartMs || !activeSession) return;
  const startedMs = Date.parse(activeSession.startedAt || '');
  if (Number.isFinite(startedMs) && startedMs <= Date.now()) {
    sessionStartMs = startedMs;
    elapsedMs = Date.now() - startedMs;
  }
}

function startElapsedTicker() {
  stopElapsedTicker();
  if (!sessionStartMs) sessionStartMs = Date.now() - elapsedMs;
  elapsedTimerId = setInterval(() => {
    if (isPaused) return;
    elapsedMs = Date.now() - sessionStartMs;
    const el = document.getElementById('run-elapsed-text');
    if (el) el.textContent = formatElapsed(elapsedMs);
  }, 1000);
}

function stopElapsedTicker() {
  if (elapsedTimerId) {
    clearInterval(elapsedTimerId);
    elapsedTimerId = null;
  }
}

function parseHash() {
  const raw = (window.location.hash || '#/home').replace(/^#/, '');
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart || '/home';
  const params = new URLSearchParams(queryPart || '');
  return { path, params };
}

function updateNavBar(path) {
  const navBar = document.getElementById('nav-bar');
  if (!navBar) return;
  const hideNav = path === '/run' || path === '/done';
  navBar.style.display = hideNav ? 'none' : '';
  const items = navBar.querySelectorAll('.nav-item');
  items.forEach((el) => {
    const target = el.dataset.route;
    const isActive = path === target || (path === '' && target === '/home')
      || (path === '/exercise' && target === '/exercises');
    el.classList.toggle('active', isActive);
    if (isActive) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function bindSessionEvents(session) {
  let prevSide = null;
  let bannerTimer = null;

  session.on('change', () => {
    const st = session.current();
    if (st?.phase === 'rest') {
      restTotalMs = st.remainingMs || 0;
    }
    prevSide = null;
    if (parseHash().path === '/run') {
      renderCurrentRoute();
    }
  });

  session.on('tick', () => {
    const st = session.current();
    if (!st) return;
    const timerEl = document.getElementById('live-timer-text');
    if (timerEl) {
      timerEl.textContent = formatTimerShort(st.remainingMs);
    }
    if (st.phase === 'rest' && restTotalMs > 0) {
      const fill = document.getElementById('rest-progress-fill');
      if (fill) {
        const ratio = Math.max(0, Math.min(100, (st.remainingMs / restTotalMs) * 100));
        fill.style.width = `${ratio}%`;
      }
    }
    if (st.phase === 'work' && st.step?.perSide) {
      const halfMs = (st.step.durationSec || 0) * 1000;
      const curSide = st.remainingMs <= halfMs ? '오른쪽' : '왼쪽';
      const lbl = document.getElementById('side-direction-label');
      if (lbl) lbl.textContent = curSide;
      if (prevSide === '왼쪽' && curSide === '오른쪽') {
        playBeep();
        const banner = document.getElementById('side-switch-banner');
        if (banner) {
          banner.classList.add('show');
          if (bannerTimer) clearTimeout(bannerTimer);
          bannerTimer = setTimeout(() => banner.classList.remove('show'), 2500);
        }
      }
      prevSide = curSide;
    }
  });

  session.on('beep', playBeep);

  session.on('done', () => {
    stopElapsedTicker();
    window.location.hash = '#/done';
  });
}

function getCompletedSetCount(activeMeta) {
  if (Array.isArray(activeMeta?.sets)) return activeMeta.sets.length;
  if (Array.isArray(activeMeta?.completedSets)) return activeMeta.completedSets.length;
  if (typeof activeMeta?.completedCount === 'number') return activeMeta.completedCount;
  if (activeSession) {
    try {
      const cur = activeSession.current?.();
      if (typeof cur?.progress?.done === 'number') return cur.progress.done;
    } catch (_) {
      // 무시
    }
  }
  if (typeof activeMeta?.stepIndex === 'number') return activeMeta.stepIndex;
  return 0;
}

async function discardCurrentActive() {
  stopElapsedTicker();
  if (activeSession && typeof activeSession.pause === 'function') {
    try {
      activeSession.pause();
    } catch (_) {
      // 무시
    }
  }

  if (typeof core.discardActive === 'function') {
    await core.discardActive();
  } else if (activeSession && typeof activeSession.abandon === 'function') {
    activeSession.abandon();
  } else if (typeof core.resumeSession === 'function') {
    const s = await core.resumeSession();
    s?.abandon?.();
  }

  activeSession = null;
  elapsedMs = 0;
  sessionStartMs = 0;
  isPaused = false;
  restTotalMs = 0;
}

async function startNewSession(routineId) {
  try {
    activeSession = await core.startSession(routineId);
    elapsedMs = 0;
    sessionStartMs = Date.now();
    isPaused = false;
    restTotalMs = 0;
    bindSessionEvents(activeSession);
    startElapsedTicker();
    window.location.hash = '#/run';
  } catch (err) {
    console.error('운동 시작 실패:', err);
    showToast('운동을 시작하지 못했어요. 다시 눌러 주세요.');
  }
}

function openStartGuardSheet({ activeRoutine, doneSets, nextRoutine, onResumeActive, onDiscardAndStart }) {
  const appRoot = document.getElementById('app-container') || document.body;

  // 이미 열려 있는 가드 시트가 있으면 제거
  const existingBackdrop = document.getElementById('start-guard-backdrop');
  const existingPanel = document.getElementById('start-guard-panel');
  if (existingBackdrop) existingBackdrop.remove();
  if (existingPanel) existingPanel.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'start-guard-backdrop';
  backdrop.className = 'sheet-backdrop';

  const panel = document.createElement('div');
  panel.id = 'start-guard-panel';
  panel.className = 'sheet-panel pain-sheet';
  panel.dataset.day = String(activeRoutine?.day || 1);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '진행 중인 운동이 있어요');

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
  title.textContent = '진행 중인 운동이 있어요';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-text';
  closeBtn.textContent = '닫기';
  closeBtn.addEventListener('click', closeSheet);

  header.append(title, closeBtn);

  const bodyText = document.createElement('p');
  bodyText.className = 'start-guard-body';
  const activeName = activeRoutine?.name || '진행 중인 운동';
  bodyText.textContent = `${activeName} · ${doneSets}세트 완료`;

  const actions = document.createElement('div');
  actions.className = 'start-guard-actions';

  const resumeBtn = document.createElement('button');
  resumeBtn.type = 'button';
  resumeBtn.className = 'btn-primary';
  resumeBtn.textContent = '이어서 하기';
  resumeBtn.addEventListener('click', () => {
    closeSheet();
    onResumeActive();
  });

  const discardBtn = document.createElement('button');
  discardBtn.type = 'button';
  discardBtn.className = 'btn-text btn-text-warn start-guard-discard';
  const nextName = nextRoutine?.name || '새 운동';
  discardBtn.textContent = `버리고 ${nextName} 시작`;
  discardBtn.addEventListener('click', () => {
    closeSheet();
    onDiscardAndStart();
  });

  actions.append(resumeBtn, discardBtn);
  panel.append(header, bodyText, actions);
  appRoot.append(backdrop, panel);

  requestAnimationFrame(() => {
    panel.classList.add('open');
  });
}

async function handleStartRoutine(routineId) {
  if (!core) return;

  const activeMeta = typeof core.getActive === 'function' ? core.getActive() : null;
  if (activeMeta) {
    // 같은 루틴의 시작 버튼이면 묻지 않고 바로 이어서 하기
    if (activeMeta.routineId === routineId) {
      await handleResume();
      return;
    }

    const activeRoutine = data?.routines?.find((r) => r.id === activeMeta.routineId) || null;
    const nextRoutine = data?.routines?.find((r) => r.id === routineId) || null;
    const doneSets = getCompletedSetCount(activeMeta);

    openStartGuardSheet({
      activeRoutine,
      doneSets,
      nextRoutine,
      onResumeActive: () => {
        handleResume();
      },
      onDiscardAndStart: async () => {
        try {
          await discardCurrentActive();
          await startNewSession(routineId);
        } catch (err) {
          console.error('기존 운동 종료 및 새 운동 시작 실패:', err);
          showToast('운동을 시작하지 못했어요. 다시 눌러 주세요.');
        }
      }
    });
    return;
  }

  await startNewSession(routineId);
}

// v2.4(Claude): 되돌리기 · 처음부터 다시 · 운동 취소 · 모든 기록 초기화
function handleUndoSet() {
  if (!activeSession) return;
  const ok = typeof activeSession.goBack === 'function' ? activeSession.goBack() : !!activeSession.undoLastSet?.();
  if (ok) {
    isPaused = false;
    showToast('이전 단계로 돌아갔어요');
    renderCurrentRoute();
  }
}

async function handleRestartWorkout() {
  const routineId = activeSession ? (core.getActive?.()?.routineId) : null;
  stopElapsedTicker();
  await discardCurrentActive();
  if (routineId) {
    await startNewSession(routineId);
    renderCurrentRoute();
    showToast('처음부터 다시 시작해요');
  } else {
    window.location.hash = '#/home';
  }
}

async function handleCancelWorkout() {
  stopElapsedTicker();
  await discardCurrentActive();
  showToast('운동을 취소했어요');
  window.location.hash = '#/home';
  renderCurrentRoute();
}

async function handleResetAll() {
  stopElapsedTicker();
  await discardCurrentActive();
  core.clearAllRecords?.();
  showToast('모든 기록을 지웠어요');
  renderCurrentRoute();
}

async function handleResume() {
  try {
    if (!activeSession && core?.resumeSession) {
      const resumed = await core.resumeSession();
      if (resumed && resumed.current?.()) {
        activeSession = resumed;
        bindSessionEvents(activeSession);
      } else {
        activeSession = null;
      }
    }
    if (activeSession) {
      // 홈트-12(B6): 화면의 일시정지 표시를 실제 세션 상태에 맞춘다.
      isPaused = typeof activeSession.isPaused === 'function' ? activeSession.isPaused() : false;
      syncElapsedFromSession();
      startElapsedTicker();
      window.location.hash = '#/run';
    } else {
      showToast('운동을 시작하지 못했어요. 다시 눌러 주세요.');
      renderCurrentRoute();
    }
  } catch (err) {
    console.error('운동 이어하기 실패:', err);
    activeSession = null;
    showToast('운동을 시작하지 못했어요. 다시 눌러 주세요.');
    renderCurrentRoute();
  }
}

function handleTogglePause() {
  if (!activeSession) return;
  isPaused = !isPaused;
  if (isPaused) {
    activeSession.pause();
  } else {
    sessionStartMs = Date.now() - elapsedMs;
    activeSession.resume();
  }
  renderCurrentRoute();
}

function renderCurrentRoute() {
  const container = document.getElementById('view-container');
  if (!container || !core || !data) return;

  const { path, params } = parseHash();
  updateNavBar(path);

  // v2.6 동작 사전 (사용자 요청 예외, Claude)
  if (path === '/exercises') {
    renderExerciseListView(container, { data });
    window.scrollTo(0, 0);
    return;
  }

  // v2.16 12주 계획 페이지 (사용자 요청 예외, Claude)
  if (path === '/plan') {
    renderPlanView(container, { core, data });
    window.scrollTo(0, 0);
    return;
  }

  // v2.10 목표 페이지 (사용자 요청 예외, Claude)
  if (path === '/goals') {
    renderGoalsView(container, { core, data });
    window.scrollTo(0, 0);
    return;
  }

  if (path === '/exercise') {
    renderExerciseDetailView(container, {
      data,
      exerciseId: params.get('id'),
      onBack: () => {
        if (window.history.length > 1) window.history.back();
        else window.location.hash = '#/exercises';
      }
    });
    window.scrollTo(0, 0);
    return;
  }

  if (path === '/calendar') {
    renderCalendarView(container, {
      core,
      data,
      onGoHome: () => {
        window.location.hash = '#/home';
      },
      onOpenHistory: (recordId) => {
        window.location.hash = recordId
          ? `#/history?id=${encodeURIComponent(recordId)}`
          : '#/history';
      }
    });
    return;
  }

  if (path === '/history') {
    const focusRecordId = params.get('id') || null;
    renderHistoryView(container, {
      core,
      data,
      focusRecordId,
      onStartFirst: () => {
        const first = data.routines.find((r) => r.day === 1) || data.routines[0];
        if (first) handleStartRoutine(first.id);
      },
      onResetAll: handleResetAll
    });
    return;
  }

  if (path === '/run') {
    if (!activeSession) {
      window.location.hash = '#/home';
      return;
    }
    renderRunView(container, {
      core,
      data,
      session: activeSession,
      elapsedMs,
      isPaused,
      restTotalMs,
      onTogglePause: handleTogglePause,
      onGoHome: () => {
        window.location.hash = '#/home';
      },
      onGoDone: () => {
        stopElapsedTicker();
        window.location.hash = '#/done';
      },
      onUndoSet: handleUndoSet,
      onRestartWorkout: handleRestartWorkout,
      onCancelWorkout: handleCancelWorkout
    });
    return;
  }

  if (path === '/done') {
    if (!activeSession) {
      window.location.hash = '#/home';
      return;
    }
    renderDoneView(container, {
      data,
      session: activeSession,
      elapsedMs,
      onSaved: () => {
        activeSession = null;
        stopElapsedTicker();
        elapsedMs = 0;
        sessionStartMs = 0;
        window.location.hash = '#/home';
      }
    });
    return;
  }

  // 기본: #/home
  renderHomeView(container, {
    core,
    data,
    activeSession,
    onStartRoutine: handleStartRoutine,
    onResume: handleResume,
    onCancelWorkout: async () => {
      if (!activeSession && core.resumeSession) activeSession = await core.resumeSession();
      await handleCancelWorkout();
    }
  });
}

async function init() {
  core = await loadCoreModule();
  data = await core.loadData();

  if (core.getActive && core.getActive() && core.resumeSession) {
    try {
      const resumed = await core.resumeSession();
      if (resumed && resumed.current?.()) {
        activeSession = resumed;
        bindSessionEvents(activeSession);
        // 운동 화면에서 새로고침해도 걸린 시간·일시정지 표시가 이어지게 한다.
        isPaused = typeof activeSession.isPaused === 'function' ? activeSession.isPaused() : false;
        syncElapsedFromSession();
        startElapsedTicker();
      } else {
        activeSession = null;
      }
    } catch (err) {
      console.error('진행 중인 운동 복원 실패:', err);
      activeSession = null;
    }
  }

  window.addEventListener('hashchange', renderCurrentRoute);
  if (!window.location.hash) {
    window.location.hash = '#/home';
  } else {
    renderCurrentRoute();
  }
}

init();
