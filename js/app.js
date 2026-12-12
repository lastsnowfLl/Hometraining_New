// HT2 앱 엔트리 및 해시 라우터 (v2.2: #/calendar 추가)
import {
  renderHomeView,
  renderCalendarView,
  renderRunView,
  renderDoneView,
  renderHistoryView
} from './ui/views.js';
import { formatTimerShort, formatElapsed } from './ui/components.js';

let core = null;
let data = null;
let activeSession = null;
let elapsedTimerId = null;
let sessionStartMs = 0;
let elapsedMs = 0;
let isPaused = false;
let restTotalMs = 0;
let audioCtx = null;

// 코어 모듈 로드 (통합 환경에서는 ./core/index.js, 단독 실행 시 ./core/_mock.js)
async function loadCoreModule() {
  // 통합: 실제 코어만 쓴다. 실패 시 목업으로 바꾸면 기록이 저장되지 않는 것처럼 보이므로 오류를 그대로 낸다(Claude, T15 통합).
  return await import('./core/index.js');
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
    const isActive = path === target || (path === '' && target === '/home');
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

async function handleStartRoutine(routineId) {
  if (!core) return;
  activeSession = await core.startSession(routineId);
  elapsedMs = 0;
  sessionStartMs = Date.now();
  isPaused = false;
  restTotalMs = 0;
  bindSessionEvents(activeSession);
  startElapsedTicker();
  window.location.hash = '#/run';
}

async function handleResume() {
  if (!activeSession && core?.resumeSession) {
    activeSession = await core.resumeSession();
    if (activeSession) {
      bindSessionEvents(activeSession);
    }
  }
  if (activeSession) {
    isPaused = false;
    startElapsedTicker();
    window.location.hash = '#/run';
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
      }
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
      }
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
    onResume: handleResume
  });
}

async function init() {
  core = await loadCoreModule();
  data = await core.loadData();

  if (core.getActive && core.getActive() && core.resumeSession) {
    activeSession = await core.resumeSession();
    if (activeSession) bindSessionEvents(activeSession);
  }

  window.addEventListener('hashchange', renderCurrentRoute);
  if (!window.location.hash) {
    window.location.hash = '#/home';
  } else {
    renderCurrentRoute();
  }
}

init();
