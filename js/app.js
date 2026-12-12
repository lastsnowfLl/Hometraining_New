// 앱 엔트리 포인트 · 해시 라우팅 · Screen Wake Lock
// 통합 시 연결된 실제 코어 모듈 (수정 금지)
import * as core from './core/index.js';
import { playBeep, formatTimerShort, formatElapsed, closeSheet } from './ui/components.js';
import {
  renderHomeView,
  renderRunView,
  renderDoneView,
  renderHistoryView
} from './ui/views.js';

let appData = null;
let currentSession = null;
let sessionUnsubs = [];
let wakeLock = null;
let sessionStartedAtMs = Date.now();
let elapsedTimerId = null;
let isSessionPaused = false;
let currentRestTotalMs = 0;
let sideSwitchTriggeredKey = null;
let sideSwitchBannerTimer = null;

// Screen Wake Lock 요청 (운동 중 화면 꺼짐 방지)
async function requestWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch (_) {
    // 미지원 또는 권한 거부 시 무시
  }
}

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && location.hash === '#/run') {
    requestWakeLock();
  }
});

// 경과 시간 표시 타이머
function startElapsedClock() {
  stopElapsedClock();
  elapsedTimerId = setInterval(() => {
    if (isSessionPaused) return;
    const el = document.getElementById('run-elapsed-text');
    if (el) el.textContent = formatElapsed(Date.now() - sessionStartedAtMs);
  }, 1000);
}

function stopElapsedClock() {
  if (elapsedTimerId) {
    clearInterval(elapsedTimerId);
    elapsedTimerId = null;
  }
}

// 기존 세션 이벤트 구독 해제
function unbindSessionEvents() {
  sessionUnsubs.forEach((unsub) => {
    if (typeof unsub === 'function') unsub();
  });
  sessionUnsubs = [];
}

// 세션 이벤트 연결
function syncSideSwitchInitialState(cur) {
  if (sideSwitchBannerTimer) {
    clearTimeout(sideSwitchBannerTimer);
    sideSwitchBannerTimer = null;
  }
  if (cur?.phase === 'work' && cur.step?.mode === 'time' && cur.step?.perSide) {
    const halfMs = (cur.step.durationSec || 0) * 1000;
    const key = `${cur.step.index}:${cur.step.exerciseId}`;
    sideSwitchTriggeredKey = cur.remainingMs <= halfMs ? key : null;
  } else {
    sideSwitchTriggeredKey = null;
  }
}

function bindSessionEvents(session) {
  unbindSessionEvents();
  isSessionPaused = false;
  syncSideSwitchInitialState(session.current());

  const activeRaw = core.getActive();
  sessionStartedAtMs = activeRaw?.startedAt ? new Date(activeRaw.startedAt).getTime() : Date.now();

  const u1 = session.on('change', () => {
    const cur = session.current();
    syncSideSwitchInitialState(cur);
    if (cur?.phase === 'rest') {
      currentRestTotalMs = Math.max(cur.remainingMs || 0, (cur.step?.restAfterSec || 0) * 1000);
    }
    if (location.hash === '#/run') renderRoute();
  });

  const u2 = session.on('tick', () => {
    const cur = session.current();
    const timerEl = document.getElementById('live-timer-text');
    if (timerEl && cur) {
      timerEl.textContent = formatTimerShort(cur.remainingMs);
      if (cur.phase === 'rest' && cur.remainingMs <= 1000 && cur.remainingMs > 0) {
        timerEl.classList.toggle('flash');
      }
    }
    // 좌우 시간형 운동 중간 전환 안내 (T5-G)
    if (cur?.phase === 'work' && cur.step?.mode === 'time' && cur.step?.perSide) {
      const halfMs = (cur.step.durationSec || 0) * 1000;
      const key = `${cur.step.index}:${cur.step.exerciseId}`;
      const sideLabel = document.getElementById('side-direction-label');
      if (cur.remainingMs <= halfMs) {
        if (sideLabel) sideLabel.textContent = '오른쪽';
        if (sideSwitchTriggeredKey !== key && cur.remainingMs > 0) {
          sideSwitchTriggeredKey = key;
          playBeep(core.getSettings(), 200);
          const banner = document.getElementById('side-switch-banner');
          if (banner) {
            banner.classList.add('visible');
            if (sideSwitchBannerTimer) clearTimeout(sideSwitchBannerTimer);
            sideSwitchBannerTimer = setTimeout(() => {
              banner.classList.remove('visible');
              sideSwitchBannerTimer = null;
            }, 2000);
          }
        }
      } else if (sideLabel) {
        sideLabel.textContent = '왼쪽';
      }
    }
    const barFill = document.getElementById('rest-progress-fill');
    if (barFill && cur && cur.phase === 'rest') {
      if (cur.remainingMs > currentRestTotalMs) currentRestTotalMs = cur.remainingMs;
      const ratio = currentRestTotalMs > 0 ? Math.max(0, Math.min(100, (cur.remainingMs / currentRestTotalMs) * 100)) : 0;
      barFill.style.width = `${ratio}%`;
    }
  });

  const u3 = session.on('beep', () => {
    playBeep(core.getSettings());
  });

  const u4 = session.on('done', () => {
    releaseWakeLock();
    stopElapsedClock();
    location.hash = '#/done';
  });

  sessionUnsubs = [u1, u2, u3, u4].filter((fn) => typeof fn === 'function');
}

// 하단 탭바 활성화 상태 갱신
function updateNavBar(hash) {
  const navBar = document.getElementById('nav-bar');
  const isRunOrDone = hash === '#/run' || hash === '#/done';
  navBar.style.display = isRunOrDone ? 'none' : 'flex';

  document.getElementById('nav-home')?.classList.toggle('active', hash === '#/home');
  document.getElementById('nav-history')?.classList.toggle('active', hash === '#/history');
}

// 라우터
async function renderRoute() {
  closeSheet();
  const container = document.getElementById('view-container');
  const hash = location.hash || '#/home';
  updateNavBar(hash);

  if (hash === '#/run') {
    if (!currentSession) {
      currentSession = await core.resumeSession();
      if (currentSession) bindSessionEvents(currentSession);
    }
    if (!currentSession) {
      location.hash = '#/home';
      return;
    }
    const cur = currentSession.current();
    if (cur?.phase === 'rest' && currentRestTotalMs <= 0) {
      currentRestTotalMs = Math.max(cur.remainingMs || 0, (cur.step?.restAfterSec || 0) * 1000);
    }
    requestWakeLock();
    startElapsedClock();
    renderRunView(container, {
      core,
      data: appData,
      session: currentSession,
      elapsedMs: Date.now() - sessionStartedAtMs,
      isPaused: isSessionPaused,
      restTotalMs: currentRestTotalMs,
      onTogglePause: () => {
        if (!currentSession) return;
        if (isSessionPaused) {
          currentSession.resume();
          isSessionPaused = false;
        } else {
          currentSession.pause();
          isSessionPaused = true;
        }
        renderRoute();
      },
      onGoHome: () => {
        releaseWakeLock();
        stopElapsedClock();
        location.hash = '#/home';
      },
      onGoDone: () => {
        releaseWakeLock();
        stopElapsedClock();
        location.hash = '#/done';
      }
    });
  } else if (hash === '#/done') {
    releaseWakeLock();
    stopElapsedClock();
    if (!currentSession) {
      currentSession = await core.resumeSession();
    }
    renderDoneView(container, {
      data: appData,
      session: currentSession,
      elapsedMs: Date.now() - sessionStartedAtMs,
      onSaved: () => {
        unbindSessionEvents();
        currentSession = null;
        currentRestTotalMs = 0;
        location.hash = '#/home';
      }
    });
  } else if (hash === '#/history') {
    releaseWakeLock();
    stopElapsedClock();
    renderHistoryView(container, {
      core,
      data: appData,
      onStartFirst: async () => {
        const firstRoutine = appData.routines[0];
        if (!firstRoutine) return;
        currentSession = await core.startSession(firstRoutine.id);
        bindSessionEvents(currentSession);
        location.hash = '#/run';
      }
    });
  } else {
    releaseWakeLock();
    stopElapsedClock();
    const active = currentSession || (await core.resumeSession());
    renderHomeView(container, {
      core,
      data: appData,
      activeSession: active,
      onStartRoutine: async (routineId) => {
        currentSession = await core.startSession(routineId);
        bindSessionEvents(currentSession);
        location.hash = '#/run';
      },
      onResume: () => {
        if (active) {
          currentSession = active;
          bindSessionEvents(currentSession);
          location.hash = '#/run';
        }
      }
    });
  }
}

async function init() {
  appData = await core.loadData();
  window.addEventListener('hashchange', renderRoute);
  if (!location.hash) location.hash = '#/home';
  else renderRoute();
}

init();
