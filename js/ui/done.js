// 완료 화면 (홈트-17 Gemini — UI v3 "Iron & Chalk 프리미엄")
import {
  createSvgIcon,
  createPlateBar,
  openConfirmSheet,
  formatElapsed
} from './components.js';
import { doneSummary } from '../core/index.js';

// 완료 세트 요약 계산 (core 5.9 doneSummary 사용, 예외 시 안전한 폴백)
function computeDoneSummary(completedList, session) {
  const steps = session && typeof session.steps === 'function' ? session.steps() : [];
  if (typeof doneSummary === 'function') {
    try {
      const res = doneSummary(completedList, steps);
      if (res && typeof res === 'object') {
        return {
          warmup: Number(res.warmup) || 0,
          main: Number(res.main) || 0,
          cooldown: Number(res.cooldown) || 0,
          exercises: Array.isArray(res.exercises) ? res.exercises : []
        };
      }
    } catch (_) {
      // 폴백 계산으로 진행
    }
  }

  const countsByEx = new Map();
  completedList.forEach((s) => {
    countsByEx.set(s.exerciseId, (countsByEx.get(s.exerciseId) || 0) + 1);
  });
  const exercises = Array.from(countsByEx.entries()).map(([exerciseId, sets]) => ({
    exerciseId,
    sets
  }));
  return {
    warmup: 0,
    main: completedList.length,
    cooldown: 0,
    exercises
  };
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

  const completedList =
    session && typeof session.completedSets === 'function'
      ? session.completedSets()
      : Array.isArray(session?.completedSets)
        ? session.completedSets
        : [];

  const summaryData = computeDoneSummary(completedList, session);
  let isFinalized = false;

  // 저장 전 브라우저/탭 이탈 방지 안내
  const handleBeforeUnload = (e) => {
    if (isFinalized) return;
    e.preventDefault();
    e.returnValue = '';
  };
  window.addEventListener('beforeunload', handleBeforeUnload);

  const cleanupGuard = () => {
    isFinalized = true;
    window.removeEventListener('beforeunload', handleBeforeUnload);
  };

  const layout = document.createElement('div');
  layout.className = 'done-layout';
  layout.dataset.day = String(dayNum);

  // 상단 바: 저장 전 벗어나기 시 확인 시트
  const topbar = document.createElement('div');
  topbar.className = 'done-topbar';

  const leaveBtn = document.createElement('button');
  leaveBtn.type = 'button';
  leaveBtn.className = 'btn-text done-leave-btn';
  leaveBtn.setAttribute('aria-label', '저장하지 않고 나가기');
  leaveBtn.appendChild(createSvgIcon('back'));
  const leaveText = document.createElement('span');
  leaveText.textContent = '나가기';
  leaveBtn.appendChild(leaveText);

  leaveBtn.addEventListener('click', () => {
    openConfirmSheet({
      title: '기록을 저장하지 않고 나갈까요?',
      body: completedList.length > 0
        ? `지금 나가면 오늘 완료한 ${completedList.length}세트 기록이 저장되지 않고 사라집니다.`
        : '지금 나가면 오늘 운동 기록이 저장되지 않습니다.',
      confirmLabel: '버리고 나가기',
      cancelLabel: '계속 작성',
      danger: true,
      onConfirm: () => {
        cleanupGuard();
        if (session && typeof session.abandon === 'function') {
          session.abandon();
        }
        onSaved();
      }
    });
  });

  topbar.appendChild(leaveBtn);

  const scroll = document.createElement('div');
  scroll.className = 'done-scroll';

  // 1) 상단 요약: '1일차 완료' + 루틴 이름(원판 색 숫자) + 걸린 시간(숫자 글꼴 큼직하게)
  const hero = document.createElement('section');
  hero.className = 'done-hero';

  const dayRow = document.createElement('div');
  dayRow.className = 'done-day-row';

  const dayBadge = document.createElement('div');
  dayBadge.className = 'done-day-badge';

  const dayNumEl = document.createElement('span');
  dayNumEl.className = 'done-day-num';
  dayNumEl.textContent = String(dayNum);

  const daySuffix = document.createElement('span');
  daySuffix.className = 'done-day-suffix';
  daySuffix.textContent = '일차 완료';

  dayBadge.append(dayNumEl, daySuffix);

  const routineName = document.createElement('h1');
  routineName.className = 'done-routine-name';
  routineName.textContent = routine ? routine.name : '운동 완료';

  dayRow.append(dayBadge, routineName);

  const timeBlock = document.createElement('div');
  timeBlock.className = 'done-time-block';

  const timeLabel = document.createElement('span');
  timeLabel.className = 'done-time-label';
  timeLabel.textContent = '걸린 시간';

  const timeNum = document.createElement('span');
  timeNum.className = 'done-time-num';
  timeNum.textContent = formatElapsed(elapsedMs);

  timeBlock.append(timeLabel, timeNum);
  hero.append(dayRow, timeBlock);
  scroll.appendChild(hero);

  // 2) 요약 3칸: 준비 · 본 운동 · 마무리 실제 완료 세트 수 (doneSummary)
  const statGrid = document.createElement('section');
  statGrid.className = 'done-stat-card';
  statGrid.setAttribute('aria-label', '완료 세트 요약');

  const statItems = [
    { label: '준비', count: summaryData.warmup },
    { label: '본 운동', count: summaryData.main },
    { label: '마무리', count: summaryData.cooldown }
  ];

  statItems.forEach(({ label, count }) => {
    const cell = document.createElement('div');
    cell.className = 'done-stat-cell';

    const lblEl = document.createElement('span');
    lblEl.className = 'done-stat-label';
    lblEl.textContent = label;

    const valWrap = document.createElement('div');
    valWrap.className = 'done-stat-val';

    const numEl = document.createElement('span');
    numEl.className = 'done-stat-num';
    numEl.textContent = String(count);

    const unitEl = document.createElement('span');
    unitEl.className = 'done-stat-unit';
    unitEl.textContent = '세트';

    valWrap.append(numEl, unitEl);
    cell.append(lblEl, valWrap);
    statGrid.appendChild(cell);
  });

  scroll.appendChild(statGrid);

  // 3) 통증 체크 4부위(손가락·오른쪽 무릎·발가락·어깨) 0~3 (위로 배치, 각 버튼 48px 이상)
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

  const painTitle = document.createElement('h2');
  painTitle.className = 'done-section-title';
  painTitle.textContent = '통증 체크';
  painSection.appendChild(painTitle);

  painAreas.forEach(({ key, name }) => {
    const row = document.createElement('div');
    row.className = 'pain-row';

    const areaLbl = document.createElement('span');
    areaLbl.className = 'pain-area-name';
    areaLbl.textContent = name;

    const seg = document.createElement('div');
    seg.className = 'pain-segment';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', `${name} 통증 정도`);

    levelLabels.forEach((lbl, lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = lvl === 0 ? 'pain-seg-btn selected' : 'pain-seg-btn';
      btn.textContent = lbl;
      btn.setAttribute('aria-pressed', lvl === 0 ? 'true' : 'false');
      btn.addEventListener('click', () => {
        painState[key] = lvl;
        seg.querySelectorAll('.pain-seg-btn').forEach((b) => {
          b.classList.remove('selected');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('selected');
        btn.setAttribute('aria-pressed', 'true');
      });
      seg.appendChild(btn);
    });

    row.append(areaLbl, seg);
    painSection.appendChild(row);
  });

  scroll.appendChild(painSection);

  // 4) 메모
  const memoSection = document.createElement('section');
  memoSection.className = 'done-section';

  const memoTitle = document.createElement('h2');
  memoTitle.className = 'done-section-title';
  memoTitle.textContent = '메모';

  const textarea = document.createElement('textarea');
  textarea.className = 'memo-input';
  textarea.placeholder = '오늘 컨디션이나 특이사항을 적어 두세요.';
  textarea.setAttribute('aria-label', '운동 메모');

  memoSection.append(memoTitle, textarea);
  scroll.appendChild(memoSection);

  // 5) 완료한 종목 목록: '완료한 N종목 보기'로 접음 (펼치면 종목별 PlateBar)
  if (summaryData.exercises.length > 0) {
    const exSection = document.createElement('section');
    exSection.className = 'done-section done-exercises-section';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'done-exercises-toggle';
    toggleBtn.setAttribute('aria-expanded', 'false');

    const toggleLabel = document.createElement('span');
    toggleLabel.className = 'done-exercises-toggle-label';
    toggleLabel.textContent = `완료한 ${summaryData.exercises.length}종목 보기`;

    let toggleIcon = createSvgIcon('chevron-down');
    toggleBtn.append(toggleLabel, toggleIcon);

    const exList = document.createElement('div');
    exList.className = 'done-exercises-list';
    exList.hidden = true;

    summaryData.exercises.forEach(({ exerciseId, sets }) => {
      const ex = data.exercisesById[exerciseId];
      const row = document.createElement('div');
      row.className = 'done-ex-row';

      const nm = document.createElement('span');
      nm.className = 'done-ex-name';
      nm.textContent = ex ? ex.name : exerciseId;

      row.append(
        nm,
        createPlateBar({
          completed: sets,
          total: sets,
          showCurrent: false,
          showCount: true
        })
      );
      exList.appendChild(row);
    });

    toggleBtn.addEventListener('click', () => {
      const nextOpen = exList.hidden;
      exList.hidden = !nextOpen;
      toggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      const nextIcon = createSvgIcon(nextOpen ? 'chevron-up' : 'chevron-down');
      toggleBtn.replaceChild(nextIcon, toggleIcon);
      toggleIcon = nextIcon;
    });

    exSection.append(toggleBtn, exList);
    scroll.appendChild(exSection);
  }

  // 하단 고정 엄지 영역 주 버튼 (64px): '운동 기록 저장'
  const sticky = document.createElement('div');
  sticky.className = 'sticky-bottom-bar';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-primary';
  saveBtn.textContent = '운동 기록 저장';
  saveBtn.addEventListener('click', () => {
    cleanupGuard();
    if (session) {
      session.finish({ pain: painState, memo: textarea.value.trim() });
    }
    onSaved();
  });

  sticky.appendChild(saveBtn);
  layout.append(topbar, scroll, sticky);
  container.appendChild(layout);
}
