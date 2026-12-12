// 공통 UI 컴포넌트 (GIF 플레이어, ± 입력기, 통증 대처 시트, 비프/진동)

// 1. Web Audio API 비프음 및 진동 (외부 오디오 파일 없음)
let audioCtx = null;

export function playBeep(settings) {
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
    navigator.vibrate(150);
  }
}

// 2. GIF 플레이어 컴포넌트
export function createGifPlayer({ gifUrl, posterUrl, alt, exerciseName = '운' }) {
  const container = document.createElement('div');
  container.className = 'gif-player-container';
  container.setAttribute('role', 'button');
  container.setAttribute('aria-label', `${alt || exerciseName} 재생/일시정지`);

  let isPaused = false;
  let gifLoaded = false;
  let gifFailed = false;
  let posterFailed = false;

  const skeleton = document.createElement('div');
  skeleton.className = 'gif-skeleton';

  const img = document.createElement('img');
  img.className = 'gif-player-img';
  img.alt = alt || exerciseName;
  img.style.display = 'none';

  const pauseOverlay = document.createElement('div');
  pauseOverlay.className = 'gif-pause-overlay';
  pauseOverlay.textContent = '▶';
  pauseOverlay.style.display = 'none';

  const placeholder = document.createElement('div');
  placeholder.className = 'gif-placeholder';
  placeholder.style.cssText =
    'width:96px;height:96px;border-radius:50%;background:#26262B;display:none;align-items:center;justify-content:center;font-weight:800;font-size:40px;color:#FF7A00;';
  placeholder.textContent = (exerciseName || '운').trim().charAt(0);

  container.append(skeleton, img, pauseOverlay, placeholder);

  function showPlaceholder() {
    skeleton.style.display = 'none';
    img.style.display = 'none';
    pauseOverlay.style.display = 'none';
    placeholder.style.display = 'flex';
  }

  function updateDisplay() {
    if (gifFailed && posterFailed) {
      showPlaceholder();
      return;
    }
    if (isPaused) {
      if (!posterFailed && posterUrl) {
        img.src = posterUrl;
        img.style.display = 'block';
        skeleton.style.display = 'none';
      }
      pauseOverlay.style.display = 'flex';
    } else {
      pauseOverlay.style.display = 'none';
      if (gifLoaded && !gifFailed) {
        // 종목 변경·재개 시 처음부터 재생되도록 src 재할당
        img.src = '';
        img.src = gifUrl;
        img.style.display = 'block';
        skeleton.style.display = 'none';
      } else if (!posterFailed && posterUrl) {
        img.src = posterUrl;
        img.style.display = 'block';
      }
    }
  }

  // 포스터 선로드
  if (posterUrl) {
    const posterPreload = new Image();
    posterPreload.onload = () => {
      if (!gifLoaded) {
        img.src = posterUrl;
        img.style.display = 'block';
      }
    };
    posterPreload.onerror = () => {
      posterFailed = true;
      if (gifFailed) showPlaceholder();
    };
    posterPreload.src = posterUrl;
  } else {
    posterFailed = true;
  }

  // GIF 백그라운드 로드
  if (gifUrl) {
    const gifPreload = new Image();
    gifPreload.onload = () => {
      gifLoaded = true;
      updateDisplay();
    };
    gifPreload.onerror = () => {
      gifFailed = true;
      if (posterFailed) {
        showPlaceholder();
      } else {
        skeleton.style.display = 'none';
      }
    };
    gifPreload.src = gifUrl;
  } else {
    gifFailed = true;
    if (posterFailed) showPlaceholder();
  }

  // 탭으로 재생/일시정지 토글
  container.addEventListener('click', () => {
    if (gifFailed && posterFailed) return;
    isPaused = !isPaused;
    updateDisplay();
  });

  return container;
}

// 3. ± 숫자 입력기 (무게/횟수)
export function createNumberAdjuster({ label, value, unit = '', onDecrease, onIncrease }) {
  const group = document.createElement('div');
  group.className = 'input-group';

  const labelEl = document.createElement('span');
  labelEl.className = 'input-label';
  labelEl.textContent = label;

  const box = document.createElement('div');
  box.className = 'number-adjuster';

  const btnMinus = document.createElement('button');
  btnMinus.type = 'button';
  btnMinus.className = 'btn-adjust';
  btnMinus.textContent = '−';
  btnMinus.addEventListener('click', onDecrease);

  const valEl = document.createElement('span');
  valEl.className = 'adjust-value';
  valEl.textContent = `${value}${unit}`;

  const btnPlus = document.createElement('button');
  btnPlus.type = 'button';
  btnPlus.className = 'btn-adjust';
  btnPlus.textContent = '+';
  btnPlus.addEventListener('click', onIncrease);

  box.append(btnMinus, valEl, btnPlus);
  group.append(labelEl, box);

  return {
    el: group,
    setValue(nextVal) {
      valEl.textContent = `${nextVal}${unit}`;
    }
  };
}

// 4. 통증 대처 바텀 시트
const AREA_LABELS = {
  finger: '손가락',
  rightKnee: '오른쪽 무릎',
  toe: '발가락',
  shoulder: '어깨'
};

export function openPainSheet({ exercise, exercisesById, onSwap }) {
  closePainSheet();

  const appContainer = document.getElementById('app-container');
  const backdrop = document.createElement('div');
  backdrop.id = 'pain-sheet-backdrop';
  backdrop.className = 'bottom-sheet-backdrop';
  backdrop.style.display = 'block';

  const sheet = document.createElement('div');
  sheet.id = 'pain-sheet';
  sheet.className = 'bottom-sheet';

  const header = document.createElement('div');
  header.className = 'sheet-header';
  header.innerHTML = `<span class="sheet-title">통증 대처 · ${exercise.name}</span>`;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close-sheet';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closePainSheet);
  header.appendChild(closeBtn);
  sheet.appendChild(header);

  const mods = exercise.painModifications || [];
  if (mods.length === 0) {
    const empty = document.createElement('p');
    empty.style.color = 'var(--text-secondary)';
    empty.style.fontSize = '14px';
    empty.textContent = '등록된 통증 대처 안내가 없습니다. 통증이 지속되면 해당 종목을 건너뛰세요.';
    sheet.appendChild(empty);
  } else {
    mods.forEach((mod) => {
      const item = document.createElement('div');
      item.className = 'pain-mod-item';

      const areaEl = document.createElement('div');
      areaEl.className = 'pain-mod-area';
      areaEl.textContent = AREA_LABELS[mod.area] || mod.area;

      const actionEl = document.createElement('div');
      actionEl.className = 'pain-mod-action';
      actionEl.textContent = mod.action;

      item.append(areaEl, actionEl);

      if (mod.alternativeId) {
        const altEx = exercisesById[mod.alternativeId];
        const swapBtn = document.createElement('button');
        swapBtn.type = 'button';
        swapBtn.className = 'btn-secondary-large';
        swapBtn.style.marginTop = '4px';
        swapBtn.textContent = `이 종목으로 바꾸기 (${altEx ? altEx.name : mod.alternativeId})`;
        swapBtn.addEventListener('click', () => {
          closePainSheet();
          onSwap(mod.alternativeId);
        });
        item.appendChild(swapBtn);
      }

      sheet.appendChild(item);
    });
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closePainSheet();
  });

  appContainer.append(backdrop, sheet);
  requestAnimationFrame(() => sheet.classList.add('open'));
}

export function closePainSheet() {
  const backdrop = document.getElementById('pain-sheet-backdrop');
  const sheet = document.getElementById('pain-sheet');
  if (backdrop) backdrop.remove();
  if (sheet) sheet.remove();
}

// 시간 포맷 (MM:SS)
export function formatTime(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
