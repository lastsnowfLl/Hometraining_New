// 화면별 뷰 렌더링 (홈, 실행, 완료, 기록)
import {
  createGifPlayer,
  createNumberAdjuster,
  openPainSheet,
  formatTime
} from './components.js';

// 날짜 상대 표기 ("오늘", "3일 전")
function formatRelativeDate(dateObj) {
  if (!dateObj) return '기록 없음';
  const diffMs = Date.now() - dateObj.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return '오늘';
  return `${days}일 전`;
}

// 1. 홈 화면 (#/home)
export function renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume }) {
  container.innerHTML = '';

  const records = core.getRecords();
  const settings = core.getSettings();
  const wp = core.weeklyProgress(records, settings.weeklyTarget || 4, new Date());

  // 이어하기 카드
  if (activeSession) {
    const cur = activeSession.current();
    const routine = data.routines.find((r) => r.id === activeSession.routineId);
    const resumeCard = document.createElement('div');
    resumeCard.className = 'card resume-card';
    resumeCard.innerHTML = `
      <div class="card-title">
        <span>진행 중인 운동</span>
        <span style="font-size:12px;color:var(--primary-color);">${cur.progress.done}/${cur.progress.total} 완료</span>
      </div>
      <div style="font-size:14px;color:var(--text-secondary);">${routine ? routine.name : '이전 루틴'}</div>
    `;
    const btnResume = document.createElement('button');
    btnResume.type = 'button';
    btnResume.className = 'btn-primary-large';
    btnResume.textContent = '이어하기';
    btnResume.addEventListener('click', onResume);
    resumeCard.appendChild(btnResume);
    container.appendChild(resumeCard);
  }

  // 이번 주 달성률 카드
  const progressCard = document.createElement('div');
  progressCard.className = 'card';

  const target = settings.weeklyTarget || 4;
  progressCard.innerHTML = `
    <div class="progress-header">
      <span>이번 주 ${wp.done}/${target}회</span>
      <span>${wp.rate}%</span>
    </div>
    <div class="progress-bar-bg">
      <div class="progress-bar-fill" style="width:${Math.min(100, wp.rate)}%"></div>
    </div>
  `;

  // 주간 목표 4/5회 토글
  const toggleRow = document.createElement('div');
  toggleRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-secondary);';
  toggleRow.innerHTML = '<span>주간 목표 설정</span>';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn-pain';
  toggleBtn.style.width = 'auto';
  toggleBtn.style.padding = '0 12px';
  toggleBtn.textContent = `주 ${target}회 (변경)`;
  toggleBtn.addEventListener('click', () => {
    const nextTarget = target === 4 ? 5 : 4;
    core.saveSettings({ weeklyTarget: nextTarget });
    renderHomeView(container, { core, data, activeSession, onStartRoutine, onResume });
  });
  toggleRow.appendChild(toggleBtn);
  progressCard.appendChild(toggleRow);
  container.appendChild(progressCard);

  // Day 1~5 루틴 카드
  data.routines.forEach((routine) => {
    const steps = core.flattenRoutine(routine, data.exercisesById, (exId) => core.lastSetOf(records, exId));
    const estMin = core.estimateMinutes(steps, data.exercisesById);
    const lastDate = core.lastPerformed(records, routine.id);

    const card = document.createElement('div');
    card.className = 'card routine-card';
    card.innerHTML = `
      <div class="card-title">
        <span>${routine.name}</span>
        <span style="font-size:12px;color:var(--primary-color);">약 ${estMin}분</span>
      </div>
      <div style="font-size:13px;color:var(--text-secondary);">${routine.focus}</div>
      <div class="routine-meta">
        <span>총 ${steps.length}세트</span>
        <span>마지막: ${formatRelativeDate(lastDate)}</span>
      </div>
    `;

    // 탭 시 종목 미리보기 + 시작 버튼 펼침
    const previewBox = document.createElement('div');
    previewBox.className = 'routine-preview-list';
    previewBox.style.display = 'none';

    const seenIds = new Set();
    steps.forEach((st) => {
      if (seenIds.has(st.exerciseId)) return;
      seenIds.add(st.exerciseId);
      const ex = data.exercisesById[st.exerciseId];
      if (!ex) return;
      const row = document.createElement('div');
      row.className = 'preview-item';
      const targetText = st.mode === 'time' ? `${st.durationSec}초` : `${st.reps ? st.reps.join('~') : 12}회`;
      row.innerHTML = `<span>• ${ex.name}</span><span>${st.setTotal}세트 × ${targetText}</span>`;
      previewBox.appendChild(row);
    });

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'btn-primary-large';
    startBtn.style.marginTop = '8px';
    startBtn.textContent = '운동 시작';
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onStartRoutine(routine.id);
    });
    previewBox.appendChild(startBtn);
    card.appendChild(previewBox);

    card.addEventListener('click', () => {
      const isOpen = previewBox.style.display === 'flex';
      previewBox.style.display = isOpen ? 'none' : 'flex';
    });

    container.appendChild(card);
  });
}

// 2. 실행 화면 (#/run)
export function renderRunView(container, { core, data, session, onGoDone, onAbandon }) {
  container.innerHTML = '';

  const state = session.current();
  if (!state.step || state.phase === 'done') {
    onGoDone();
    return;
  }

  const { step, phase, remainingMs, progress, next } = state;
  const ex = data.exercisesById[step.exerciseId];
  const routine = data.routines.find((r) => r.id === session.routineId);

  // 상단 진행률 + 메뉴
  const headerBar = document.createElement('div');
  headerBar.className = 'run-header';
  headerBar.innerHTML = `
    <span>${routine ? routine.name : '운동 중'}</span>
    <span>${progress.done + 1} / ${progress.total}</span>
  `;
  container.appendChild(headerBar);

  const pBarBg = document.createElement('div');
  pBarBg.className = 'progress-bar-bg';
  pBarBg.innerHTML = `<div class="progress-bar-fill" style="width:${Math.round((progress.done / progress.total) * 100)}%"></div>`;
  container.appendChild(pBarBg);

  // [휴식 화면]
  if (phase === 'rest') {
    const restCard = document.createElement('div');
    restCard.className = 'card timer-container';

    const label = document.createElement('div');
    label.style.cssText = 'font-size:15px;font-weight:700;color:var(--text-secondary);';
    label.textContent = '휴식 시간';

    const timerText = document.createElement('div');
    timerText.id = 'live-timer-text';
    timerText.className = 'timer-big';
    timerText.textContent = formatTime(remainingMs);

    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'timer-controls';

    const btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn-secondary-large';
    btnAdd.textContent = '+15초';
    btnAdd.addEventListener('click', () => session.addRest(15));

    const btnSkip = document.createElement('button');
    btnSkip.type = 'button';
    btnSkip.className = 'btn-primary-large';
    btnSkip.style.height = '50px';
    btnSkip.style.fontSize = '15px';
    btnSkip.textContent = '건너뛰기';
    btnSkip.addEventListener('click', () => session.skipRest());

    ctrlRow.append(btnAdd, btnSkip);
    restCard.append(label, timerText, ctrlRow);
    container.appendChild(restCard);

    if (next && data.exercisesById[next.exerciseId]) {
      const nextEx = data.exercisesById[next.exerciseId];
      const nextCard = document.createElement('div');
      nextCard.className = 'card';
      nextCard.innerHTML = `
        <div style="font-size:12px;color:var(--text-secondary);">다음 종목</div>
        <div style="font-size:16px;font-weight:700;">${nextEx.name} ${next.label ? `(${next.label})` : ''}</div>
        <div style="font-size:13px;color:var(--primary-color);">세트 ${next.setIndex}/${next.setTotal} · ${next.mode === 'time' ? `${next.durationSec}초` : `${next.reps ? next.reps.join('~') : 12}회`}</div>
      `;
      container.appendChild(nextCard);
    }
    return;
  }

  // [운동 화면: ready 또는 work]
  const gifPlayer = createGifPlayer({
    gifUrl: ex.media?.gifUrl,
    posterUrl: ex.media?.posterUrl,
    alt: ex.media?.alt || ex.name,
    exerciseName: ex.name
  });
  container.appendChild(gifPlayer);

  // 종목 정보 카드
  const infoCard = document.createElement('div');
  infoCard.className = 'card';
  const targetStr = step.mode === 'time'
    ? `${step.durationSec}초`
    : `${step.reps ? step.reps.join('~') : 12}회${step.weightKg ? ` · ${step.weightKg}kg` : ''}`;

  infoCard.innerHTML = `
    <div class="card-title">
      <span>${ex.name}</span>
      ${step.label ? `<span style="font-size:12px;padding:3px 8px;border-radius:6px;background:var(--primary-glow);color:var(--primary-color);">${step.label}</span>` : ''}
    </div>
    <div style="display:flex;justify-content:space-between;font-size:14px;color:var(--text-secondary);">
      <span>세트 ${step.setIndex} / ${step.setTotal}</span>
      <span style="color:var(--text-primary);font-weight:600;">목표: ${targetStr}${step.perSide ? ' (좌우 각각)' : ''}</span>
    </div>
  `;

  // 단계별 큐 4줄 (접기/펼치기)
  if (ex.phaseCues) {
    const cueToggle = document.createElement('button');
    cueToggle.type = 'button';
    cueToggle.className = 'btn-secondary-large';
    cueToggle.style.height = '38px';
    cueToggle.style.fontSize = '13px';
    cueToggle.textContent = '자세 큐 보기 ▾';

    const cuesBox = document.createElement('div');
    cuesBox.className = 'phase-cues-box';
    cuesBox.style.display = 'none';
    cuesBox.innerHTML = `
      <div class="cue-line"><span class="cue-dot">① 시작:</span><span>${ex.phaseCues.start}</span></div>
      <div class="cue-line"><span class="cue-dot">② 수축·이완:</span><span>${ex.phaseCues.active}</span></div>
      <div class="cue-line"><span class="cue-dot">③ 최대 범위:</span><span>${ex.phaseCues.peak}</span></div>
      <div class="cue-line"><span class="cue-dot">④ 복귀:</span><span>${ex.phaseCues.return}</span></div>
    `;

    cueToggle.addEventListener('click', () => {
      const open = cuesBox.style.display === 'flex';
      cuesBox.style.display = open ? 'none' : 'flex';
      cueToggle.textContent = open ? '자세 큐 보기 ▾' : '자세 큐 접기 ▴';
    });

    infoCard.append(cueToggle, cuesBox);
  }
  container.appendChild(infoCard);

  // 횟수형 vs 시간형 컨트롤
  if (step.mode === 'time') {
    const timeCard = document.createElement('div');
    timeCard.className = 'card timer-container';

    const timerText = document.createElement('div');
    timerText.id = 'live-timer-text';
    timerText.className = 'timer-big';
    timerText.textContent = formatTime(phase === 'work' ? remainingMs : (step.durationSec || 30) * 1000);
    timeCard.appendChild(timerText);

    if (phase === 'ready') {
      const btnStart = document.createElement('button');
      btnStart.type = 'button';
      btnStart.className = 'btn-primary-large';
      btnStart.textContent = '시작';
      btnStart.addEventListener('click', () => session.startWork());
      timeCard.appendChild(btnStart);
      if (step.autoStart) {
        setTimeout(() => session.startWork(), 200);
      }
    } else {
      const btnDoneEarly = document.createElement('button');
      btnDoneEarly.type = 'button';
      btnDoneEarly.className = 'btn-secondary-large';
      btnDoneEarly.textContent = '바로 완료';
      btnDoneEarly.addEventListener('click', () => {
        session.completeSet({ weightKg: null, reps: null, durationSec: step.durationSec });
      });
      timeCard.appendChild(btnDoneEarly);
    }
    container.appendChild(timeCard);
  } else {
    // 횟수형 입력 (덤벨 5→7→10, 원판 5→10→20 순환)
    const loadType = ex.load?.type || (step.weightKg ? 'dumbbell-pair' : 'bodyweight');
    const isDumbbell = loadType.includes('dumbbell');
    const isPlate = loadType === 'plate';
    const weightSteps = isDumbbell ? [5, 7, 10] : isPlate ? [5, 10, 20] : [];

    let curWeight = step.weightKg ?? (weightSteps[0] || null);
    let curReps = step.reps ? step.reps[1] : 12;

    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'exercise-control-row';

    if (weightSteps.length > 0 && curWeight !== null) {
      const weightAdj = createNumberAdjuster({
        label: '무게 (kg)',
        value: curWeight,
        unit: 'kg',
        onDecrease: () => {
          const idx = weightSteps.indexOf(curWeight);
          curWeight = weightSteps[(idx - 1 + weightSteps.length) % weightSteps.length];
          weightAdj.setValue(curWeight);
        },
        onIncrease: () => {
          const idx = weightSteps.indexOf(curWeight);
          curWeight = weightSteps[(idx + 1) % weightSteps.length];
          weightAdj.setValue(curWeight);
        }
      });
      ctrlRow.appendChild(weightAdj.el);
    }

    const repsAdj = createNumberAdjuster({
      label: '횟수',
      value: curReps,
      unit: '회',
      onDecrease: () => {
        curReps = Math.max(1, curReps - 1);
        repsAdj.setValue(curReps);
      },
      onIncrease: () => {
        curReps += 1;
        repsAdj.setValue(curReps);
      }
    });
    ctrlRow.appendChild(repsAdj.el);
    container.appendChild(ctrlRow);

    const btnComplete = document.createElement('button');
    btnComplete.type = 'button';
    btnComplete.className = 'btn-primary-large';
    btnComplete.textContent = '세트 완료';
    btnComplete.addEventListener('click', () => {
      session.completeSet({ weightKg: curWeight, reps: curReps, durationSec: null });
    });
    container.appendChild(btnComplete);
  }

  // 하단 보조 버튼: 통증 있음 / 건너뛰기 / 종료
  const actionRow = document.createElement('div');
  actionRow.style.cssText = 'display:flex;gap:8px;';

  const btnPain = document.createElement('button');
  btnPain.type = 'button';
  btnPain.className = 'btn-secondary-large';
  btnPain.style.color = 'var(--warning-color)';
  btnPain.textContent = '⚠ 통증 있음';
  btnPain.addEventListener('click', () => {
    openPainSheet({
      exercise: ex,
      exercisesById: data.exercisesById,
      onSwap: (altId) => session.swapExercise(altId)
    });
  });

  const btnSkip = document.createElement('button');
  btnSkip.type = 'button';
  btnSkip.className = 'btn-secondary-large';
  btnSkip.textContent = '건너뛰기';
  btnSkip.addEventListener('click', () => {
    if (typeof session.skipStep === 'function') session.skipStep();
    else session.skipRest();
  });

  const btnEnd = document.createElement('button');
  btnEnd.type = 'button';
  btnEnd.className = 'btn-secondary-large';
  btnEnd.style.color = 'var(--danger-color)';
  btnEnd.textContent = '종료';
  btnEnd.addEventListener('click', () => {
    if (confirm('운동을 마치고 완료 화면으로 이동할까요?')) {
      onGoDone();
    }
  });

  actionRow.append(btnPain, btnSkip, btnEnd);
  container.appendChild(actionRow);
}

// 3. 완료 화면 (#/done)
export function renderDoneView(container, { session, onSaved }) {
  container.innerHTML = '';

  const painState = { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 };
  const painLabels = [
    { key: 'finger', name: '손가락' },
    { key: 'rightKnee', name: '오른쪽 무릎' },
    { key: 'toe', name: '발가락' },
    { key: 'shoulder', name: '어깨' }
  ];

  const summaryCard = document.createElement('div');
  summaryCard.className = 'card';
  const setsCount = session?.completedSets?.length || 0;
  summaryCard.innerHTML = `
    <div class="card-title">운동 완료!</div>
    <div style="font-size:14px;color:var(--text-secondary);">완료한 세트: ${setsCount}세트</div>
  `;
  container.appendChild(summaryCard);

  // 통증 체크 4줄
  const painCard = document.createElement('div');
  painCard.className = 'card';
  painCard.innerHTML = '<div class="card-title">통증 체크 (0 없음 ~ 3 심함)</div>';

  painLabels.forEach(({ key, name }) => {
    const row = document.createElement('div');
    row.className = 'pain-rating-row';
    row.innerHTML = `<span style="font-size:14px;">${name}</span>`;

    const btnGroup = document.createElement('div');
    btnGroup.className = 'pain-buttons';

    [0, 1, 2, 3].forEach((lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn-pain${lvl === 0 ? ' selected' : ''}`;
      btn.dataset.level = String(lvl);
      btn.textContent = String(lvl);
      btn.addEventListener('click', () => {
        painState[key] = lvl;
        btnGroup.querySelectorAll('.btn-pain').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      btnGroup.appendChild(btn);
    });

    row.appendChild(btnGroup);
    painCard.appendChild(row);
  });
  container.appendChild(painCard);

  // 메모 & 저장
  const memoCard = document.createElement('div');
  memoCard.className = 'card';
  memoCard.innerHTML = '<div class="card-title">메모</div>';
  const textarea = document.createElement('textarea');
  textarea.className = 'memo-textarea';
  textarea.placeholder = '오늘 컨디션이나 특이사항을 남겨주세요.';
  memoCard.appendChild(textarea);
  container.appendChild(memoCard);

  const btnSave = document.createElement('button');
  btnSave.type = 'button';
  btnSave.className = 'btn-primary-large';
  btnSave.textContent = '기록 저장';
  btnSave.addEventListener('click', () => {
    if (session) {
      session.finish({ pain: painState, memo: textarea.value.trim() });
    }
    onSaved();
  });
  container.appendChild(btnSave);
}

// 4. 기록 화면 (#/history)
export function renderHistoryView(container, { core, data }) {
  container.innerHTML = '';

  // 백업 내보내기 / 가져오기 버튼
  const backupRow = document.createElement('div');
  backupRow.style.cssText = 'display:flex;gap:8px;';

  const btnExport = document.createElement('button');
  btnExport.type = 'button';
  btnExport.className = 'btn-secondary-large';
  btnExport.textContent = '백업 내보내기';
  btnExport.addEventListener('click', () => {
    const blob = core.exportBackup();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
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
    const res = await core.importBackup(file);
    alert(`${res.added}개 추가, ${res.skipped}개 건너뜀`);
    renderHistoryView(container, { core, data });
  });

  const btnImport = document.createElement('button');
  btnImport.type = 'button';
  btnImport.className = 'btn-secondary-large';
  btnImport.textContent = '백업 가져오기';
  btnImport.addEventListener('click', () => fileInput.click());

  backupRow.append(btnExport, btnImport, fileInput);
  container.appendChild(backupRow);

  // 세션 목록
  const records = core.getRecords();
  if (records.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.style.color = 'var(--text-secondary)';
    empty.textContent = '아직 완료한 운동 기록이 없습니다.';
    container.appendChild(empty);
    return;
  }

  const listCard = document.createElement('div');
  listCard.className = 'card';

  records.forEach((rec) => {
    const routine = data.routines.find((r) => r.id === rec.routineId);
    const dateStr = (rec.startedAt || '').slice(0, 10);
    const painSum = rec.pain
      ? (rec.pain.finger || 0) + (rec.pain.rightKnee || 0) + (rec.pain.toe || 0) + (rec.pain.shoulder || 0)
      : 0;

    const item = document.createElement('div');
    item.className = 'history-item';
    item.style.cursor = 'pointer';
    item.innerHTML = `
      <div class="history-item-header">
        <span>${routine ? routine.name : rec.routineId}</span>
        <span style="color:var(--text-secondary);font-size:12px;">${dateStr}</span>
      </div>
      <div class="history-item-meta">
        <span>${rec.sets ? rec.sets.length : 0}세트 완료</span>
        <span>통증 합계: ${painSum}</span>
      </div>
    `;

    const detail = document.createElement('div');
    detail.className = 'history-sets-detail';
    detail.style.display = 'none';
    (rec.sets || []).forEach((s) => {
      const ex = data.exercisesById[s.exerciseId];
      const line = document.createElement('div');
      line.textContent = `${ex ? ex.name : s.exerciseId} ${s.setIndex}세트: ${s.weightKg ? `${s.weightKg}kg ` : ''}${s.reps ? `${s.reps}회` : `${s.durationSec || 0}초`}`;
      detail.appendChild(line);
    });
    if (rec.memo) {
      const memoLine = document.createElement('div');
      memoLine.style.color = 'var(--text-secondary)';
      memoLine.textContent = `메모: ${rec.memo}`;
      detail.appendChild(memoLine);
    }

    item.appendChild(detail);
    item.addEventListener('click', () => {
      detail.style.display = detail.style.display === 'flex' ? 'none' : 'flex';
    });
    listCard.appendChild(item);
  });

  container.appendChild(listCard);
}
