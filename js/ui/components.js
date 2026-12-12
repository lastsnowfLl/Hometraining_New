// 공통 UI 컴포넌트 (PlateBar, GifPlayer, Stepper, PainSheet, ActionMenu, 비프/진동)

// 1. 인라인 SVG 아이콘 (이모지 금지 규칙)
export function createSvgIcon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon-svg');

  if (name === 'back') {
    svg.innerHTML = '<polyline points="15 18 9 12 15 6"></polyline>';
  } else if (name === 'chevron-down') {
    svg.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
  } else if (name === 'chevron-up') {
    svg.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
  } else if (name === 'menu') {
    svg.innerHTML =
      '<circle cx="5" cy="12" r="1.5" fill="currentColor"></circle>' +
      '<circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>' +
      '<circle cx="19" cy="12" r="1.5" fill="currentColor"></circle>';
  } else if (name === 'close') {
    svg.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
  } else if (name === 'play') {
    svg.innerHTML = '<polygon points="8 5 19 12 8 19 8 5" fill="currentColor" stroke="none"></polygon>';
  }
  return svg;
}

// 2. Web Audio API 비프음 및 진동
let audioCtx = null;

export function playBeep(settings, vibrateMs = 150) {
  if (settings?.sound) {
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) audioCtx = new AudioContextClass();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      if (audioCtx) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.12);
      }
    } catch (_) {
      // 오디오 재생 불가 환경 무시
    }
  }
  if (settings?.vibrate && navigator.vibrate) {
    navigator.vibrate(vibrateMs);
  }
}

// 3. 세트 원판 표시 (PlateBar)
export function createPlateBar({ completed, total, showCurrent = true, showCount = true, inline = false, animateLast = false }) {
  const wrap = document.createElement('div');
  wrap.className = inline ? 'plate-bar-wrap plate-bar-wrap-inline' : 'plate-bar-wrap';

  const track = document.createElement('div');
  track.className = 'plate-bar-track';

  const shaft = document.createElement('div');
  shaft.className = 'plate-bar-shaft';

  const collar = document.createElement('div');
  collar.className = 'plate-bar-collar';

  const plates = document.createElement('div');
  plates.className = 'plate-bar-plates';

  const safeTotal = Math.max(1, total || 1);
  const safeDone = Math.max(0, Math.min(completed || 0, safeTotal));

  for (let i = 0; i < safeTotal; i++) {
    const p = document.createElement('span');
    p.className = 'plate-unit';
    if (i < safeDone) {
      p.classList.add('done');
      if (animateLast && i === safeDone - 1) p.classList.add('just-added');
    } else if (showCurrent && i === safeDone) {
      p.classList.add('current');
    }
    plates.appendChild(p);
  }

  track.append(shaft, collar, plates);
  wrap.appendChild(track);

  if (showCount) {
    const count = document.createElement('div');
    count.className = 'plate-bar-count';
    const currentDisplay = showCurrent ? Math.min(safeDone + 1, safeTotal) : safeDone;
    count.innerHTML = `<span class="plate-bar-count-num">${currentDisplay}</span><span>/ ${safeTotal} 세트</span>`;
    wrap.appendChild(count);
  }

  return wrap;
}

// 4. GIF 라이트박스 플레이어 (GifPlayer)
export function createGifPlayer({ gifUrl, posterUrl, alt, exerciseName = '운' }) {
  const container = document.createElement('div');
  container.className = 'gif-lightbox';
  container.setAttribute('role', 'button');
  container.setAttribute('tabindex', '0');
  container.setAttribute('aria-label', `${alt || exerciseName} 재생 또는 일시정지`);

  let isPaused = false;
  let gifLoaded = false;
  let gifFailed = false;
  let posterFailed = false;

  const img = document.createElement('img');
  img.className = 'gif-lightbox-img is-loading';
  img.alt = alt || exerciseName;
  img.style.display = 'none';

  const pauseBtn = document.createElement('div');
  pauseBtn.className = 'gif-pause-btn';
  pauseBtn.style.display = 'none';
  pauseBtn.appendChild(createSvgIcon('play'));

  const fallback = document.createElement('div');
  fallback.className = 'gif-fallback-char';
  fallback.style.display = 'none';
  fallback.textContent = (exerciseName || '운').trim().charAt(0);

  container.append(img, pauseBtn, fallback);

  function showFallback() {
    img.style.display = 'none';
    pauseBtn.style.display = 'none';
    fallback.style.display = 'block';
  }

  function updateDisplay() {
    if (gifFailed && posterFailed) {
      showFallback();
      return;
    }
    if (isPaused) {
      img.classList.remove('is-loading');
      if (!posterFailed && posterUrl) {
        img.src = posterUrl;
        img.style.display = 'block';
      }
      pauseBtn.style.display = 'flex';
    } else {
      pauseBtn.style.display = 'none';
      if (gifLoaded && !gifFailed) {
        img.classList.remove('is-loading');
        img.src = '';
        img.src = gifUrl;
        img.style.display = 'block';
      } else if (!posterFailed && posterUrl) {
        img.src = posterUrl;
        img.style.display = 'block';
      }
    }
  }

  if (posterUrl) {
    const posterImg = new Image();
    posterImg.onload = () => {
      if (!gifLoaded) {
        img.src = posterUrl;
        img.style.display = 'block';
      }
    };
    posterImg.onerror = () => {
      posterFailed = true;
      if (gifFailed) showFallback();
    };
    posterImg.src = posterUrl;
  } else {
    posterFailed = true;
  }

  if (gifUrl) {
    const gifImg = new Image();
    gifImg.onload = () => {
      gifLoaded = true;
      updateDisplay();
    };
    gifImg.onerror = () => {
      gifFailed = true;
      img.classList.remove('is-loading');
      if (posterFailed) showFallback();
    };
    gifImg.src = gifUrl;
  } else {
    gifFailed = true;
    img.classList.remove('is-loading');
    if (posterFailed) showFallback();
  }

  const togglePlay = () => {
    if (gifFailed && posterFailed) return;
    isPaused = !isPaused;
    updateDisplay();
  };

  container.addEventListener('click', togglePlay);
  container.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      togglePlay();
    }
  });

  return container;
}

// 5. ± 입력 Stepper
export function createStepper({ value, unit = '', ariaLabel, onDecrease, onIncrease }) {
  const el = document.createElement('div');
  el.className = 'stepper';

  const btnDec = document.createElement('button');
  btnDec.type = 'button';
  btnDec.className = 'stepper-btn';
  btnDec.setAttribute('aria-label', `${ariaLabel} 줄이기`);
  btnDec.textContent = '−';
  btnDec.addEventListener('click', onDecrease);

  const valWrap = document.createElement('div');
  valWrap.className = 'stepper-val';

  const numEl = document.createElement('span');
  numEl.className = 'stepper-num';
  numEl.textContent = String(value);

  const unitEl = document.createElement('span');
  unitEl.className = 'stepper-unit';
  unitEl.textContent = unit;

  valWrap.append(numEl, unitEl);

  const btnInc = document.createElement('button');
  btnInc.type = 'button';
  btnInc.className = 'stepper-btn';
  btnInc.setAttribute('aria-label', `${ariaLabel} 늘리기`);
  btnInc.textContent = '+';
  btnInc.addEventListener('click', onIncrease);

  el.append(btnDec, valWrap, btnInc);

  return {
    el,
    setValue(nextVal) {
      numEl.textContent = String(nextVal);
    }
  };
}

// 6. 라이트박스 썸네일 헬퍼
export function createThumb(exercise, className) {
  const box = document.createElement('div');
  box.className = className;
  const fallbackText = (exercise?.name || '운').trim().charAt(0);
  const src = exercise?.media?.posterUrl || exercise?.media?.gifUrl;
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = exercise.name || '';
    img.onerror = () => {
      box.textContent = fallbackText;
    };
    box.appendChild(img);
  } else {
    box.textContent = fallbackText;
  }
  return box;
}

// 7. 바텀 시트 공통 닫기
export function closeSheet() {
  document.getElementById('ht-sheet-backdrop')?.remove();
  document.getElementById('ht-sheet-panel')?.remove();
}

function openBaseSheet({ title, isPain = false, buildBody }) {
  closeSheet();
  const root = document.getElementById('app-container');

  const backdrop = document.createElement('div');
  backdrop.id = 'ht-sheet-backdrop';
  backdrop.className = 'sheet-backdrop';

  const panel = document.createElement('div');
  panel.id = 'ht-sheet-panel';
  panel.className = isPain ? 'sheet-panel pain-sheet' : 'sheet-panel';

  const header = document.createElement('div');
  header.className = 'sheet-header';

  const titleEl = document.createElement('h2');
  titleEl.className = 'sheet-title';
  titleEl.textContent = title;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-icon';
  closeBtn.setAttribute('aria-label', '닫기');
  closeBtn.appendChild(createSvgIcon('close'));
  closeBtn.addEventListener('click', closeSheet);

  header.append(titleEl, closeBtn);
  panel.appendChild(header);

  buildBody(panel);

  backdrop.addEventListener('click', closeSheet);
  root.append(backdrop, panel);
  requestAnimationFrame(() => panel.classList.add('open'));
}

// 8. 통증 대처 시트 (PainSheet)
const AREA_LABELS = {
  finger: '손가락',
  rightKnee: '오른쪽 무릎',
  toe: '발가락',
  shoulder: '어깨'
};

export function openPainSheet({ exercise, exercisesById, onSwap }) {
  openBaseSheet({
    title: `통증 대처 (${exercise.name})`,
    isPain: true,
    buildBody(panel) {
      const mods = exercise.painModifications || [];
      if (mods.length === 0) {
        const msg = document.createElement('p');
        msg.className = 'pain-mod-action';
        msg.textContent = '등록된 대처 안내가 없습니다. 통증이 계속되면 메뉴에서 이 종목을 건너뛰어 주세요.';
        panel.appendChild(msg);
        return;
      }

      mods.forEach((mod) => {
        const item = document.createElement('div');
        item.className = 'pain-mod-item';

        const area = document.createElement('div');
        area.className = 'pain-mod-area';
        area.textContent = AREA_LABELS[mod.area] || mod.area;

        const action = document.createElement('div');
        action.className = 'pain-mod-action';
        action.textContent = mod.action;

        item.append(area, action);

        if (mod.alternativeId) {
          const altEx = exercisesById[mod.alternativeId];
          const altRow = document.createElement('div');
          altRow.className = 'pain-alt-row';

          altRow.appendChild(createThumb(altEx, 'pain-alt-thumb'));

          const swapBtn = document.createElement('button');
          swapBtn.type = 'button';
          swapBtn.className = 'btn-secondary';
          swapBtn.textContent = '이 종목으로 바꾸기';
          swapBtn.addEventListener('click', () => {
            closeSheet();
            onSwap(mod.alternativeId);
          });

          altRow.appendChild(swapBtn);
          item.appendChild(altRow);
        }

        panel.appendChild(item);
      });
    }
  });
}

// 9-0. 확인 시트 (confirm() 대신 — 미리보기 창에서도 동작). v2.4 Claude
export function openConfirmSheet({ title, body = '', confirmLabel, cancelLabel = '계속하기', danger = false, onConfirm }) {
  openBaseSheet({
    title,
    isPain: false,
    buildBody(panel) {
      if (body) {
        const p = document.createElement('p');
        p.className = 'start-guard-body';
        p.textContent = body;
        panel.appendChild(p);
      }
      const actions = document.createElement('div');
      actions.className = 'start-guard-actions';
      const keep = document.createElement('button');
      keep.type = 'button';
      keep.className = 'btn-primary';
      keep.textContent = cancelLabel;
      keep.addEventListener('click', closeSheet);
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = danger ? 'btn-text btn-text-warn start-guard-discard' : 'btn-secondary';
      ok.textContent = confirmLabel;
      ok.addEventListener('click', () => {
        closeSheet();
        onConfirm();
      });
      actions.append(keep, ok);
      panel.appendChild(actions);
    }
  });
}

// 9. 실행/휴식 공통 메뉴 시트 (v2.4: 되돌리기·저장하고 끝내기·처음부터 다시·운동 취소)
export function openRunMenuSheet({ isPaused, canSkipStep, onTogglePause, onSkipStep, onFinishEarly,
  canUndo = false, onUndo = null, setCount = 0, onRestart = null, onCancel = null }) {
  openBaseSheet({
    title: '운동 메뉴',
    isPain: false,
    buildBody(panel) {
      const wrap = document.createElement('div');
      wrap.className = 'menu-sheet-actions';
      const add = (label, cls, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.textContent = label;
        b.addEventListener('click', () => {
          closeSheet();
          fn();
        });
        wrap.appendChild(b);
      };

      add(isPaused ? '재개' : '일시정지', 'btn-secondary', onTogglePause);
      if (canUndo && onUndo) add('방금 세트 되돌리기', 'btn-secondary', onUndo);
      if (canSkipStep) add('이 종목 건너뛰기', 'btn-secondary', onSkipStep);
      if (setCount > 0) {
        add('저장하고 끝내기', 'btn-secondary', () => openConfirmSheet({
          title: '저장하고 끝낼까요?',
          body: `지금까지 ${setCount}세트를 기록하고 완료 화면으로 갑니다.`,
          confirmLabel: '끝내기',
          onConfirm: onFinishEarly
        }));
      }
      if (onRestart) {
        add('처음부터 다시', 'btn-secondary', () => openConfirmSheet({
          title: '처음부터 다시 할까요?',
          body: setCount > 0 ? `지금까지 한 ${setCount}세트는 기록에 남지 않고, 이 루틴을 처음부터 시작합니다.` : '이 루틴을 처음부터 시작합니다.',
          confirmLabel: '처음부터 다시',
          danger: true,
          onConfirm: onRestart
        }));
      }
      if (onCancel) {
        add('운동 취소', 'btn-text btn-text-warn', () => openConfirmSheet({
          title: '이 운동을 취소할까요?',
          body: setCount > 0 ? `지금까지 한 ${setCount}세트는 기록에 남지 않아요.` : '기록 없이 홈으로 돌아갑니다.',
          confirmLabel: '취소하고 홈으로',
          danger: true,
          onConfirm: onCancel
        }));
      }

      panel.appendChild(wrap);
    }
  });
}

// 10. 시간 포맷 (M:SS 또는 MM:SS)
export function formatTimerShort(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatElapsed(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// 11. 횟수 범위 포맷 (min === max이면 단일 숫자)
export function formatRepsRange(reps) {
  if (!Array.isArray(reps) || reps.length === 0) return '12';
  const [min, max] = reps;
  if (max == null || min === max) return String(min);
  return `${min}–${max}`;
}
