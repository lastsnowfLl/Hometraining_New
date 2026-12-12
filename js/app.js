// 앱 엔트리 포인트 · 해시 라우팅 · Screen Wake Lock
// 통합 시 아래 한 줄만 './core/index.js'로 교체
import * as core from './core/index.js';
import { playBeep, formatTime } from './ui/components.js';
import {
  renderHomeView,
  renderRunView,
  renderDoneView,
  renderHistoryView
} from './ui/views.js';

let appData = null;
let currentSession = null;
let wakeLock = null;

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

// 세션 이벤트 연결
function bindSessionEvents(session) {
  session.on('change', () => {
    if (location.hash === '#/run') renderRoute();
  });
  session.on('tick', () => {
    const timerEl = document.getElementById('live-timer-text');
    if (timerEl) {
      timerEl.textContent = formatTime(session.current().remainingMs);
    }
  });
  session.on('beep', () => {
    playBeep(core.getSettings());
  });
  session.on('done', () => {
    releaseWakeLock();
    location.hash = '#/done';
  });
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
  const container = document.getElementById('view-container');
  const titleEl = document.getElementById('header-title');
  const hash = location.hash || '#/home';
  updateNavBar(hash);

  if (hash === '#/run') {
    titleEl.textContent = '운동 실행';
    if (!currentSession) {
      currentSession = await core.resumeSession();
      if (currentSession) bindSessionEvents(currentSession);
    }
    if (!currentSession) {
      location.hash = '#/home';
      return;
    }
    requestWakeLock();
    renderRunView(container, {
      core,
      data: appData,
      session: currentSession,
      onGoDone: () => {
        releaseWakeLock();
        location.hash = '#/done';
      },
      onAbandon: () => {
        currentSession.abandon();
        currentSession = null;
        releaseWakeLock();
        location.hash = '#/home';
      }
    });
  } else if (hash === '#/done') {
    titleEl.textContent = '운동 완료';
    releaseWakeLock();
    renderDoneView(container, {
      session: currentSession,
      onSaved: () => {
        currentSession = null;
        location.hash = '#/home';
      }
    });
  } else if (hash === '#/history') {
    titleEl.textContent = '운동 기록';
    releaseWakeLock();
    renderHistoryView(container, { core, data: appData });
  } else {
    titleEl.textContent = '홈트레이닝';
    releaseWakeLock();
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
